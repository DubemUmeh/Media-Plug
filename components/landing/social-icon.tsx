import {
  FaFacebookF,
  FaInstagram,
  FaSnapchat,
  FaTelegram,
  FaThreads,
  FaTiktok,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import type { SocialKey } from "./content";

export function Mark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13 2L4.5 13.5h6.5L10 22l9.5-12h-6.5L13 2z" fill="var(--vesper-primary)" />
    </svg>
  );
}

export function SocialIcon({ id, size = 25 }: { id: SocialKey; size?: number }) {
  switch (id) {
    case "instagram":
      return <FaInstagram size={size} />;
    case "tiktok":
      return <FaTiktok size={size} />;
    case "youtube":
      return <FaYoutube size={size} />;
    case "x":
      return <FaXTwitter size={size} />;
    case "facebook":
      return <FaFacebookF size={size} />;
    case "snapchat":
      return <FaSnapchat size={size} />;
    case "telegram":
      return <FaTelegram size={size} />;
    case "threads":
      return <FaThreads size={size} />;
  }
}

