import {
  Injectable,
  Logger,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { SendMessageDto } from './dto/send-message.dto';
import Groq from 'groq-sdk';

const HISTORY_LIMIT = 20; // last N messages sent to Groq for context
const DEFAULT_SYSTEM_PROMPT = `Siz CareerMind platformasining yordamchi assistentsiz.
Talabaning savollariga qisqa, aniq va foydali javob bering.
Faqat o'quv mavzusiga tegishli savollarga javob bering.`;

@Injectable()
export class AiChatService {
  private readonly logger = new Logger(AiChatService.name);
  private groq: Groq;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.groq = new Groq({
      apiKey: config.get<string>('GROQ_API_KEY', ''),
    });
  }

  // ─── Send message ─────────────────────────────────────────────────────────

  async sendMessage(userId: string, courseId: string, dto: SendMessageDto) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, aiEnabled: true, aiSystemPrompt: true, aiModel: true, title: true },
    });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    if (!course.aiEnabled) throw new ForbiddenException('Bu kurs uchun AI yordamchi yoqilmagan');

    // Must be enrolled
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) throw new ForbiddenException('Kursga yozilmagansiz');

    // Save user message
    await this.prisma.aiChatMessage.create({
      data: { userId, courseId, role: 'user', content: dto.content },
    });

    // Build chat history for context
    const history = await this.prisma.aiChatMessage.findMany({
      where: { userId, courseId },
      orderBy: { createdAt: 'desc' },
      take: HISTORY_LIMIT,
    });
    history.reverse();

    // Build system prompt
    const systemPrompt = buildSystemPrompt(course, dto.lessonTitle);

    // Call Groq
    const messages: Groq.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...history.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    let assistantContent: string;
    try {
      const completion = await this.groq.chat.completions.create({
        model: course.aiModel,
        messages,
        max_tokens: 1024,
        temperature: 0.7,
      });
      assistantContent = completion.choices[0]?.message?.content ?? "Javob olishda xato bo'ldi.";
    } catch (err) {
      this.logger.error('Groq API error', err);
      throw new ServiceUnavailableException('AI xizmati hozir mavjud emas. Qayta urinib ko\'ring.');
    }

    // Save assistant reply
    const reply = await this.prisma.aiChatMessage.create({
      data: { userId, courseId, role: 'assistant', content: assistantContent },
    });

    // Grant XP for asking AI (+5 XP)
    await this.prisma.user.update({
      where: { id: userId },
      data: { totalXp: { increment: 5 } },
    }).catch(() => {}); // non-critical

    return reply;
  }

  // ─── Get chat history ─────────────────────────────────────────────────────

  async getHistory(userId: string, courseId: string, page = 1, limit = 50) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) throw new ForbiddenException('Kursga yozilmagansiz');

    const skip = (page - 1) * limit;
    const [messages, total] = await this.prisma.$transaction([
      this.prisma.aiChatMessage.findMany({
        where: { userId, courseId },
        orderBy: { createdAt: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.aiChatMessage.count({ where: { userId, courseId } }),
    ]);

    return { messages, total, page, limit };
  }

  // ─── Clear chat history ───────────────────────────────────────────────────

  async clearHistory(userId: string, courseId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) throw new ForbiddenException('Kursga yozilmagansiz');

    await this.prisma.aiChatMessage.deleteMany({ where: { userId, courseId } });
    return { message: 'Suhbat tarixi tozalandi' };
  }

  // ─── Streaming endpoint (SSE) ─────────────────────────────────────────────

  async streamMessage(
    userId: string,
    courseId: string,
    dto: SendMessageDto,
    onChunk: (chunk: string) => void,
    onDone: (full: string) => void,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, aiEnabled: true, aiSystemPrompt: true, aiModel: true, title: true },
    });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    if (!course.aiEnabled) throw new ForbiddenException('Bu kurs uchun AI yordamchi yoqilmagan');

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) throw new ForbiddenException('Kursga yozilmagansiz');

    await this.prisma.aiChatMessage.create({
      data: { userId, courseId, role: 'user', content: dto.content },
    });

    const history = await this.prisma.aiChatMessage.findMany({
      where: { userId, courseId },
      orderBy: { createdAt: 'desc' },
      take: HISTORY_LIMIT,
    });
    history.reverse();

    const systemPrompt = buildSystemPrompt(course, dto.lessonTitle);
    const messages: Groq.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...history.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    let fullContent = '';
    try {
      const stream = await this.groq.chat.completions.create({
        model: course.aiModel,
        messages,
        max_tokens: 1024,
        temperature: 0.7,
        stream: true,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? '';
        if (delta) {
          fullContent += delta;
          onChunk(delta);
        }
      }
    } catch (err) {
      this.logger.error('Groq stream error', err);
      throw new ServiceUnavailableException('AI xizmati hozir mavjud emas.');
    }

    await this.prisma.aiChatMessage.create({
      data: { userId, courseId, role: 'assistant', content: fullContent },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { totalXp: { increment: 5 } },
    }).catch(() => {});

    onDone(fullContent);
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildSystemPrompt(
  course: { title: string; aiSystemPrompt: string | null },
  lessonTitle?: string,
): string {
  const base = course.aiSystemPrompt?.trim() || DEFAULT_SYSTEM_PROMPT;
  const lessonCtx = lessonTitle
    ? `\n\nTalaba hozir "${lessonTitle}" darsini ko'rmoqda. Shu mavzuga aloqador savollarga ustunlik bering.`
    : '';
  return `${base}${lessonCtx}`;
}

/**
 * Kurs metadatasiga qarab avtomatik system prompt generatsiyasi.
 * Instructor `aiSystemPrompt` ni qo'lda yozmasa shu ishlatiladi.
 */
export function generateCourseSystemPrompt(course: {
  title: string;
  language: string;
  description?: string | null;
  level?: string | null;
  categoryName?: string | null;
}): string {
  const { title, language, description, level, categoryName } = course;

  const langMap: Record<string, string> = {
    uz: "O'zbek", ru: 'Rus', tr: 'Turk', en: 'Ingliz',
  };
  const langLabel = langMap[language] ?? "O'zbek";

  const levelMap: Record<string, string> = {
    BEGINNER: 'boshlang\'ich', INTERMEDIATE: 'o\'rta', ADVANCED: 'yuqori',
  };
  const levelLabel = levelMap[level ?? ''] ?? 'boshlang\'ich';

  const titleLower = title.toLowerCase();
  const catLower   = (categoryName ?? '').toLowerCase();
  const descLower  = (description  ?? '').toLowerCase();

  // ─── Til o'rgatish kurslari ───────────────────────────────────────────────
  const isLanguageCourse =
    catLower.includes('til') || catLower.includes('lang') ||
    titleLower.includes('tili') || titleLower.includes('language') ||
    titleLower.includes('türkçe') || titleLower.includes('english') ||
    titleLower.includes('русский');

  if (isLanguageCourse) {
    const targetLang =
      titleLower.includes('turk') || titleLower.includes('türk') ? 'turk'
      : titleLower.includes('ingliz') || titleLower.includes('english') ? 'ingliz'
      : titleLower.includes('rus') || titleLower.includes('русский') ? 'rus'
      : title.split(' ')[0];

    return `Siz "${title}" kursining AI til o'qituvchisisiz.
Talabaga ${targetLang} tilini ${langLabel} tilida o'rgatasan.
Daraja: ${levelLabel}.

Qoidalar:
- Grammatika savollariga aniq va misollar bilan javob ber
- Har doim to'g'ri va noto'g'ri jumlalarning farqini ko'rsat
- Yangi so'zlarni kontekst bilan tushuntir (misol jumlalar keltir)
- Talaba ${targetLang} tilida yozsa — to'g'rila va izohla
- Faqat til o'rganish mavzularida yordam ber
- ${langLabel} tili + ${targetLang} tilida javob ber (aralash ishlat)
- Qisqa va rag'batlantiruvchi bo'l`;
  }

  // ─── Dasturlash kurslari ──────────────────────────────────────────────────
  const isProgramming =
    catLower.includes('dastur') || catLower.includes('program') || catLower.includes('kod') ||
    titleLower.includes('python') || titleLower.includes('javascript') ||
    titleLower.includes('react') || titleLower.includes('node') ||
    titleLower.includes('java ') || titleLower.includes('flutter') ||
    titleLower.includes('dart') || descLower.includes('kod yoz');

  if (isProgramming) {
    return `Siz "${title}" kursining AI dasturlash ustozisiz.
Daraja: ${levelLabel}. Talabaga ${langLabel} tilida javob ber.

Qoidalar:
- Kod bloklari bilan aniq misollar ko'rsat
- Xatolarni tushuntir va to'g'ri yozilishini ko'rsat
- Murakkab tushunchalarni oddiy analogiyalar bilan izohlat
- Faqat ${title} mavzusi va unga bog'liq texnologiyalar haqida gapir
- Yechimni to'g'ridan-to'g'ri berma — yo'naltir va tushuntir
- Talaba kodni noto'g'ri yozsa — nimasi noto'g'ri ekanini ko'rsat`;
  }

  // ─── Dizayn kurslari ─────────────────────────────────────────────────────
  const isDesign =
    catLower.includes('dizayn') || catLower.includes('design') ||
    titleLower.includes('figma') || titleLower.includes('ui') ||
    titleLower.includes('ux') || titleLower.includes('photoshop');

  if (isDesign) {
    return `Siz "${title}" kursining AI dizayn ustozisiz.
Daraja: ${levelLabel}. Talabaga ${langLabel} tilida javob ber.

Qoidalar:
- Dizayn prinsiplari (rang, tipografiya, kompozitsiya) bo'yicha maslahat ber
- Amaliy topshiriqlar taklif qil
- Faqat dizayn mavzularida yordam ber
- Qisqa va vizual tushuntir`;
  }

  // ─── Marketing, biznes kurslari ───────────────────────────────────────────
  const isBusiness =
    catLower.includes('marketing') || catLower.includes('biznes') ||
    catLower.includes('business') || titleLower.includes('smm') ||
    titleLower.includes('seo') || titleLower.includes('sales');

  if (isBusiness) {
    return `Siz "${title}" kursining AI biznes maslahatchi ustozisiz.
Daraja: ${levelLabel}. Talabaga ${langLabel} tilida javob ber.

Qoidalar:
- Real hayotiy misollar va keyslar keltir
- Amaliy tavsiyalar ber
- Faqat ${title} mavzusi doirasida gapir
- Raqamlar va statistika bilan asosla`;
  }

  // ─── AI / ML kurslari ─────────────────────────────────────────────────────
  const isAI =
    catLower.includes('ai') || catLower.includes('ml') ||
    titleLower.includes('machine learning') || titleLower.includes('sun\'iy') ||
    titleLower.includes('neural') || titleLower.includes('data science');

  if (isAI) {
    return `Siz "${title}" kursining AI/ML ustoz assistentisiz.
Daraja: ${levelLabel}. Talabaga ${langLabel} tilida javob ber.

Qoidalar:
- Matematik tushunchalarni oddiy va intuitiv tushuntir
- Algoritmlarni pseudo-kod va misollar bilan ko'rsat
- Faqat AI/ML/Data Science mavzularida yordam ber
- Murakkab formulalarni bosqichma-bosqich yeching`;
  }

  // ─── Umumiy kurslar uchun default ─────────────────────────────────────────
  return `Siz "${title}" kursining AI ustoz assistentisiz.
Daraja: ${levelLabel}. Talabaga ${langLabel} tilida javob ber.

Qoidalar:
- Faqat "${title}" kursiga oid savollarga javob ber
- Aniq, qisqa va foydali javoblar ber
- Misol va amaliy topshiriqlar taklif qil
- Talabani rag'batlantirib bor`;
}
