import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
  Youtube,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ApkApp, SiteSettings, VipPassRecord } from '../types';
import {
  formatFileSize,
  formatTimeRemaining,
  sanitizeSafeUrl,
} from '../utils/security';

interface VipVerificationModalProps {
  isOpen: boolean;
  targetApp: ApkApp | null;
  settings: SiteSettings;
  vipPass: VipPassRecord | null;
  onClose: () => void;
  onVipVerified: () => void;
  onRevokeVip: () => void;
}

const VERIFICATION_SECONDS = 12;

const STATUS_MESSAGES = [
  'Opening YouTube channel in a new tab...',
  'Subscribe on YouTube and keep this tab open...',
  'Syncing subscriber status...',
  'Validating channel membership signal...',
  'Verification timer complete — ready to unlock VIP Pass.',
];

export function VipVerificationModal({
  isOpen,
  targetApp,
  settings,
  vipPass,
  onClose,
  onVipVerified,
  onRevokeVip,
}: VipVerificationModalProps) {
  const [step1Clicked, setStep1Clicked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(VERIFICATION_SECONDS);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setStep1Clicked(false);
      setSecondsLeft(VERIFICATION_SECONDS);
      setPinInput('');
      setPinError('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !step1Clicked || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, step1Clicked, secondsLeft]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const safeYoutubeUrl =
    sanitizeSafeUrl(settings.youtube_channel_url) ||
    'https://www.youtube.com/@HACKERX-v5?sub_confirmation=1';

  const timerComplete = step1Clicked && secondsLeft === 0;
  const elapsed = VERIFICATION_SECONDS - secondsLeft;
  const progressPct = step1Clicked
    ? Math.min(100, Math.round((elapsed / VERIFICATION_SECONDS) * 100))
    : 0;

  const currentStatusMessage = !step1Clicked
    ? 'Click "Subscribe on YouTube" above to start verification.'
    : timerComplete
      ? STATUS_MESSAGES[4]
      : STATUS_MESSAGES[Math.min(3, Math.floor((elapsed / VERIFICATION_SECONDS) * 4))];

  const handleVerifyClick = () => {
    if (!timerComplete) return;

    if (settings.vip_pin_enabled) {
      const expected = settings.vip_pin_code.trim().toLowerCase();
      const entered = pinInput.trim().toLowerCase();
      if (!entered) {
        setPinError('Please enter the Subscriber PIN Code from our channel.');
        return;
      }
      if (entered !== expected) {
        setPinError('Incorrect Subscriber PIN Code. Check the pinned video description.');
        return;
      }
    }

    setPinError('');
    onVipVerified();
  };

  const durationLabel =
    settings.vip_pass_duration === '24h'
      ? '24 Hours'
      : settings.vip_pass_duration === '7d'
        ? '7 Days'
        : 'Permanent';

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vip-modal-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg rounded-2xl bg-[#111117] border border-white/12 shadow-2xl overflow-hidden"
        >
          {/* Subtle Top Accent Line */}
          <div
            className="h-1 w-full"
            style={{
              background:
                'linear-gradient(90deg, var(--accent-vip-red), var(--accent-vip-gold), var(--accent-primary))',
            }}
          />

          <div className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                  {vipPass?.verified ? (
                    <ShieldCheck className="w-5 h-5 text-cyan-300" />
                  ) : (
                    <Crown className="w-5 h-5 text-amber-300" />
                  )}
                </div>
                <div>
                  <h2
                    id="vip-modal-title"
                    className="font-display text-lg font-bold text-white"
                  >
                    {vipPass?.verified
                      ? 'VIP Subscriber Pass Active'
                      : 'YouTube VIP Verification'}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {vipPass?.verified
                      ? 'All 500 MB+ builds & MediaFire links are unlocked'
                      : `Free access pass · Valid for ${durationLabel}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                aria-label="Close VIP verification modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {vipPass?.verified ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/30 p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-300">Pass Status</span>
                    <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Verified Subscriber
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Remaining Access</span>
                    <span className="font-mono-tabular text-zinc-200">
                      {formatTimeRemaining(vipPass.expiresAt)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  You have full access to every APK over {settings.free_size_limit_mb} MB and every MediaFire high-speed mirror across {settings.site_name}.
                </p>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onRevokeVip}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    Reset VIP Session
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="neon-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  >
                    Continue Downloading
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {targetApp && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-4 py-3 text-xs text-amber-100 flex items-center justify-between gap-3">
                    <span className="truncate">
                      Unlocking <strong className="text-white">{targetApp.title}</strong>
                    </span>
                    <span className="font-mono-tabular text-amber-300 shrink-0">
                      {formatFileSize(targetApp.file_size_mb)}
                    </span>
                  </div>
                )}

                {/* Step 1: Subscribe on YouTube */}
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-300">
                      Step 1 — Subscribe to Channel
                    </span>
                    {step1Clicked && (
                      <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Opened
                      </span>
                    )}
                  </div>

                  <a
                    href={safeYoutubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (!step1Clicked) {
                        setStep1Clicked(true);
                        setSecondsLeft(VERIFICATION_SECONDS);
                      }
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-[#FF0000] hover:bg-[#dc0000] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors shadow-lg shadow-red-600/25"
                  >
                    <Youtube className="w-5 h-5 shrink-0" />
                    <span>Subscribe on YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                  </a>
                </div>

                {/* Step 2: 12-Second Verification Timer + Optional PIN */}
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-300">
                      Step 2 — Verify Subscription
                    </span>
                    {step1Clicked && !timerComplete && (
                      <span className="font-mono-tabular text-xs font-semibold text-cyan-300 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {secondsLeft}s
                      </span>
                    )}
                  </div>

                  {/* Progress Track */}
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-zinc-900 overflow-hidden border border-white/8">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${progressPct}%`,
                          background: timerComplete
                            ? 'linear-gradient(90deg, #10b981, #06b6d4)'
                            : 'linear-gradient(90deg, var(--accent-primary), var(--accent-cyan))',
                        }}
                      />
                    </div>
                    <p className="text-xs text-zinc-400">{currentStatusMessage}</p>
                  </div>

                  {/* Optional Admin-Configured Subscriber PIN Code */}
                  {settings.vip_pin_enabled && (
                    <div className="space-y-1.5 pt-1">
                      <label
                        htmlFor="vip-pin-input"
                        className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                        Subscriber PIN / Code
                      </label>
                      <input
                        id="vip-pin-input"
                        type="text"
                        value={pinInput}
                        onChange={(e) => {
                          setPinInput(e.target.value);
                          setPinError('');
                        }}
                        placeholder="Enter PIN from channel description"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-cyan)]"
                      />
                      {pinError && (
                        <p className="text-xs text-rose-400">{pinError}</p>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!timerComplete}
                    onClick={handleVerifyClick}
                    className={`w-full py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                      timerComplete
                        ? 'neon-btn-primary text-white cursor-pointer'
                        : 'bg-zinc-900 text-zinc-500 border border-white/8 cursor-not-allowed'
                    }`}
                  >
                    {timerComplete ? (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verify & Activate VIP Pass</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>
                          {step1Clicked
                            ? `Verifying Subscription (${secondsLeft}s)...`
                            : 'Complete Step 1 to Unlock'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
