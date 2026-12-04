import type { Metadata } from 'next';
import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { CheckItem, PageHead } from '@/features/marketing/components/PageHead';
import { FeatureCard } from '@/features/marketing/components/sections';
import { TopEmployers } from '@/features/marketing/components/TopEmployers';
import { CompaniesGrid } from '@/features/marketing/components/CompaniesGrid';

export const metadata: Metadata = { title: 'For recruiters' };

export default function RecruitersPage() {
  return (
    <>
      <PageHead eyebrow="For recruiters" title={<>Hire <em className="c">verified</em> talent, faster</>} sub="Candidates have their identity, education and work checked before they reach your deck." />
      <TopEmployers />
      <CompaniesGrid />
      <section className="lpsec lpsplit">
        <div>
          <h2 className="h-l">
            What you <em className="c">get</em>
          </h2>
          <p className="sub mt8">For registered companies and founders.</p>
          <Link className="btn clay mt24" href={`${ROUTES.signup}?as=recruiter`}>
            Join as a recruiter
          </Link>
        </div>
        <ul className="lplist">
          <CheckItem>Verified identity, education and work history</CheckItem>
          <CheckItem>Match scores on skills, pay and notice period</CheckItem>
          <CheckItem>Post jobs and track applicants by rôle</CheckItem>
          <CheckItem>Private notes and meeting scheduling</CheckItem>
          <CheckItem>A reputation badge candidates can see</CheckItem>
          <CheckItem>Ghost mode when you are not hiring</CheckItem>
        </ul>
      </section>
      <section className="lpsec">
        <div className="eyebrow">Getting verified</div>
        <h2 className="h-l">
          Two ways <em className="c">in</em>
        </h2>
        <div className="lpcards lp2">
          <FeatureCard icon="grid" title="Registered company">
            Upload your registration proof and complete an identity check. Result in 2 to 5 business days.
          </FeatureCard>
          <FeatureCard icon="swapuser" title="Founder, no company yet">
            Verify in four stages. Start after Stage 1 with 5 swipes a day and 1 job listing, and unlock more at each stage.
          </FeatureCard>
        </div>
      </section>
    </>
  );
}
