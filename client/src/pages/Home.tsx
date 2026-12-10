import React from 'react';
import { Hero } from '../components/Hero';
import { SubscriptionPillars } from '../components/SubscriptionPillars';
import { WhyPartner } from '../components/WhyPartner';
import { CoreSolutionsGrid } from '../components/CoreSolutionsGrid';
import { DetailedOfferings } from '../components/DetailedOfferings';
import { ContactSection } from '../components/ContactSection';
import { ArticlesSection } from '../components/ArticlesSection';

interface HomeProps {
  onOpenEvaluation: (preset?: { tier?: string; billingCycle?: 'weekly' | 'monthly' | 'annual' }) => void;
}

export const Home: React.FC<HomeProps> = ({ onOpenEvaluation }) => {
  return (
    <div className="space-y-0">
      <Hero onOpenEvaluation={onOpenEvaluation} />
      <SubscriptionPillars onOpenEvaluation={onOpenEvaluation} />
      <CoreSolutionsGrid />
      <DetailedOfferings onOpenEvaluation={onOpenEvaluation} />
      <WhyPartner />
      <ArticlesSection />
      <ContactSection />
    </div>
  );
};
