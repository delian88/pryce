import React from 'react';
import { motion } from 'framer-motion';
import { useSiteConfig } from '../context/SiteConfigContext';

interface AnimatedLogoProps {
  subtitle?: string;
  size?: 'sm' | 'md';
  variant?: 'default' | 'dashboard';
}

export const AnimatedLogo: React.FC<AnimatedLogoProps> = ({
  subtitle = 'Intercontinental',
  size = 'md',
  variant = 'default'
}) => {
  const { settings } = useSiteConfig();
  const boxSize = size === 'sm' ? 'w-9 h-9' : 'w-9 h-9 sm:w-10 sm:h-10';
  const imgSize = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7 sm:w-8 sm:h-8';

  return (
    <div className="flex items-center space-x-2.5 group select-none">
      {/* Animated Emblem Badge */}
      <motion.div
        whileHover={{ scale: 1.08, rotate: -4 }}
        whileTap={{ scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`relative ${boxSize} rounded-xl overflow-hidden shadow-md flex items-center justify-center bg-gradient-to-br from-pryce-navy via-[#2563eb] to-pryce-dark shrink-0`}
      >
        {/* Soft breathing ambient glow */}
        <motion.div
          animate={{ opacity: [0.25, 0.6, 0.25], scale: [0.95, 1.12, 0.95] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 bg-gradient-to-tr from-pryce-cyan/40 via-transparent to-white/25 pointer-events-none"
        />

        {/* Periodic diagonal light shimmer */}
        <motion.div
          animate={{ x: ['-140%', '180%'] }}
          transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 3.5, ease: 'easeInOut' }}
          className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none"
        />

        {/* Floating Pryce Emblem */}
        <motion.img
          src={settings.logoUrl || '/assets/favicon-128x128.png'}
          alt={settings.shortName || 'Pryce'}
          animate={{ y: [0, -1.5, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className={`${imgSize} object-contain relative z-10 drop-shadow-sm`}
        />
      </motion.div>

      {/* Brand Wordmark */}
      <div className="flex flex-col min-w-0">
        <span
          className={`${
            size === 'sm' ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
          } font-black font-display tracking-tight leading-none bg-clip-text text-transparent ${
            variant === 'dashboard'
              ? 'bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-pryce-navy'
              : 'bg-gradient-to-r from-pryce-navy via-pryce-blue to-pryce-navy'
          }`}
        >
          {settings.shortName || 'Pryce'}
        </span>
        <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-slate-400 uppercase mt-0.5 truncate max-w-[150px] sm:max-w-[200px]">
          {subtitle}
        </span>
      </div>
    </div>
  );
};
