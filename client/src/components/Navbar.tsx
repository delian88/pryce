import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, Phone, ArrowRight, LayoutDashboard, LogOut } from 'lucide-react';
import { coreSolutions } from '../data/content';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AnimatedLogo } from './AnimatedLogo';

interface NavbarProps {
  onOpenEvaluation: (preset?: { tier?: string; billingCycle?: 'weekly' | 'monthly' | 'annual' }) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenEvaluation }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [solutionsDropdown, setSolutionsDropdown] = useState(false);
  const location = useLocation();
  const { company, logout } = useAuth();
  const toast = useToast();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSolutionsDropdown(false);
  }, [location.pathname]);

  return (
    <>
      {/* Fixed Header Container (Desktop & Mobile) */}
      <div className="fixed top-0 left-0 right-0 z-50 w-full">
        {/* Top micro-bar */}
        <div className="bg-pryce-dark text-slate-300 text-xs py-2 px-4 sm:px-6 lg:px-8 border-b border-white/10 hidden md:block">
          <div className="w-full max-w-7xl mx-auto flex justify-between items-center gap-4">
            <div className="flex items-center space-x-3 xl:space-x-6 min-w-0">
              <span className="flex items-center space-x-2 shrink-0">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>All-in-One MaaS Platform · Integrated 24/7 ShotoraAI Care</span>
              </span>
              <span className="text-slate-400 hidden xl:inline">|</span>
              <span className="hidden xl:inline truncate">KYM-Vetted Marketers · AI Marketing · Commercial ERP</span>
            </div>
            <div className="flex items-center space-x-4 xl:space-x-6 shrink-0 text-[11px] xl:text-xs">
              <a href="tel:+18005827923" className="flex items-center space-x-1.5 hover:text-pryce-cyan transition-colors whitespace-nowrap">
                <Phone className="w-3.5 h-3.5 text-pryce-cyan shrink-0" />
                <span>+1 (800) 582-7923</span>
              </a>
              <span className="text-slate-400">|</span>
              <a href="mailto:info@pryceintercontinental.com" className="hover:text-pryce-cyan transition-colors whitespace-nowrap">
                info@pryceintercontinental.com
              </a>
            </div>
          </div>
        </div>

        {/* Main fixed navigation */}
        <header
          className={`w-full transition-all duration-300 ${isScrolled
              ? 'bg-white/95 backdrop-blur-md shadow-soft py-3'
              : 'bg-white py-3.5 sm:py-4 border-b border-slate-100'
            }`}
        >
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              {/* Animated Logo */}
              <Link to="/" className="shrink-0">
                <AnimatedLogo subtitle="Intercontinental" />
              </Link>

              {/* Desktop Navigation Links (Part 2.5 Navigation Structure) */}
              <nav className="hidden lg:flex items-center space-x-5 xl:space-x-7">
                <Link
                  to="/"
                  className={`text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${location.pathname === '/'
                      ? 'text-pryce-blue font-bold'
                      : 'text-slate-700 hover:text-pryce-blue'
                    }`}
                >
                  Home
                </Link>

                {/* Solutions Dropdown */}
                <div
                  className="relative"
                  onMouseEnter={() => setSolutionsDropdown(true)}
                  onMouseLeave={() => setSolutionsDropdown(false)}
                >
                  <button
                    className={`flex items-center space-x-1 text-xs xl:text-sm font-semibold transition-colors py-2 whitespace-nowrap ${location.pathname.startsWith('/services')
                        ? 'text-pryce-blue font-bold'
                        : 'text-slate-700 hover:text-pryce-blue'
                      }`}
                  >
                    <span>Solutions</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 transition-transform" />
                  </button>

                  {solutionsDropdown && (
                    <div className="absolute top-full left-0 w-96 bg-white rounded-2xl shadow-card border border-slate-100 p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 py-1 mb-1">
                        Core Solutions & ShotoraAI
                      </div>
                      {coreSolutions.map((solution) => (
                        <Link
                          key={solution.id}
                          to={solution.slug}
                          className="flex flex-col p-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-800 group-hover:text-pryce-blue transition-colors">
                              {solution.title}
                            </span>
                            {solution.badge && (
                              <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full shrink-0">
                                {solution.badge}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                            {solution.summary}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to="/how-we-work"
                  className={`text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${location.pathname === '/how-we-work'
                      ? 'text-pryce-blue font-bold'
                      : 'text-slate-700 hover:text-pryce-blue'
                    }`}
                >
                  How We Work
                </Link>

                <Link
                  to="/pricing"
                  className={`text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${location.pathname === '/pricing'
                      ? 'text-pryce-blue font-bold'
                      : 'text-slate-700 hover:text-pryce-blue'
                    }`}
                >
                  Pricing & Plans
                </Link>

                <Link
                  to="/about"
                  className={`text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${location.pathname === '/about'
                      ? 'text-pryce-blue font-bold'
                      : 'text-slate-700 hover:text-pryce-blue'
                    }`}
                >
                  About Pryce
                </Link>

                <Link
                  to="/advisor"
                  className={`text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${location.pathname === '/advisor'
                      ? 'text-pryce-blue font-bold'
                      : 'text-slate-700 hover:text-pryce-blue'
                    }`}
                >
                  Pryce Advisor
                </Link>

                <Link
                  to="/contact"
                  className={`text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${location.pathname === '/contact'
                      ? 'text-pryce-blue font-bold'
                      : 'text-slate-700 hover:text-pryce-blue'
                    }`}
                >
                  Contact Us
                </Link>
              </nav>

              {/* Desktop Action Buttons */}
              <div className="hidden lg:flex items-center space-x-2 shrink-0">
                {company ? (
                  <>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center space-x-2 text-xs xl:text-sm font-bold bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white px-4 py-2.5 rounded-xl shadow-md transition-all whitespace-nowrap shrink-0"
                    >
                      <LayoutDashboard className="w-4 h-4 text-pryce-cyan" />
                      <span>Dashboard</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        toast.info('You have been signed out.');
                      }}
                      className="inline-flex items-center space-x-1.5 text-xs xl:text-sm font-bold bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 px-3 py-2.5 rounded-xl transition-colors whitespace-nowrap"
                      title="Log out"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="text-xs xl:text-sm font-bold text-slate-700 hover:text-pryce-blue px-3 py-2 rounded-xl transition-colors whitespace-nowrap"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex items-center space-x-1.5 text-xs xl:text-sm font-bold bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white px-4 xl:px-5 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                    >
                      <span>Start 7-Day Trial</span>
                      <ArrowRight className="w-3.5 h-3.5 text-pryce-cyan" />
                    </Link>
                  </>
                )}
              </div>

              {/* Mobile hamburger button */}
              <div className="lg:hidden flex items-center space-x-1.5 sm:space-x-3 shrink-0">
                <Link
                  to={company ? '/dashboard' : '/register'}
                  className="text-[11px] sm:text-xs font-bold bg-pryce-navy text-white px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg"
                >
                  {company ? 'Dashboard' : 'Free Trial'}
                </Link>
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-1.5 sm:p-2 text-slate-700 hover:text-pryce-navy focus:outline-none"
                  aria-label="Toggle navigation menu"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Slide-down Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-4 shadow-lg animate-in fade-in duration-200">
              <div className="flex flex-col space-y-1.5">
                <Link
                  to="/"
                  className="px-3 py-2 text-base font-semibold text-slate-800 rounded-lg hover:bg-slate-50"
                >
                  Home
                </Link>
                <Link
                  to="/how-we-work"
                  className="px-3 py-2 text-base font-semibold text-slate-800 rounded-lg hover:bg-slate-50"
                >
                  How We Work
                </Link>
                <Link
                  to="/pricing"
                  className="px-3 py-2 text-base font-semibold text-slate-800 rounded-lg hover:bg-slate-50"
                >
                  Pricing & Plans
                </Link>

                <div className="px-3 py-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Our Solutions
                  </span>
                  <div className="space-y-1.5 pl-2 border-l-2 border-slate-200">
                    {coreSolutions.map((solution) => (
                      <Link
                        key={solution.id}
                        to={solution.slug}
                        className="block py-1.5 text-sm font-medium text-slate-700 hover:text-pryce-blue"
                      >
                        {solution.title}
                      </Link>
                    ))}
                  </div>
                </div>

                <Link
                  to="/about"
                  className="px-3 py-2 text-base font-semibold text-slate-800 rounded-lg hover:bg-slate-50"
                >
                  About Pryce
                </Link>

                <Link
                  to="/advisor"
                  className={`text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${location.pathname === '/advisor'
                      ? 'text-pryce-blue font-bold'
                      : 'text-slate-700 hover:text-pryce-blue'
                    }`}
                >
                  Pryce Advisor
                </Link>

                <Link
                  to="/contact"
                  className="px-3 py-2 text-base font-semibold text-slate-800 rounded-lg hover:bg-slate-50"
                >
                  Contact Us
                </Link>
              </div>

              <div className="pt-2 space-y-2">
                {company ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full flex items-center justify-center space-x-2 text-sm font-bold bg-pryce-navy text-white px-5 py-3 rounded-xl shadow-md"
                    >
                      <LayoutDashboard className="w-4 h-4 text-pryce-cyan" />
                      <span>Open Company Dashboard</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        logout();
                        toast.info('You have been signed out.');
                      }}
                      className="w-full flex items-center justify-center space-x-2 text-sm font-bold bg-rose-50 text-rose-600 px-5 py-2.5 rounded-xl"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full flex items-center justify-center space-x-2 text-sm font-bold bg-pryce-navy text-white px-5 py-3 rounded-xl shadow-md"
                    >
                      <span>Start 7-Day Free Trial</span>
                      <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                    </Link>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full flex items-center justify-center text-sm font-bold bg-slate-100 text-pryce-navy px-5 py-2.5 rounded-xl"
                    >
                      Company Login
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </header>
      </div>
      {/* Spacer matching fixed header height on mobile & desktop */}
      <div className="h-[68px] sm:h-[74px] md:h-[106px] shrink-0" aria-hidden="true" />
    </>
  );
};
