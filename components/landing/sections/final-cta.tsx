"use client";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "../ui/button";

export function FinalCtaSection({
  onCta,
  onOpenChat,
}: {
  onCta: () => void;
  onOpenChat: () => void;
}) {
  return (
    <section className="section" id="mp-final-cta">
      <div className="wrap">
        <div className="footer-lead">
          <h2>Your next brand starts <em>live.</em></h2>
          <div className="footer-cta">
            <p>Create a free account, pick a verified handle, and track your delivery in minutes.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" className="button button-lg" onClick={onCta}>
                Browse verified accounts <ArrowRight size={17} />
              </Button>
              <Button variant="outline" size="lg" className="button button-outline button-lg" onClick={onOpenChat}>
                <MessageCircle size={17} /> Chat with an agent
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
