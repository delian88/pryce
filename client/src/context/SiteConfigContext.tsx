import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { heroContent, siteMetadata } from '../data/content';

export interface LiveSiteSettings {
  companyName: string;
  shortName: string;
  tagline: string;
  logoUrl: string;
  defaultCurrency: string;
  currencySymbol: string;
  heroBadgeLeft: string;
  heroBadgeRight: string;
  heroHeadlinePrefix: string;
  heroHeadlineSuffix: string;
  heroSubheadline: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  footerTagline: string;
}

export interface LivePackage {
  id: string;
  slug: string;
  name: string;
  badge?: string;
  teamSize: string;
  tagline: string;
  weeklyPrice: number;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  features: string[];
  isActive: boolean;
  sortOrder: number;
}

export const CURRENCY_PRESETS: { code: string; symbol: string; name: string }[] = [
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira (₦)' },
  { code: 'USD', symbol: '$', name: 'US Dollar ($)' },
  { code: 'GBP', symbol: '£', name: 'British Pound (£)' },
  { code: 'EUR', symbol: '€', name: 'Euro (€)' },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi (₵)' },
  { code: 'KES', symbol: 'KSh ', name: 'Kenyan Shilling (KSh)' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand (R)' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar (C$)' }
];

export function getSymbolForCurrency(code?: string, fallbackSymbol = '₦'): string {
  if (!code) return fallbackSymbol;
  const upper = code.trim().toUpperCase();
  const preset = CURRENCY_PRESETS.find((c) => c.code === upper);
  return preset ? preset.symbol : `${upper} `;
}

const DEFAULT_SETTINGS: LiveSiteSettings = {
  companyName: siteMetadata.name,
  shortName: siteMetadata.shortName,
  tagline: siteMetadata.tagline,
  logoUrl: '/assets/favicon-128x128.png',
  defaultCurrency: 'NGN',
  currencySymbol: '₦',
  heroBadgeLeft: heroContent.badgeLeft,
  heroBadgeRight: heroContent.badgeRight,
  heroHeadlinePrefix: heroContent.headlinePrefix,
  heroHeadlineSuffix: heroContent.headlineSuffix,
  heroSubheadline: heroContent.subheadline,
  contactPhone: siteMetadata.phone,
  contactEmail: siteMetadata.email,
  contactAddress: siteMetadata.address,
  footerTagline: siteMetadata.footerTagline
};

interface SiteConfigContextValue {
  settings: LiveSiteSettings;
  packages: LivePackage[];
  formatCurrency: (amount: number, overrideCurrency?: string) => string;
  refreshSiteConfig: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  settings: DEFAULT_SETTINGS,
  packages: [],
  formatCurrency: (amount) => `₦${Number(amount || 0).toLocaleString()}`,
  refreshSiteConfig: async () => {}
});

export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<LiveSiteSettings>(DEFAULT_SETTINGS);
  const [packages, setPackages] = useState<LivePackage[]>([]);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/site-config');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
        if (Array.isArray(data.packages)) setPackages(data.packages);
      }
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    refreshSiteConfig();
  }, [refreshSiteConfig]);

  const formatCurrency = useCallback(
    (amount: number, overrideCurrency?: string) => {
      const num = Number(amount || 0).toLocaleString();
      if (overrideCurrency && overrideCurrency.toUpperCase() !== settings.defaultCurrency.toUpperCase()) {
        return `${getSymbolForCurrency(overrideCurrency)}${num}`;
      }
      const sym = settings.currencySymbol || getSymbolForCurrency(settings.defaultCurrency, '₦');
      return `${sym}${num}`;
    },
    [settings.defaultCurrency, settings.currencySymbol]
  );

  return (
    <SiteConfigContext.Provider value={{ settings, packages, formatCurrency, refreshSiteConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
};

export function useSiteConfig(): SiteConfigContextValue {
  return useContext(SiteConfigContext);
}
