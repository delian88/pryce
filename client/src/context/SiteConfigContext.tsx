import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { heroContent, siteMetadata } from '../data/content';

export interface LiveSiteSettings {
  companyName: string;
  shortName: string;
  tagline: string;
  logoUrl: string;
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
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  features: string[];
  isActive: boolean;
  sortOrder: number;
}

const DEFAULT_SETTINGS: LiveSiteSettings = {
  companyName: siteMetadata.name,
  shortName: siteMetadata.shortName,
  tagline: siteMetadata.tagline,
  logoUrl: '/assets/favicon-128x128.png',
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
  refreshSiteConfig: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  settings: DEFAULT_SETTINGS,
  packages: [],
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

  return (
    <SiteConfigContext.Provider value={{ settings, packages, refreshSiteConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
};

export function useSiteConfig(): SiteConfigContextValue {
  return useContext(SiteConfigContext);
}
