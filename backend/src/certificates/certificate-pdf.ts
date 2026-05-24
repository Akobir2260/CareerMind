import PDFDocument from 'pdfkit';

interface CertData {
  studentName: string;
  courseTitle: string;
  issuedAt: Date;
  shareToken: string;
  frontendUrl: string;
}

// A4 landscape: 841.89 x 595.28 pt
const W = 841.89;
const H = 595.28;

export function generateCertificatePdf(data: CertData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });
    const chunks: Buffer[] = [];

    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // ── Background ──────────────────────────────────────────────────────────
    doc.rect(0, 0, W, H).fill('#0F0F1A');

    // Top decorative bar (purple gradient simulation)
    doc.rect(0, 0, W, 8).fill('#6C2BD9');
    doc.rect(0, H - 8, W, 8).fill('#6C2BD9');

    // Side bars
    doc.rect(0, 0, 8, H).fill('#6C2BD9');
    doc.rect(W - 8, 0, 8, H).fill('#6C2BD9');

    // Inner border
    doc
      .rect(24, 24, W - 48, H - 48)
      .lineWidth(1)
      .strokeColor('#6C2BD9')
      .stroke();

    // ── Header: CareerMind logo text ──────────────────────────────────────────────
    doc
      .font('Helvetica-Bold')
      .fontSize(28)
      .fillColor('#6C2BD9')
      .text('CareerMind', 0, 50, { align: 'center' });

    // Subtitle
    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#9CA3AF')
      .text("Ta'lim platformasi", 0, 84, { align: 'center' });

    // Divider line
    doc
      .moveTo(W / 2 - 80, 108)
      .lineTo(W / 2 + 80, 108)
      .lineWidth(1)
      .strokeColor('#6C2BD9')
      .stroke();

    // ── Main heading ─────────────────────────────────────────────────────────
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('#9CA3AF')
      .text('S E R T I F I K A T', 0, 122, { align: 'center', characterSpacing: 4 });

    // ── Student name ─────────────────────────────────────────────────────────
    doc
      .font('Helvetica-Bold')
      .fontSize(38)
      .fillColor('#FFFFFF')
      .text(data.studentName, 60, 158, { align: 'center', width: W - 120 });

    // ── Course completion line ────────────────────────────────────────────────
    const completionY = 216;
    doc
      .font('Helvetica')
      .fontSize(14)
      .fillColor('#D1D5DB')
      .text("muvaffaqiyatli yakunladi", 0, completionY, { align: 'center' });

    // ── Course title ─────────────────────────────────────────────────────────
    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#A78BFA')
      .text(`"${data.courseTitle}"`, 60, 246, { align: 'center', width: W - 120 });

    doc
      .font('Helvetica')
      .fontSize(12)
      .fillColor('#9CA3AF')
      .text('kursi', 0, 276, { align: 'center' });

    // ── Divider ───────────────────────────────────────────────────────────────
    doc
      .moveTo(W / 2 - 120, 308)
      .lineTo(W / 2 + 120, 308)
      .lineWidth(0.5)
      .strokeColor('#374151')
      .stroke();

    // ── Footer: date left, token right ───────────────────────────────────────
    const dateStr = data.issuedAt.toLocaleDateString('uz-UZ', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#6B7280')
      .text(`Sana: ${dateStr}`, 60, 328);

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#6B7280')
      .text(`Tekshirish: ${data.frontendUrl}/verify/${data.shareToken}`, 60, 344, {
        width: W - 120,
        align: 'right',
      });

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text(`ID: ${data.shareToken}`, 60, 360, { width: W - 120, align: 'right' });

    doc.end();
  });
}
