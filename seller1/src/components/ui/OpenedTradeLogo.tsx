import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export interface OpenedTradeLogoProps {
  variant?: 'light' | 'dark';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  iconOnly?: boolean;
  href?: string;
  className?: string;
}

const ICON_SIZE_MAP: Record<NonNullable<OpenedTradeLogoProps['size']>, number> = {
  xs: 24,
  sm: 30,
  md: 38,
  lg: 48,
  xl: 64,
};

const TEXT_SIZE_MAP: Record<NonNullable<OpenedTradeLogoProps['size']>, string> = {
  xs: 'text-base',
  sm: 'text-lg',
  md: 'text-xl sm:text-2xl',
  lg: 'text-2xl sm:text-3xl',
  xl: 'text-3xl sm:text-4xl',
};

/**
 * Official OpenedTrade brand mark and wordmark component, aligned with the
 * buyer2 design system.
 */
export const OpenedTradeLogo = memo(function OpenedTradeLogo({
  variant = 'light',
  size = 'md',
  showTagline = false,
  iconOnly = false,
  href = '/seller/dashboard',
  className = '',
}: OpenedTradeLogoProps) {
  const iconPx = ICON_SIZE_MAP[size];
  const textSize = TEXT_SIZE_MAP[size];
  const isDark = variant === 'dark';

  const content = (
    <div className={cn('group inline-flex select-none items-center gap-2.5 sm:gap-3', className)}>
      {/* Official Brand Round Icon */}
      <div
        className="relative shrink-0 transition-transform duration-300 group-hover:scale-105"
        style={{ width: iconPx, height: iconPx }}
      >
        <img
          src="/images/openedtrade-logo.png"
          alt="OpenedTrade.com Logo"
          width={iconPx}
          height={iconPx}
          className="h-full w-full object-contain drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]"
        />
      </div>

      {/* Typography */}
      {!iconOnly && (
        <div className="flex flex-col leading-none">
          <div className={cn('flex items-baseline font-black tracking-tight', textSize)}>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>Opened</span>
            <span className="bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 bg-clip-text font-black text-transparent">
              Trade
            </span>
          </div>
          {showTagline && (
            <span
              className={cn(
                'mt-0.5 text-[9.5px] font-bold uppercase tracking-wide',
                isDark ? 'text-slate-300' : 'text-slate-500'
              )}
            >
              One Marketplace. Endless Opportunities.
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        to={href}
        className="inline-flex items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
        aria-label="OpenedTrade Seller Hub Home"
      >
        {content}
      </Link>
    );
  }

  return content;
});

OpenedTradeLogo.displayName = 'OpenedTradeLogo';

export default OpenedTradeLogo;

