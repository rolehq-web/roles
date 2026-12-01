'use client';
import { useEffect, useState } from 'react';
import { blogHtml, excerpt, useBlogs, type Blog } from '../lib/blog-store';
import { BlogEditor } from './BlogEditor';

const scrollTop = () => document.getElementById('main')?.scrollTo({ top: 0 });

function BlogPost({ b, onBack }: { b: Blog; onBack: () => void }) {
  const remove = useBlogs((s) => s.remove);
  return (
    <div className="wrap be-wrap">
      <button className="be-back" onClick={onBack}>
        ← Back to blogs
      </button>
      <article className="be-post">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {b.cover && <img className="be-pcov" src={b.cover} alt="" />}
        <div className="be-pin">
          <div className="be-ptop">
            <div>
              <h3>{b.title}</h3>
              <div className="be-meta">
                {b.by} · {b.at}
              </div>
            </div>
            <button
              className="be-del"
              onClick={() => {
                if (!confirm('Delete this blog?')) return;
                remove(b.id);
                onBack();
              }}
            >
              Delete
            </button>
          </div>
          {/* cleaned by blogHtml: only safe formatting tags survive */}
          <div className="blogtxt" dangerouslySetInnerHTML={{ __html: blogHtml(b) }} />
        </div>
      </article>
    </div>
  );
}

/** In-app blogs: a grid of posts, a post to read, or the editor. */
export function Blogs() {
  const blogs = useBlogs((s) => s.blogs);
  const init = useBlogs((s) => s.init);
  const [view, setView] = useState<number | 'new' | null>(null);
  useEffect(init, [init]);

  const open = (v: number | 'new' | null) => {
    setView(v);
    scrollTop();
  };

  if (view === 'new')
    return (
      <div className="wrap be-wrap">
        <button className="be-back" onClick={() => open(null)}>
          ← Back to blogs
        </button>
        <BlogEditor onDone={() => open(null)} />
      </div>
    );

  const reading = view != null ? blogs.find((b) => b.id === view) : undefined;
  if (reading) return <BlogPost b={reading} onBack={() => open(null)} />;

  return (
    <div className="wrap bg-wrap">
      <div className="be-lhead">
        <div>
          <h2 className="be-h" style={{ margin: 0 }}>
            Blogs
          </h2>
          <div className="be-sub">Stories, tips and updates from job seekers and recruiters.</div>
        </div>
        <button className="btn clay" onClick={() => open('new')}>
          + Write a blog
        </button>
      </div>
      {blogs.length ? (
        <div className="bg-grid">
          {blogs.map((b) => (
            <article key={b.id} className="bg-card" role="button" tabIndex={0} onClick={() => open(b.id)} onKeyDown={(e) => e.key === 'Enter' && open(b.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {b.cover ? <img className="bg-cov" src={b.cover} alt="" /> : <div className="bg-cov bg-nocov">{(b.title || '?').charAt(0)}</div>}
              <div className="bg-in">
                <div className="bg-tag">{b.by}</div>
                <h3>{b.title}</h3>
                <p>{excerpt(b)}</p>
                <div className="bg-foot">
                  <span>{b.at}</span>
                  <span className="bg-more">Read →</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="be-empty">
          No blogs yet. Click <b>Write a blog</b> to post the first one.
        </div>
      )}
    </div>
  );
}
