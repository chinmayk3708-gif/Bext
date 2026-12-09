import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Shield, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ADMIN_USERNAME,
  isSupabaseConfigured,
} from '../config/supabaseConfig';
import { signInAdminWithUsername } from '../lib/supabaseService';

interface AdminLoginModalProps {
  isOpen: boolean;
  previewPasswordSet: string | null;
  onSetPreviewPassword: (pwd: string) => void;
  onClose: () => void;
  onLoginSuccess: () => void;
}

export function AdminLoginModal({
  isOpen,
  previewPasswordSet,
  onSetPreviewPassword,
  onClose,
  onLoginSuccess,
}: AdminLoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const supabaseLive = isSupabaseConfigured();

  useEffect(() => {
    if (!isOpen) {
      setUsername('');
      setPassword('');
      setError('');
      setShowPassword(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError('Enter both username and password.');
      return;
    }

    if (!supabaseLive) {
      if (trimmedUser.toLowerCase() !== ADMIN_USERNAME.toLowerCase()) {
        setError('Invalid admin username.');
        return;
      }
      if (password.length < 6) {
        setError('Choose a password with at least 6 characters.');
        return;
      }
      if (!previewPasswordSet) {
        onSetPreviewPassword(password);
        onLoginSuccess();
        return;
      }
      if (password !== previewPasswordSet) {
        setError('Incorrect session password.');
        return;
      }
      onLoginSuccess();
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInAdminWithUsername(trimmedUser, password);
      if (!result.success) {
        setError(result.error || 'Authentication failed.');
      } else {
        onLoginSuccess();
      }
    } catch {
      setError('Unable to reach Supabase authentication service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-login-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md rounded-2xl bg-[#111116] border border-white/12 shadow-2xl p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/6 border border-white/12 flex items-center justify-center">
                <Shield className="w-5 h-5 text-violet-300" />
              </div>
              <div>
                <h2
                  id="admin-login-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Admin Access
                </h2>
                <p className="text-xs text-zinc-400">
                  Private portal control &amp; customizer
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
              aria-label="Close admin login"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!supabaseLive && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
              Supabase keys are not configured yet (Preview Mode). Sign in with username{' '}
              <span className="font-mono-tabular font-semibold text-white">
                {ADMIN_USERNAME}
              </span>{' '}
              and {previewPasswordSet ? 'your session password' : 'choose a 6+ char session password'} to preview the Admin Dashboard locally.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-username"
                className="text-xs font-medium text-zinc-300 block"
              >
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="text-xs font-medium text-zinc-300 block"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="neon-btn-primary w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Verifying...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
