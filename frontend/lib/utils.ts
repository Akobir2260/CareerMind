import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number, currency = 'UZS'): string {
  if (price === 0) return "Bepul";
  return new Intl.NumberFormat('uz-UZ').format(price) + ' ' + currency;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} daqiqa`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} soat ${m} daqiqa` : `${h} soat`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('uz-UZ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function levelLabel(level: string): string {
  const map: Record<string, string> = {
    BEGINNER: 'Boshlang\'ich',
    INTERMEDIATE: 'O\'rta',
    ADVANCED: 'Murakkab',
  };
  return map[level] ?? level;
}

export function levelColor(level: string): string {
  const map: Record<string, string> = {
    BEGINNER: 'bg-green-100 text-green-700',
    INTERMEDIATE: 'bg-yellow-100 text-yellow-700',
    ADVANCED: 'bg-red-100 text-red-700',
  };
  return map[level] ?? 'bg-gray-100 text-gray-700';
}
