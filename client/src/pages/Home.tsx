import React from 'react';
import { Hero } from '../components/Hero';
import { WhyPartner } from '../components/WhyPartner';
import { CoreSolutionsGrid } from '../components/CoreSolutionsGrid';
import { DetailedOfferings } from '../components/DetailedOfferings';
import { ContactSection } from '../components/ContactSection';
import { ArticlesSection } from '../components/ArticlesSection';

interface HomeProps {
  onOpenEvaluation: () => void;
}

export const Home: React.FC<HomeProps> = ({ onOpenEvaluation }) => {
  return (
    <div className="space-y-0">
      <Hero onOpenEvaluation={onOpenEvaluation} />
      <WhyPartner />
      <CoreSolutionsGrid />
      <DetailedOfferings onOpenEvaluation={onOpenEvaluation} />
      <ArticlesSection />
      <ContactSection />
    </div>
  );
};
