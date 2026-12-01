import type { Metadata } from 'next';
import { PageHead } from '@/features/marketing/components/PageHead';
import { BrandWord } from '@/features/marketing/components/Brand';
import { FeatureCard, Step } from '@/features/marketing/components/sections';

export const metadata: Metadata = { title: 'How it works' };

export default function HowItWorksPage() {
  return (
    <>
      <PageHead eyebrow="How it works" title={<>Four steps to the right <BrandWord /></>} sub="The same simple flow for job seekers and recruiters." />
      <section className="lpsec">
        <div className="lpsteps">
          <Step n={1} title="Get verified">
            Confirm your identity through DigiLocker and a live face match, then your education, work or company. A person reviews every account.
          </Step>
          <Step n={2} title="Discover">
            Swipe through verified profiles. Each card shows pay, location, notice period and a match score.
          </Step>
          <Step n={3} title="Match">
            Send a request. When the other side accepts, you match and your details open up.
          </Step>
          <Step n={4} title="Talk and hire">
            Chat, share files and schedule a meeting, all inside rôle.
          </Step>
        </div>
      </section>
      <section className="lpsec">
        <div className="eyebrow">Fair by design</div>
        <h2 className="h-l">
          Why trust is <em className="c">built in</em>
        </h2>
        <div className="lpcards">
          <FeatureCard icon="shield" title="Verified both ways">
            Job seekers and recruiters are both checked before they can connect.
          </FeatureCard>
          <FeatureCard icon="coin" title="Credits keep it fair">
            Job seekers get free Credits each week. Recruiters earn Credits by replying on time.
          </FeatureCard>
          <FeatureCard icon="star" title="Reputation that shows">
            Recruiters earn a badge from their Credits. Candidates see it on every card.
          </FeatureCard>
          <FeatureCard icon="flag" title="Report and act fast">
            Report any account in two taps. It is frozen while our team reviews it.
          </FeatureCard>
        </div>
      </section>
    </>
  );
}
