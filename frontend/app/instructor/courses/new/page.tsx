'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  ArrowLeft, BookOpen, DollarSign, Bot, Image as ImageIcon,
  ChevronRight, Sparkles, GraduationCap, Check, Loader2,
  Info,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../../../lib/store';
import api from '../../../../lib/api';
import Navbar from '../../../../components/layout/navbar';

const LEVELS = [
  { value: 'BEGINNER',     label: "Boshlang'ich", desc: 'Hech qanday tajriba talab etilmaydi', emoji: '🟢' },
  { value: 'INTERMEDIATE', label: "O'rta",         desc: 'Asosiy bilimlar kerak',              emoji: '🟡' },
  { value: 'ADVANCED',     label: 'Murakkab',       desc: 'Tajriba talab etiladi',              emoji: '🔴' },
];

const LANGUAGES = [
  { value: 'uz', label: "O'zbekcha" },
  { value: 'ru', label: 'Русский' },
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
];

const STEPS = [
  { id: 1, label: 'Asosiy',   icon: BookOpen },
  { id: 2, label: 'Narx',     icon: DollarSign },
  { id: 3, label: 'AI sozlama', icon: Bot },
];

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-sm font-medium mb-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
      {children}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
  );
}

function InputField({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement> & { className?: string }) {
  return (
    <input
      {...props}
      className={`w-full px-4 py-3 rounded-xl text-sm text-white outline-none transition-all ${className}`}
      style={{
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.1)',
        ...props.style,
      }}
      onFocus={e => { e.currentTarget.style.borderColor = 'rgba(108,43,217,0.8)'; }}
      onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
    />
  );
}

function TextareaField({ className = '', ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { className?: string }) {
  return (
    <textarea
      {...props}
      className={`w-full px-4 py-3 rounded-xl text-sm text-white outline-none transition-all resize-none ${className}`}
      style={{
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.1)',
        ...props.style,
      }}
      onFocus={e => { e.currentTarget.style.borderColor = 'rgba(108,43,217,0.8)'; }}
      onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
    />
  );
}

