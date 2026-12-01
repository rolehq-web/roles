/* Sections of the public pages. Server components: no JavaScript is sent for them. */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon, Glyph, LinkedInIcon, type IconName } from '@/components/ui/Icon';
import { JOB_CATEGORIES } from '@/features/jobs/lib/job-utils';
import { BLOG_POSTS, DIFFERENCES, blogCardImage, type BlogPost } from '../data';
import { BrandLogo } from './Brand';

export function Hero() {
  return (
    <section className="hero lphero" id="top">
      <div className="aura" />
      <div>
        <h1 className="word">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo" src="/assets/logo.svg" alt="rôle." />
        </h1>
        <p className="tagline">Where every connection starts with trust</p>
        <p className="lpsub">A hiring app where every job seeker and every recruiter is verified before they can connect. No fake jobs, no fake profiles.</p>
      </div>
      <div style={{ width: '100%', maxWidth: 440, textAlign: 'left' }}>
        <div className="h-m" style={{ fontStyle: 'normal', fontWeight: 400, marginBottom: 16, textAlign: 'center' }}>
          I am a
        </div>
        <Link className="opt" href={`${ROUTES.signup}?as=recruiter`}>
          <div className="t">Recruiter</div>
          <div className="s">Discover verified talent</div>
        </Link>
        <Link className="opt" href={`${ROUTES.signup}?as=candidate`}>
          <div className="t">Job seeker</div>
          <div className="s">Build a profile and get found</div>
        </Link>
        <p className="lpalt">
          Already have an account?{' '}
          <Link className="link" href={ROUTES.login}>
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}

const LINK_CARDS: Array<[IconName, string, string, string]> = [
  ['discover', 'How it works', 'Get verified, discover, match and hire in four steps.', ROUTES.howItWorks],
  ['user', 'For job seekers', 'Get found by real, verified companies.', ROUTES.jobSeekers],
  ['grid', 'For recruiters', 'Hire verified talent, faster.', ROUTES.recruiters],
];

export function LinkCards() {
  return (
    <section className="lpsec">
      <div className="lpcards lp3">
        {LINK_CARDS.map(([ic, t, s, href]) => (
          <Link key={t} className="lplink" href={href}>
            <span>
              <Icon name={ic} size={22} />
            </span>
            <b>{t}</b>
            <p>{s}</p>
            <i>Read more →</i>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function DiffSection() {
  return (
    <section className="lpsec lpdiff">
      <div className="eyebrow">Why rôle.</div>
      <h2 className="h-l">
        How we are <em className="c">different</em>
      </h2>
      <p className="sub mt8">Other job platforms are built for volume. rôle. is built for trust.</p>
      <div className="df-table">
        <div className="df-row df-head">
          <div />
          <div>Other platforms</div>
          <div className="df-us">rôle.</div>
        </div>
        {DIFFERENCES.map(([ic, k, them, us]) => (
          <div className="df-row" key={k}>
            <div className="df-k">
              <span className="df-ic">
                <Icon name={ic} size={18} />
              </span>
              {k}
            </div>
            <div className="df-them">
              <i>
                <Glyph name="no" />
              </i>
              {them}
            </div>
            <div className="df-us">
              <i>
                <Glyph name="yes" />
              </i>
              {us}
            </div>
          </div>
        ))}
      </div>
      <div className="df-hire">
        <div className="df-hire-txt">
          <div className="df-badge">
            <Icon name="star" size={16} /> Only on rôle.
          </div>
          <h3>
            Got hired? <em className="c">Tell the world.</em>
          </h3>
          <p>The moment a hire is recorded, rôle. builds a beautiful announcement card for you. Post it on LinkedIn or share it to Instagram Stories in one tap. Verified, then hired.</p>
          <ul className="df-pts">
            {['Made for you automatically, with your new company and role', 'Carries the rôle. verified mark, so people know it is real', 'Recruiters can share their new hires too'].map((t) => (
              <li key={t}>
                <i>
                  <Glyph name="yes" />
                </i>
                {t}
              </li>
            ))}
          </ul>
          <div className="df-share">
            <span className="df-li">
              <LinkedInIcon /> Post on LinkedIn
            </span>
            <span className="df-ig">
              <Glyph name="instagram" size={18} /> Instagram Stories
            </span>
          </div>
        </div>
        <div className="df-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo.svg" alt="rôle." className="df-logo" />
          <div className="df-av">IV</div>
          <div className="df-eb">NEW RÔLE. NEW CHAPTER.</div>
          <div className="df-t">I&apos;m thrilled to be joining</div>
          <div className="df-co">Studio Meraki</div>
          <div className="df-r">
            Joining as <b>Product Designer</b>
          </div>
          <div className="df-foot">VERIFIED, THEN HIRED. RÔLE.</div>
        </div>
      </div>
    </section>
  );
}

export function CategoriesSection() {
  return (
    <section className="lpsec">
      <div className="lpcatbox">
        <h2 className="lpcath">
          Find jobs that open doors for <em className="c">everyone</em>
        </h2>
        <div className="lpcats2">
          {JOB_CATEGORIES.map((c) => (
            <Link key={c.key} href={c.key === 'all' ? ROUTES.jobs : `${ROUTES.jobs}?tag=${c.key}`}>
              <span className={'ci ci-' + c.key}>
                <Glyph name={c.glyph} />
              </span>
              <span className="cx">
                <b>{c.title}</b>
                <small>{c.sub}</small>
              </span>
              <Glyph name="arrowUpRight" className="ca" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** "Eyebrow + heading" on the left, a small button on the right. */
export function SectionHeader({ eyebrow, title, href, cta }: { eyebrow: string; title: ReactNode; href: string; cta: string }) {
  return (
    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2 className="h-l">{title}</h2>
      </div>
      <Link className="btn line sm" href={href}>
        {cta}
      </Link>
    </div>
  );
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link className="lpblog" href={ROUTES.blogPost(post.slug)}>
      <div className="lpbimg" style={{ backgroundImage: `linear-gradient(180deg,rgba(20,26,34,0) 45%,rgba(20,26,34,.55)),url(${blogCardImage(post)})`, backgroundPosition: 'center' }}>
        <span>{post.tag}</span>
      </div>
      <div className="lpbtx">
        <small>
          {post.date} · {post.minutes} min read
        </small>
        <b>{post.title}</b>
        <p>{post.excerpt}</p>
        <i>Read article →</i>
      </div>
    </Link>
  );
}

export function BlogSection() {
  return (
    <section className="lpsec">
      <SectionHeader
        eyebrow="Blog"
        title={
          <>
            From the <BrandLogo /> blog
          </>
        }
        href={ROUTES.blog}
        cta="All posts →"
      />
      <div className="lpblogs">
        {BLOG_POSTS.map((p) => (
          <BlogCard key={p.slug} post={p} />
        ))}
      </div>
    </section>
  );
}

export function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="lpstep">
      <span>{n}</span>
      <b>{title}</b>
      <p>{children}</p>
    </div>
  );
}

export function FeatureCard({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <div>
      <span>
        <Icon name={icon} size={22} />
      </span>
      <b>{title}</b>
      <p>{children}</p>
    </div>
  );
}
