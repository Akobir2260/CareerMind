import type { MetadataRoute } from 'next';

const BASE = 'https://careermind.uz';
const API   = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const static_pages: MetadataRoute.Sitemap = [
    { url: BASE,                  lastModified: new Date(), changeFrequency: 'daily',   priority: 1.0 },
    { url: `${BASE}/courses`,     lastModified: new Date(), changeFrequency: 'daily',   priority: 0.9 },
    { url: `${BASE}/auth/login`,  lastModified: new Date(), changeFrequency: 'monthly', priority: 0.3 },
    { url: `${BASE}/auth/register`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.3 },
  ];

  try {
    const res = await fetch(`${API}/courses?status=PUBLISHED&limit=100`, { next: { revalidate: 3600 } });
    const data = await res.json();
    const courses: MetadataRoute.Sitemap = (data?.data ?? []).map((c: any) => ({
      url: `${BASE}/courses/${c.id}`,
      lastModified: new Date(c.updatedAt ?? c.createdAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));
    return [...static_pages, ...courses];
  } catch {
    return static_pages;
  }
}
