import { Hero, LinkCards, DiffSection, CategoriesSection, BlogSection } from '@/features/marketing/components/sections';
import { TopEmployers } from '@/features/marketing/components/TopEmployers';

export default function HomePage() {
  return (
    <>
      <Hero />
      <LinkCards />
      <DiffSection />
      <CategoriesSection />
      <TopEmployers />
      <BlogSection />
    </>
  );
}
