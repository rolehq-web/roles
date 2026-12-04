import type { Metadata } from 'next';
import { PageHead } from '@/features/marketing/components/PageHead';
import { FAQ } from '@/features/marketing/data';
import { FaqItem } from '@/features/marketing/components/FaqItem';

export const metadata: Metadata = { title: 'FAQ' };

export default function FaqPage() {
  return (
    <>
      <PageHead eyebrow="FAQ" title={<>Questions, <em className="c">answered</em></>} />
      <section className="lpsec" style={{ paddingTop: 20 }}>
        <div className="lpfaqs" style={{ margin: '0 auto' }}>
          {FAQ.map(([q, a]) => (
            <FaqItem key={q} q={q} a={a} />
          ))}
        </div>
      </section>
    </>
  );
}
