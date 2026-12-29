import { Shell } from '@/components/layout/Shell';
import { PublicNav } from '@/components/layout/PublicNav';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { EntryIntro } from '@/features/marketing/components/EntryIntro';

/** Public website: top bar, page, call to action and footer. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell publicFlow>
      <EntryIntro />
      <div className="lp">
        <PublicNav />
        {children}
        <PublicFooter />
      </div>
    </Shell>
  );
}
