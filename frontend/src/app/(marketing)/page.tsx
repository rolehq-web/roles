import { Hero, LinkCards, DiffSection, CategoriesSection, BlogSection } from '@/features/marketing/components/sections';
import { TopEmployers } from '@/features/marketing/components/TopEmployers';
import { LatestJobs } from '@/features/marketing/components/LatestJobs';

export default function HomePage() {
  return (
    <>
      <Hero />
      <LinkCards />
      <DiffSection />
      <CategoriesSection />
      <TopEmployers />
      <LatestJobs />
      <BlogSection />
    </>
  );
}
