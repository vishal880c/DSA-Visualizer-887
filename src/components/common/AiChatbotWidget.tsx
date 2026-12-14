import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  Send,
  X,
  Loader2,
  Trash2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import type { DSAModuleId } from '../../dsa/types';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface AiChatbotWidgetProps {
  activeModule: DSAModuleId;
  userName?: string | null;
}

const QUICK_PROMPTS = [
  'Explain Binary Search complexity',
  'How to solve Two Sum optimally?',
  'Compare BFS vs DFS',
  '2,500 DSA Sheet kaise use kare?',
];

export const AiChatbotWidget: React.FC<AiChatbotWidgetProps> = ({ activeModule, userName }) => {
  const [open, setOpen] = useState(false);
  const [languageMode, setLanguageMode] = useState<'auto' | 'hinglish'>('auto');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'model',
      text: `Hi${userName ? ` ${userName}` : ''}! I'm your DSA AI Assistant. Ask me any coding, algorithm, complexity, or placement question!`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  async function sendMessage(overrideText?: string) {
    const trimmed = (overrideText ?? input).trim();
    if (!trimmed || loading) return;

    setError(null);
    if (!overrideText) setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome-msg')
      .slice(-12)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          languageMode,
          activeModule,
          userName: userName || 'Learner',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Chatbot response failed.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: String(data.reply ?? 'No reply returned.'),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI chatbot.');
    } finally {
      setLoading(false);
    }
  }

  function handleClearChat() {
    setError(null);
    setMessages([
      {
        id: 'welcome-msg',
        role: 'model',
        text: `Chat cleared! Ask me any DSA, coding, or interview prep question.`,
      },
    ]);
  }

  return (
    <div className="fixed bottom-4 right-3 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            aria-label="AI Chatbot Assistant"
            className="w-[calc(100vw-1.5rem)] sm:w-[395px] h-[min(78dvh,560px)] rounded-2xl border border-cyan-500/35 bg-white dark:bg-[#080f22] shadow-[0_20px_60px_-15px_rgba(6,182,212,0.45)] flex flex-col overflow-hidden origin-bottom-right"
          >
          {/* Header */}
          <header className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b132b] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-[0_0_16px_-3px_rgba(6,182,212,0.75)]">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                  DSA AI Chatbot
                </h2>
                <p className="text-[11px] text-cyan-600 dark:text-cyan-400 truncate font-medium">
                  DSA &amp; Coding Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setLanguageMode((m) => (m === 'auto' ? 'hinglish' : 'auto'))}
                title="Toggle language mode"
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                  languageMode === 'hinglish'
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {languageMode === 'hinglish' ? 'Hinglish' : 'Auto Lang'}
              </button>
              <button
                type="button"
                onClick={handleClearChat}
                aria-label="Clear chat"
                title="Clear chat"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Chatbot"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-sm'
                      : 'bg-slate-100 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </motion.div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 text-xs text-cyan-600 dark:text-cyan-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                disabled={loading}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-700 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-600 dark:hover:text-cyan-300 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b132b] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask any DSA or coding question..."
              className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs sm:text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white disabled:opacity-50 cursor-pointer shrink-0 transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.06, y: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Minimize AI Chatbot' : 'Open AI Chatbot'}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-cyan-500 animate-gradient-flow text-white font-semibold text-xs sm:text-sm animate-glow-pulse transition-all cursor-pointer"
      >
        {open ? (
          <>
            <X className="w-4 h-4" />
            <span>Close Chat</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            <span>AI Chatbot</span>
          </>
        )}
      </motion.button>
    </div>
  );
};
