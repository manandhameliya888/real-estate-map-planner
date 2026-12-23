import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHero } from '@/components/site/blocks';
import { ResourceLibrary } from '@/components/site/ResourceLibrary';

export const metadata: Metadata = {
  title: 'Free real estate feasibility calculators — PlotPlanner',
  description: 'Free density, unit count, parking, FAR, earthwork, impervious coverage and pro forma calculators, plus a site analysis checklist.',
};

export default function ResourcesPage() {
  return (
    <>
      <PageHero
        eyebrow="Resources"
        title="Free real estate feasibility tools"
        intro="Quick calculators for the numbers every site conversation starts with. No sign-up, nothing to install — and when you’re ready, test the site for real in the planner."
      />
      <Suspense>
        <ResourceLibrary />
      </Suspense>
    </>
  );
}
