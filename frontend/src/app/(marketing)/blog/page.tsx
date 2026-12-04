import type { Metadata } from 'next';
import { PageHead } from '@/features/marketing/components/PageHead';
import { BlogCard } from '@/features/marketing/components/sections';
import { BLOG_POSTS } from '@/features/marketing/data';

export const metadata: Metadata = { title: 'Blog', description: 'Advice for job seekers and recruiters, and news from inside rôle.' };

export default function BlogPage() {
  return (
    <>
      <PageHead eyebrow="Blog" title={<>Notes on <em className="c">hiring with trust</em></>} sub="Advice for job seekers and recruiters, and news from inside rôle." />
      <section className="lpsec" style={{ paddingTop: 10 }}>
        <div className="lpblogs">
          {BLOG_POSTS.map((p) => (
            <BlogCard key={p.slug} post={p} />
          ))}
        </div>
      </section>
    </>
  );
}
