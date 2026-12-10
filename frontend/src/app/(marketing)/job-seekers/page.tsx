import type { Metadata } from 'next';
import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { CheckItem, PageHead } from '@/features/marketing/components/PageHead';
import { FeatureCard } from '@/features/marketing/components/sections';

export const metadata: Metadata = { title: 'For job seekers' };

export default function JobSeekersPage() {
  return (
    <>
      <PageHead back={ROUTES.home} eyebrow="For job seekers" title={<>Get found by <em className="c">real</em> companies</>} sub="Every company on rôle. is checked before it can post a job or reach you." />
      <section className="lpsec lpsplit">
        <div>
          <h2 className="h-l">
            What you <em className="c">get</em>
          </h2>
          <p className="sub mt8">Built for full-time candidates, freelancers and interns.</p>
          <Link className="btn clay mt24" href={`${ROUTES.signup}?as=candidate`}>
            Join as a job seeker
          </Link>
        </div>
        <ul className="lplist">
          <CheckItem>Recruiters are verified before they can reach you</CheckItem>
          <CheckItem>See salary, location and notice period up front</CheckItem>
          <CheckItem>Full-time, freelance and internship rôles</CheckItem>
          <CheckItem>Every internship on rôle. pays a stipend</CheckItem>
          <CheckItem>Hide from companies you do not want to see you</CheckItem>
          <CheckItem>Free Credits every week, with an optional daily limit</CheckItem>
        </ul>
      </section>
      <section className="lpsec">
        <div className="eyebrow">Getting verified</div>
        <h2 className="h-l">
          Pick your <em className="c">path</em>
        </h2>
        <div className="lpcards lp3">
          <FeatureCard icon="file" title="Full-time">
            Identity match, an employment check and your resume.
          </FeatureCard>
          <FeatureCard icon="user" title="Freelancer">
            Identity match, a client attestation and your case studies.
          </FeatureCard>
          <FeatureCard icon="star" title="Intern">
            Identity match and your resume. Your institution is verified first.
          </FeatureCard>
        </div>
      </section>
    </>
  );
}
