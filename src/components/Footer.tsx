import { useRef } from 'react';
import type { AppCategory, SiteSettings } from '../types';

interface FooterProps {
  settings: SiteSettings;
  onSelectCategory: (cat: 'All' | AppCategory) => void;
  onTriggerAdminLogin: () => void;
}

export function Footer({
  settings,
  onSelectCategory,
  onTriggerAdminLogin,
}: FooterProps) {
  const clickCountRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);

  const handleCopyrightClick = () => {
    clickCountRef.current += 1;

    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
    }

    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      onTriggerAdminLogin();
      return;
    }

    resetTimerRef.current = window.setTimeout(() => {
      clickCountRef.current = 0;
    }, 2500);
  };

  const jumpToCategory = (cat: 'All' | AppCategory) => {
    onSelectCategory(cat);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="mt-20 border-t border-white/10 bg-[#07070a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <p className="font-display font-bold text-white text-base">
            {settings.site_name}
          </p>
          <p className="text-xs text-zinc-400 mt-1 max-w-md">
            {settings.tagline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
          {(['All', 'Games', 'Tools', 'Mods', 'Apps'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => jumpToCategory(cat)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Hidden Admin Trigger: click copyright text 5 times */}
        <p
          onClick={handleCopyrightClick}
          className="text-xs text-zinc-500 select-none cursor-default"
        >
          © {new Date().getFullYear()} {settings.site_name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
