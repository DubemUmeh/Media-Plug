"use client";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "../ui/button";
import { Hills } from "../scene";

export function FinalCtaSection({
  onCta,
  onOpenChat,
}: {
  onCta: () => void;
  onOpenChat: () => void;
}) {
  return (
    <section className="relative isolate overflow-hidden py-[clamp(100px,12vw,170px)] pb-[calc(var(--vesper-bloom)*0.95)] text-center bg-[linear-gradient(180deg,#12112a_0%,#2a2455_22%,#74487a_46%,#e79a7c_70%,#ffdcb8_88%,#ffe9cf_100%)] text-[#f4ede6]">
      <div className="w-[min(100%-36px,1160px)] sm:w-[min(100%-48px,1160px)] mx-auto">
        <h2 className="font-light text-[clamp(36px,4.8vw,66px)] leading-none tracking-[-0.03em] text-balance">
          Your next brand starts <em>live.</em>
        </h2>
        <p className="mt-[18px] mx-auto mb-[30px] text-[18px] text-[#f4e6ec]">
          Create a free account, pick a verified handle, and track your delivery in minutes.
        </p>
        <div className="mt-[30px] flex items-center justify-center gap-[18px] flex-wrap">
          <Button size="lg" onClick={onCta}>
            Browse verified accounts <ArrowRight size={17} />
          </Button>
          <Button variant="outline" size="lg" onClick={onOpenChat}>
            <MessageCircle size={17} /> Chat with an agent
          </Button>
        </div>
      </div>
      <Hills className="absolute left-0 -bottom-0.5 -z-[1] w-full h-[calc(var(--vesper-bloom)*0.8)] brightness-[0.55] saturate-[0.9]" />
    </section>
  );
}
