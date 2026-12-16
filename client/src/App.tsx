import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { EvaluationModal } from './components/EvaluationModal';
import { Home } from './pages/Home';
import { HowWeWorkPage } from './pages/HowWeWorkPage';
import { PricingPage } from './pages/PricingPage';
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { MarketingOutsourcingPage } from './pages/MarketingOutsourcingPage';
import { SalesRepOutsourcingPage } from './pages/SalesRepOutsourcingPage';
import { OmnichannelCxPage } from './pages/OmnichannelCxPage';
import { ConsultingPage } from './pages/ConsultingPage';
import { IntegratedSalesPage } from './pages/IntegratedSalesPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdvisorPage } from './pages/AdvisorPage';
import { LegalPage } from './pages/LegalPage';
import { CookieConsentBanner } from './components/CookieConsentBanner';

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell() {
  const location = useLocation();
  const isFullScreenApp =
    location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/admin');

  const [isEvaluationOpen, setIsEvaluationOpen] = useState(false);
  const [modalPreset, setModalPreset] = useState<{
    tier?: string;
    billingCycle?: 'weekly' | 'monthly' | 'annual';
  }>({});

  const handleOpenEvaluation = (preset?: {
    tier?: string;
    billingCycle?: 'weekly' | 'monthly' | 'annual';
  }) => {
    setModalPreset(preset || {});
    setIsEvaluationOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800">
      {!isFullScreenApp && <Navbar onOpenEvaluation={handleOpenEvaluation} />}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/how-we-work" element={<HowWeWorkPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/pricing" element={<PricingPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/dashboard/:section" element={<DashboardPage />} />
          <Route path="/dashboard/:section/:sub" element={<DashboardPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/:tab" element={<AdminDashboardPage />} />
          <Route path="/services/marketing-outsourcing" element={<MarketingOutsourcingPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/services/sales-rep-outsourcing" element={<SalesRepOutsourcingPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/services/omnichannel-cx" element={<OmnichannelCxPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/services/commercial-consulting" element={<ConsultingPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/services/integrated-sales" element={<IntegratedSalesPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/about" element={<AboutPage onOpenEvaluation={handleOpenEvaluation} />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/advisor" element={<AdvisorPage />} />
          <Route path="/legal/:doc" element={<LegalPage />} />
          <Route path="*" element={<Home onOpenEvaluation={handleOpenEvaluation} />} />
        </Routes>
      </main>
      {!isFullScreenApp && <Footer />}
      {!isFullScreenApp && <CookieConsentBanner />}
      <EvaluationModal
        isOpen={isEvaluationOpen}
        onClose={() => setIsEvaluationOpen(false)}
        defaultTier={modalPreset.tier}
        defaultBillingCycle={modalPreset.billingCycle}
      />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <SiteConfigProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <AppShell />
          </BrowserRouter>
        </AuthProvider>
      </SiteConfigProvider>
    </ToastProvider>
  );
}

export default App;
