import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Barcha kurslar — CareerMind",
  description: "CareerMind platformasidagi barcha online kurslar. Turk tili, dasturlash, dizayn, marketing va ko'plab yo'nalishlar. AI yordamchi bilan o'rganing.",
  alternates: { canonical: 'https://careermind.uz/courses' },
  openGraph: {
    title: "Barcha kurslar — CareerMind",
    description: "Online kurslar — AI yordamchi bilan tezroq o'rganing.",
    url: 'https://careermind.uz/courses',
    type: 'website',
  },
};

export default function CoursesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
