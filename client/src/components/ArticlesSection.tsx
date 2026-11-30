import React from 'react';
import { blogArticles } from '../data/content';
import { ArrowUpRight, BookOpen, Clock, Calendar } from 'lucide-react';

export const ArticlesSection: React.FC = () => {
  return (
    <section id="insights" className="py-20 lg:py-28 xl:py-32 2xl:py-36 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5 text-pryce-blue" />
              <span>Our Blog & News</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black font-display text-pryce-navy tracking-tight">
              Strategic Insights for Modern Commercial Teams
            </h2>

            <p className="text-base text-slate-600 leading-relaxed">
              Explore our helpful articles and discover the best operational frameworks for demand generation, BDR deployment, and omnichannel retention.
            </p>
          </div>

          <a
            href="#contact"
            className="inline-flex items-center space-x-2 text-sm font-bold text-pryce-navy hover:text-pryce-blue group"
          >
            <span>Subscribe to Executive Briefing</span>
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </a>
        </div>

        {/* 3 Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {blogArticles.map((art) => (
            <article
              key={art.id}
              className="bg-slate-50/70 hover:bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 hover:border-pryce-blue/40 shadow-xs hover:shadow-card transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-4">
                  <span className="px-2.5 py-1 rounded-md bg-blue-50 text-pryce-blue font-bold">
                    {art.category}
                  </span>
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{art.readTime}</span>
                  </span>
                </div>

                <h3 className="text-xl font-bold font-display text-pryce-navy mb-3 group-hover:text-pryce-blue transition-colors leading-snug">
                  {art.title}
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed font-normal mb-6">
                  {art.snippet}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200/60 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center space-x-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{art.date}</span>
                </span>
                <span className="text-xs font-bold text-pryce-navy group-hover:text-pryce-blue flex items-center space-x-1">
                  <span>Read Article</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
};
