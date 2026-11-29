import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { EvaluationModal } from './components/EvaluationModal';
import { Home } from './pages/Home';
import { MarketingOutsourcingPage } from './pages/MarketingOutsourcingPage';
import { SalesRepOutsourcingPage } from './pages/SalesRepOutsourcingPage';
import { OmnichannelCxPage } from './pages/OmnichannelCxPage';
import { ConsultingPage } from './pages/ConsultingPage';
import { IntegratedSalesPage } from './pages/IntegratedSalesPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  const [isEvaluationOpen, setIsEvaluationOpen] = useState(false);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="min-h-screen flex flex-col bg-white text-slate-800">
        <Navbar onOpenEvaluation={() => setIsEvaluationOpen(true)} />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
            <Route path="/services/marketing-outsourcing" element={<MarketingOutsourcingPage onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
            <Route path="/services/sales-rep-outsourcing" element={<SalesRepOutsourcingPage onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
            <Route path="/services/omnichannel-cx" element={<OmnichannelCxPage onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
            <Route path="/services/commercial-consulting" element={<ConsultingPage onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
            <Route path="/services/integrated-sales" element={<IntegratedSalesPage onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
            <Route path="/about" element={<AboutPage onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<Home onOpenEvaluation={() => setIsEvaluationOpen(true)} />} />
          </Routes>
        </main>
        <Footer />
        <EvaluationModal
          isOpen={isEvaluationOpen}
          onClose={() => setIsEvaluationOpen(false)}
        />
      </div>
    </BrowserRouter>
  );
}

export default App;
