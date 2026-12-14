"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Send, X } from "lucide-react";
import { spring } from "./motion-kit";

export function AgentChatWidget({
  open,
  onClose,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (msg: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([
    {
      from: "agent",
      text: "Hi! Need help checking an account audit, funding your wallet, or using a direct payment URL?",
    },
  ]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { from: "user", text: trimmed },
      {
        from: "agent",
        text: "Got it — a Media Plug specialist has your note and will reply right here in under 2 minutes.",
      },
    ]);
    setDraft("");
    onSend(trimmed);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="fixed right-[22px] bottom-[78px] z-[66] w-[min(92vw,350px)] rounded-[20px] bg-[#1b1939] text-[#f4ede6] border border-white/15 shadow-[0_28px_70px_-20px_rgba(0,0,0,0.7)] overflow-hidden"
          aria-label="Live support agent chat"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={spring}
        >
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-white/[0.03]">
            <div>
              <strong className="block text-[14.5px]">Media Plug Support</strong>
              <small className="text-[12px] text-[#b6adc8]">Live agent online · ~2 min reply</small>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close agent chat"
              className="w-[30px] h-[30px] grid place-items-center rounded-lg hover:bg-white/10 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
          <div className="max-h-[240px] overflow-y-auto p-4 flex flex-col gap-2.5">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={
                  m.from === "user"
                    ? "max-w-[86%] px-3 py-2.5 rounded-[14px] text-[13.5px] leading-[1.4] self-end bg-[var(--vesper-primary)] text-[var(--vesper-primary-ink)] font-medium"
                    : "max-w-[86%] px-3 py-2.5 rounded-[14px] text-[13.5px] leading-[1.4] self-start bg-white/10"
                }
              >
                {m.text}
              </div>
            ))}
          </div>
          <form className="flex gap-2 p-3 border-t border-white/10" onSubmit={submit}>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask about an account or order..."
              aria-label="Message support agent"
              className="flex-1 min-w-0 px-3 py-2 rounded-[10px] border border-white/15 bg-[#12112a]/70 text-[#f4ede6] text-[13.5px] outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="w-[38px] h-[38px] rounded-[10px] grid place-items-center bg-[#f7f0e8] text-[#231a2e] cursor-pointer"
            >
              <Send size={15} />
            </button>
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
