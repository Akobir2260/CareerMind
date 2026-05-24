import type { Metadata } from 'next';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;
  try {
    const res = await fetch(`${API}/courses/${id}`, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error();
    const course = await res.json();

    const title       = `${course.title} | CareerMind`;
    const description = course.shortDescription ?? course.description?.slice(0, 155) ?? '';
    const image       = course.thumbnailUrl ?? '/og-image.png';
    const url         = `https://careermind.uz/courses/${id}`;

    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        title,
        description,
        url,
        type: 'article',
        images: [{ url: image, width: 1200, height: 630, alt: course.title }],
      },
      twitter: { card: 'summary_large_image', title, description, images: [image] },
      other: {
        'script:ld+json': JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: course.title,
          description: course.description,
          url,
          image,
          provider: { '@type': 'Organization', name: 'CareerMind', sameAs: 'https://careermind.uz' },
          ...(course.instructor && {
            author: { '@type': 'Person', name: course.instructor.fullName },
          }),
          offers: {
            '@type': 'Offer',
            price: Number(course.discountPrice ?? course.price),
            priceCurrency: 'UZS',
            availability: 'https://schema.org/InStock',
          },
        }),
      },
    };
  } catch {
    return { title: 'Kurs | CareerMind' };
  }
}

export default function CourseLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
