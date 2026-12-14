import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, Lock, LogIn, Loader2, AlertCircle, X, Sun, Moon, ShieldCheck } from 'lucide-react';

interface LoginGateProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onLogin: () => Promise<void>;
  authBusy: boolean;
  authError: string | null;
  onClearError: () => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({
  isDark,
  onToggleTheme,
  onLogin,
  authBusy,
  authError,
  onClearError,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#040711] text-slate-900 dark:text-slate-100 relative overflow-hidden">
      {/* Animated Ambient Background Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[640px] h-[360px] rounded-full bg-cyan-500/18 dark:bg-cyan-500/14 blur-3xl animate-ambient-float"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 right-[-10%] w-[460px] h-[320px] rounded-full bg-blue-600/14 dark:bg-purple-600/12 blur-3xl animate-ambient-drift"
      />

      {/* Minimal Top Bar: Brand + Theme Toggle only */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 h-16 px-4 sm:px-8 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#070c1a]/80 backdrop-blur"
      >
        <div className="flex items-center gap-2.5">
          <motion.span
            whileHover={{ rotate: 12, scale: 1.06 }}
            className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 animate-gradient-flow flex items-center justify-center text-white shadow-[0_0_14px_rgba(6,182,212,0.45)]"
          >
            <Cpu className="w-4 h-4" />
          </motion.span>
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white">
            DSA Visualizer
          </span>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
          <span>{isDark ? 'Dark' : 'Light'}</span>
        </motion.button>
      </motion.header>

      {/* Centered Auth Gate Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-cyan-500/30 bg-white/95 dark:bg-[#080e1f]/95 backdrop-blur-md p-6 sm:p-8 shadow-2xl space-y-6"
        >
          <div className="flex flex-col items-center text-center space-y-3">
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-14 h-14 rounded-2xl border border-cyan-500/40 bg-cyan-500/12 flex items-center justify-center text-cyan-500 animate-glow-pulse"
            >
              <Lock className="w-7 h-7" />
            </motion.div>

            <div className="space-y-1.5">
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Sign In Required
              </p>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
                Unlock DSA Visualizer
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Sign in with your Google account to access all 3D DSA labs, 2,500+ practice questions, Code Playground, AI Mock Interviews, and PeerUp+ Communication Hub.
              </p>
            </div>
          </div>

          <AnimatePresence>
            {authError && (
              <motion.div
                initial={{ opacity: 0, height: 0, scale: 0.96 }}
                animate={{ opacity: 1, height: 'auto', scale: 1 }}
                exit={{ opacity: 0, height: 0, scale: 0.96 }}
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start justify-between gap-2 overflow-hidden"
              >
                <span className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </span>
                <button
                  type="button"
                  onClick={onClearError}
                  aria-label="Dismiss sign-in error"
                  className="p-0.5 rounded hover:bg-rose-500/20 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => void onLogin()}
            disabled={authBusy}
            className="w-full py-3.5 px-5 rounded-xl text-sm sm:text-base font-bold bg-gradient-to-r from-cyan-500 via-blue-600 to-cyan-500 animate-gradient-flow text-white shadow-[0_0_24px_-4px_rgba(6,182,212,0.65)] disabled:opacity-60 transition-all cursor-pointer flex items-center justify-center gap-2.5"
          >
            {authBusy ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
            <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
          </motion.button>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Protected workspace · Progress synced to your account</span>
          </div>
        </motion.div>
      </main>

      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.4 }}
        className="relative z-10 py-3 text-center text-xs font-medium text-cyan-600 dark:text-cyan-400"
      >
        made by @Vishal😁
      </motion.footer>
    </div>
  );
};