export default function NewCoursePage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
    title: '',
    description: '',
    shortDescription: '',
    level: 'BEGINNER',
    language: 'uz',
    categoryId: '',
    price: '',
    discountPrice: '',
    thumbnailUrl: '',
    aiEnabled: false,
    aiSystemPrompt: '',
    aiModel: 'llama-3.1-70b-versatile',
  });

  useEffect(() => {
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'INSTRUCTOR' && user.role !== 'ADMIN') router.push('/dashboard');
  }, [user, router]);

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/courses/categories').then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/courses', data),
    onSuccess: (res) => {
      router.push(`/instructor/courses/${res.data.id}/edit`);
    },
  });

  const set = (key: string, val: any) => setForm(f => ({ ...f, [key]: val }));

  const step1Valid = form.title.trim().length >= 3 && form.description.trim().length >= 20 && form.categoryId;
  const step2Valid = form.price !== '' && Number(form.price) >= 0;

  const handleSubmit = () => {
    createMutation.mutate({
      ...form,
      price: Number(form.price),
      discountPrice: form.discountPrice ? Number(form.discountPrice) : undefined,
    });
  };

  const stepVariants = {
    enter:  (dir: number) => ({ opacity: 0, x: dir > 0 ? 40 : -40 }),
    center: { opacity: 1, x: 0, transition: { duration: 0.28 } },
    exit:   (dir: number) => ({ opacity: 0, x: dir > 0 ? -40 : 40, transition: { duration: 0.2 } }),
  };

  return (
    <div className="min-h-screen" style={{ background: '#0F0F1A' }}>
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">

        {/* Back */}
        <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="mb-8">
          <Link href="/instructor/courses"
            className="inline-flex items-center gap-2 text-sm transition-colors"
            style={{ color: 'rgba(255,255,255,0.4)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'white')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}
          >
            <ArrowLeft className="w-4 h-4" /> Kurslarimga qaytish
          </Link>
        </motion.div>

        {/* Page title */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Yangi kurs yaratish</h1>
          </div>
          <p className="text-sm ml-13" style={{ color: 'rgba(255,255,255,0.4)', marginLeft: '52px' }}>
            3 ta oddiy qadamda kurs yarating
          </p>
        </motion.div>

        {/* Step indicator */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="flex items-center gap-0 mb-10"
        >
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center" style={{ flex: i < STEPS.length - 1 ? 1 : 'none' }}>
              <button
                onClick={() => s.id < step ? setStep(s.id) : undefined}
                className="flex items-center gap-2 transition-all"
                style={{ cursor: s.id < step ? 'pointer' : 'default' }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold transition-all flex-shrink-0"
                  style={
                    step === s.id
                      ? { background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', color: '#fff', boxShadow: '0 0 16px rgba(108,43,217,0.5)' }
                      : s.id < step
                      ? { background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.3)' }
                      : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)', border: '1px solid rgba(255,255,255,0.08)' }
                  }
                >
                  {s.id < step ? <Check className="w-4 h-4" /> : s.id}
                </div>
                <span className="text-sm font-medium hidden sm:inline"
                  style={{ color: step === s.id ? '#fff' : s.id < step ? '#10B981' : 'rgba(255,255,255,0.3)' }}>
                  {s.label}
                </span>
              </button>
              {i < STEPS.length - 1 && (
                <div className="flex-1 mx-3 h-px transition-all"
                  style={{ background: step > s.id ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.08)' }} />
              )}
            </div>
          ))}
        </motion.div>

        {/* Step content */}
        <div className="rounded-3xl p-6 sm:p-8"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>

          <AnimatePresence mode="wait" custom={step}>
            {step === 1 && (
              <motion.div key="step1" custom={1} variants={stepVariants} initial="enter" animate="center" exit="exit">
                <h2 className="text-lg font-bold text-white mb-6">Asosiy ma'lumotlar</h2>
                <div className="space-y-5">

                  <div>
                    <FieldLabel required>Kurs nomi</FieldLabel>
                    <InputField
                      placeholder="Masalan: Turk tili — Noldan Yuqori Darajagacha"
                      value={form.title}
                      onChange={e => set('title', e.target.value)}
                    />
                  </div>

                  <div>
                    <FieldLabel required>Qisqa tavsif</FieldLabel>
                    <InputField
                      placeholder="Kurs haqida 1-2 ta jumla (catalog'da ko'rinadi)"
                      value={form.shortDescription}
                      onChange={e => set('shortDescription', e.target.value)}
                    />
                  </div>

                  <div>
                    <FieldLabel required>To'liq tavsif</FieldLabel>
                    <TextareaField
                      rows={5}
                      placeholder="Kurs haqida batafsil ma'lumot: nima o'rganiladi, kimlar uchun, qanday natija..."
                      value={form.description}
                      onChange={e => set('description', e.target.value)}
                    />
                    <p className="text-xs mt-1.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                      Kamida 20 ta belgi ({form.description.length}/20)
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <FieldLabel required>Daraja</FieldLabel>
                      <div className="space-y-2">
                        {LEVELS.map(l => (
                          <button
                            key={l.value}
                            onClick={() => set('level', l.value)}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all"
                            style={{
                              background: form.level === l.value ? 'rgba(108,43,217,0.15)' : 'rgba(255,255,255,0.04)',
                              border: `1px solid ${form.level === l.value ? 'rgba(108,43,217,0.5)' : 'rgba(255,255,255,0.08)'}`,
                            }}
                          >
                            <span className="text-base">{l.emoji}</span>
                            <div>
                              <p className="text-sm font-medium text-white">{l.label}</p>
                              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{l.desc}</p>
                            </div>
                            {form.level === l.value && (
                              <Check className="w-4 h-4 ml-auto flex-shrink-0" style={{ color: '#6C2BD9' }} />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-4">
                        <FieldLabel required>Til</FieldLabel>
                        <div className="grid grid-cols-2 gap-2">
                          {LANGUAGES.map(l => (
                            <button
                              key={l.value}
                              onClick={() => set('language', l.value)}
                              className="py-2.5 px-3 rounded-xl text-sm font-medium transition-all"
                              style={{
                                background: form.language === l.value ? 'rgba(108,43,217,0.15)' : 'rgba(255,255,255,0.04)',
                                border: `1px solid ${form.language === l.value ? 'rgba(108,43,217,0.5)' : 'rgba(255,255,255,0.08)'}`,
                                color: form.language === l.value ? 'white' : 'rgba(255,255,255,0.5)',
                              }}
                            >
                              {l.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <FieldLabel required>Kategoriya</FieldLabel>
                        <select
                          value={form.categoryId}
                          onChange={e => set('categoryId', e.target.value)}
                          className="w-full px-4 py-3 rounded-xl text-sm text-white outline-none appearance-none cursor-pointer"
                          style={{
                            background: 'rgba(255,255,255,0.05)',
                            border: '1px solid rgba(255,255,255,0.1)',
                          }}
                        >
                          <option value="" style={{ background: '#1A1A2E' }}>Kategoriya tanlang</option>
                          {categories.map((c: any) => (
                            <option key={c.id} value={c.id} style={{ background: '#1A1A2E' }}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <FieldLabel>Thumbnail URL</FieldLabel>
                    <InputField
                      placeholder="https://example.com/image.jpg"
                      value={form.thumbnailUrl}
                      onChange={e => set('thumbnailUrl', e.target.value)}
                    />
                    {form.thumbnailUrl && (
                      <div className="mt-3 rounded-xl overflow-hidden h-32 w-48">
                        <img src={form.thumbnailUrl} alt="preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" custom={1} variants={stepVariants} initial="enter" animate="center" exit="exit">
                <h2 className="text-lg font-bold text-white mb-6">Narx va chegirma</h2>
                <div className="space-y-5">

                  <div>
                    <FieldLabel required>Kurs narxi (so'm)</FieldLabel>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium"
                        style={{ color: 'rgba(255,255,255,0.4)' }}>UZS</span>
                      <InputField
                        type="number"
                        placeholder="299000"
                        value={form.price}
                        onChange={e => set('price', e.target.value)}
                        className="pl-14"
                      />
                    </div>
                    <p className="text-xs mt-1.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                      0 kiritsa — kurs bepul bo'ladi
                    </p>
                  </div>

                  <div>
                    <FieldLabel>Chegirmali narx (ixtiyoriy)</FieldLabel>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium"
                        style={{ color: 'rgba(255,255,255,0.4)' }}>UZS</span>
                      <InputField
                        type="number"
                        placeholder="199000"
                        value={form.discountPrice}
                        onChange={e => set('discountPrice', e.target.value)}
                        className="pl-14"
                      />
                    </div>
                  </div>

                  {/* Preview */}
                  {form.price && (
                    <div className="rounded-2xl p-5 mt-2"
                      style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'rgba(16,185,129,0.7)' }}>
                        Ko'rinish
                      </p>
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold" style={{ color: '#10B981' }}>
                          {Number(form.discountPrice || form.price).toLocaleString('uz-UZ')} so'm
                        </span>
                        {form.discountPrice && (
                          <>
                            <span className="text-base line-through" style={{ color: 'rgba(255,255,255,0.3)' }}>
                              {Number(form.price).toLocaleString('uz-UZ')} so'm
                            </span>
                            <span className="px-2 py-0.5 rounded-lg text-xs font-bold text-white"
                              style={{ background: '#EF4444' }}>
                              -{Math.round((1 - Number(form.discountPrice) / Number(form.price)) * 100)}%
                            </span>
                          </>
                        )}
                      </div>
                      <div className="mt-3 p-3 rounded-xl text-xs" style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.5)' }}>
                        <div className="flex justify-between mb-1">
                          <span>Sizga (60%):</span>
                          <span className="text-white font-semibold">
                            {Math.round(Number(form.discountPrice || form.price) * 0.6).toLocaleString('uz-UZ')} so'm
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Platforma (40%):</span>
                          <span>{Math.round(Number(form.discountPrice || form.price) * 0.4).toLocaleString('uz-UZ')} so'm</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3 p-4 rounded-xl"
                    style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.15)' }}>
                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#60A5FA' }} />
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>
                      Narxni keyinchalik tahrirlash sahifasida o'zgartirish mumkin. Kurs nashr etilgandan so'ng ham yangilanadi.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" custom={1} variants={stepVariants} initial="enter" animate="center" exit="exit">
                <h2 className="text-lg font-bold text-white mb-2">AI assistant sozlamalari</h2>
                <p className="text-sm mb-6" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  Har kurs uchun o'ziga xos AI yordam beri sozlashingiz mumkin
                </p>

                <div className="space-y-5">
                  {/* AI enable toggle */}
                  <div className="flex items-center justify-between p-4 rounded-2xl"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ background: form.aiEnabled ? 'rgba(108,43,217,0.2)' : 'rgba(255,255,255,0.06)' }}>
                        <Sparkles className="w-5 h-5" style={{ color: form.aiEnabled ? '#A78BFA' : 'rgba(255,255,255,0.3)' }} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">AI assistant yoqish</p>
                        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
                          Talabalar kurs davomida AI dan yordam so'rashi mumkin
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => set('aiEnabled', !form.aiEnabled)}
                      className="relative w-12 h-6 rounded-full transition-all flex-shrink-0"
                      style={{ background: form.aiEnabled ? '#6C2BD9' : 'rgba(255,255,255,0.1)' }}
                    >
                      <motion.div
                        animate={{ x: form.aiEnabled ? 24 : 2 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="absolute top-1 w-4 h-4 rounded-full bg-white"
                      />
                    </button>
                  </div>

                  <AnimatePresence>
                    {form.aiEnabled && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4">
                          <div>
                            <FieldLabel>AI model</FieldLabel>
                            <select
                              value={form.aiModel}
                              onChange={e => set('aiModel', e.target.value)}
                              className="w-full px-4 py-3 rounded-xl text-sm text-white outline-none appearance-none cursor-pointer"
                              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                            >
                              <option value="llama-3.1-70b-versatile" style={{ background: '#1A1A2E' }}>
                                Llama 3.1 70B (tavsiya etiladi)
                              </option>
                              <option value="llama-3.1-8b-instant" style={{ background: '#1A1A2E' }}>
                                Llama 3.1 8B (tezroq)
                              </option>
                            </select>
                          </div>

                          <div>
                            <FieldLabel>System prompt</FieldLabel>
                            <TextareaField
                              rows={7}
                              placeholder={`Misol:\nSen turk tili o'qituvchisisan. Foydalanuvchilarga turk tilini o'rgatishda yordam berasan. Grammatika xatolarini tuzatasan, yangi so'zlar va iboralarni tushuntirasiz. O'zbek va turk tilida javob berasan.`}
                              value={form.aiSystemPrompt}
                              onChange={e => set('aiSystemPrompt', e.target.value)}
                            />
                            <p className="text-xs mt-1.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                              AI bu kurs kontekstida qanday javob berishini belgilaydi
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {!form.aiEnabled && (
                    <div className="flex items-start gap-3 p-4 rounded-xl"
                      style={{ background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.1)' }}>
                      <Bot className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.3)' }} />
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
                        AI assistant o'chirilgan. Kurs tahrirlash sahifasida istalgan vaqt yoqishingiz mumkin.
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-6"
            style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={() => setStep(s => Math.max(1, s - 1))}
              disabled={step === 1}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.7)' }}
            >
              <ArrowLeft className="w-4 h-4" /> Orqaga
            </motion.button>

            {step < 3 ? (
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={() => setStep(s => s + 1)}
                disabled={step === 1 ? !step1Valid : step === 2 ? !step2Valid : false}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                Davom etish <ChevronRight className="w-4 h-4" />
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={handleSubmit}
                disabled={createMutation.isPending}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', boxShadow: '0 4px 16px rgba(108,43,217,0.4)' }}
              >
                {createMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Yaratilmoqda...</>
                ) : (
                  <><Check className="w-4 h-4" /> Kurs yaratish</>
                )}
              </motion.button>
            )}
          </div>

          {createMutation.isError && (
            <motion.p
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              className="text-sm text-center mt-4" style={{ color: '#EF4444' }}
            >
              Xatolik yuz berdi. Iltimos qayta urinib ko'ring.
            </motion.p>
          )}
        </div>
      </main>
    </div>
  );
}
