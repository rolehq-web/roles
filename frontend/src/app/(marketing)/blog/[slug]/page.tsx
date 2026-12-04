import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { BlogSection } from '@/features/marketing/components/sections';
import { BLOG_POSTS, blogCoverImage } from '@/features/marketing/data';

type Params = Promise<{ slug: string }>;

/** Every post is built as a static page. */
export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();
  return (
    <>
      <article className="lppost">
        <Link href={ROUTES.blog} className="link" style={{ color: 'var(--on-ink-2)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon name="back" size={16} />
          All posts
        </Link>
        <div className="eyebrow mt24">{post.tag}</div>
        <h1 className="h-xl">{post.title}</h1>
        <p className="lpmeta">
          {post.date} · {post.minutes} min read
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lpcover" src={blogCoverImage(post)} alt="" />
        {post.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </article>
      <BlogSection />
    </>
  );
}
