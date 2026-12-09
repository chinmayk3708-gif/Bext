import { useState } from 'react';
import { Cpu, Gamepad2, Layers, Smartphone } from 'lucide-react';
import type { AppCategory } from '../types';
import { sanitizeSafeUrl } from '../utils/security';

interface AppIconProps {
  src?: string | null;
  title: string;
  category: AppCategory;
  sizeClass?: string;
  roundedClass?: string;
}

export function AppIcon({
  src,
  title,
  category,
  sizeClass = 'w-14 h-14',
  roundedClass = 'rounded-xl',
}: AppIconProps) {
  const [failed, setFailed] = useState(false);
  const safeUrl = sanitizeSafeUrl(src);

  const renderFallbackIcon = () => {
    switch (category) {
      case 'Games':
        return <Gamepad2 className="w-6 h-6 text-violet-300" />;
      case 'Tools':
        return <Cpu className="w-6 h-6 text-cyan-300" />;
      case 'Mods':
        return <Layers className="w-6 h-6 text-blue-300" />;
      default:
        return <Smartphone className="w-6 h-6 text-zinc-200" />;
    }
  };

  if (!safeUrl || failed) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} shrink-0 relative overflow-hidden flex items-center justify-center border border-white/10`}
        style={{
          background:
            category === 'Games'
              ? 'linear-gradient(135deg, rgba(139,92,246,0.28), rgba(15,15,24,0.95))'
              : category === 'Tools'
                ? 'linear-gradient(135deg, rgba(6,182,212,0.26), rgba(15,15,24,0.95))'
                : category === 'Mods'
                  ? 'linear-gradient(135deg, rgba(59,130,246,0.28), rgba(15,15,24,0.95))'
                  : 'linear-gradient(135deg, rgba(161,161,170,0.22), rgba(15,15,24,0.95))',
        }}
        aria-label={`${title} icon`}
      >
        {renderFallbackIcon()}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${roundedClass} shrink-0 relative overflow-hidden bg-zinc-950 border border-white/10`}
    >
      <img
        src={safeUrl}
        alt={`${title} icon`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover scale-[1.08]"
      />
    </div>
  );
}
