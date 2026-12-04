'use client';
/* Blogs written in the app, kept in this browser until a blog API exists. */
import { create } from 'zustand';
import { lsGet, lsRaw, lsRawSet, lsSet } from '@/lib/storage';
import { toast } from '@/store/ui-store';

export interface Blog {
  id: number;
  title: string;
  body: string;
  cover: string | null;
  by: string;
  at: string;
}

const DEMO: Blog[] = [
  {
    id: 1,
    title: '5 things recruiters notice in the first 10 seconds',
    by: 'Recruiter',
    at: '20 Nov 2026',
    cover: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=1000&q=70',
    body: '<p>We look at hundreds of profiles every week. Here is what makes us stop and read.</p><h2>1. A clear headline</h2><p>Say what you do in one line. <b>"Product designer, 3 years, fintech"</b> beats a long summary.</p><h2>2. Proof, not claims</h2><ul><li>Links to real work</li><li>Numbers: users, revenue, time saved</li><li>Verified documents</li></ul><blockquote>A verified profile gets a reply almost twice as fast.</blockquote>',
  },
  {
    id: 2,
    title: 'How I landed my first job without a referral',
    by: 'Job seeker',
    at: '16 Nov 2026',
    cover: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1000&q=70',
    body: '<p>I had no contacts in tech. I sent 40 requests over three weeks and got <b>6 matches</b>.</p><h3>What worked</h3><ol><li>I wrote a short card for each company instead of one generic message.</li><li>I replied within the same day, every time.</li><li>I kept my credits for roles I really wanted.</li></ol><p>The job I took came from my 31st request. Keep going.</p>',
  },
  {
    id: 3,
    title: 'Freelancers: how to ask for an advance safely',
    by: 'Recruiter',
    at: '9 Nov 2026',
    cover: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1000&q=70',
    body: '<p>An advance is a private deal between you and the client. rôle. does not hold money.</p><ul><li>Agree on the scope in writing first.</li><li>Ask for a small part up front, not the full amount.</li><li>Report anyone who asks <i>you</i> to pay to get work.</li></ul>',
  },
];

function load(): Blog[] {
  let L = lsGet<Blog[]>('role_blogs', []);
  if (!L.length && !lsRaw('role_blogs_seeded')) {
    L = DEMO.slice();
    lsSet('role_blogs', L);
    lsRawSet('role_blogs_seeded', '1');
  }
  return L;
}

interface BlogState {
  blogs: Blog[];
  loaded: boolean;
  init: () => void;
  add: (b: Omit<Blog, 'id' | 'at'>) => boolean;
  remove: (id: number) => void;
}

export const useBlogs = create<BlogState>()((set, get) => ({
  blogs: [],
  loaded: false,
  init: () => {
    if (!get().loaded) set({ blogs: load(), loaded: true });
  },
  add: (b) => {
    const L = [{ ...b, id: Date.now(), at: new Date().toLocaleDateString() }, ...get().blogs];
    if (!lsSet('role_blogs', L)) {
      toast('Storage is full. Use smaller photos or delete old blogs.');
      return false;
    }
    set({ blogs: L });
    toast('Blog published.');
    return true;
  },
  remove: (id) => {
    const L = get().blogs.filter((x) => x.id !== id);
    lsSet('role_blogs', L);
    set({ blogs: L });
    toast('Blog deleted.');
  },
}));

/** Keeps only safe formatting from the editor: no scripts, no event handlers, only http(s) links and data: images. */
export function cleanHtml(html: string): string {
  const ok = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'P', 'DIV', 'BR', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A', 'IMG', 'SPAN', 'FONT', 'HR']);
  const root = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html').body.firstChild as HTMLElement;
  const walk = (n: Element) => {
    Array.from(n.children).forEach((c) => {
      if (!ok.has(c.tagName)) {
        c.replaceWith(document.createTextNode(c.textContent || ''));
        return;
      }
      Array.from(c.attributes).forEach((a) => {
        const k = a.name.toLowerCase();
        const v = a.value;
        const keep =
          (k === 'style' && !/url|expression/i.test(v)) ||
          k === 'color' ||
          k === 'align' ||
          (k === 'href' && c.tagName === 'A' && /^https?:/i.test(v)) ||
          (k === 'src' && c.tagName === 'IMG' && /^data:image\/(png|jpe?g|gif|webp);/i.test(v));
        if (!keep) c.removeAttribute(a.name);
      });
      if (c.tagName === 'A') {
        c.setAttribute('target', '_blank');
        c.setAttribute('rel', 'noopener noreferrer');
      }
      walk(c);
    });
  };
  walk(root);
  return root.innerHTML;
}

const escapeText = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** A blog's body as safe HTML. */
export const blogHtml = (b: Blog) => (b.body && b.body.indexOf('<') < 0 ? escapeText(b.body) : cleanHtml(b.body));

export function excerpt(b: Blog): string {
  const d = document.createElement('div');
  d.innerHTML = blogHtml(b);
  const t = (d.textContent || '').replace(/\s+/g, ' ').trim();
  return t.length > 130 ? t.slice(0, 130) + '…' : t;
}

/** Shrinks a photo so it fits in browser storage (max 1000 px, JPEG). */
export function shrinkImage(file: File): Promise<string> {
  return new Promise((ok, no) => {
    if (!/^image\//.test(file.type)) return no(new Error('not an image'));
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, 1000 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * s);
        c.height = Math.round(im.height * s);
        c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.8));
      };
      im.onerror = no;
      im.src = String(r.result);
    };
    r.onerror = no;
    r.readAsDataURL(file);
  });
}
