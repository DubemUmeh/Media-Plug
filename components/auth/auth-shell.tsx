import type { ReactNode } from "react";
import { FaFacebookF, FaInstagram, FaLine, FaSnapchat, FaWeixin, FaXTwitter } from "react-icons/fa6";

export function AuthShell({
  title,
  subtitle,
  children,
  footerPrompt,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footerPrompt?: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col lg:flex-row bg-[#f7f7f8] text-[#141414]">
      {/* Left: Glassmorphic Auth Form */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center bg-gradient-to-r from-red-500/[0.03] to-orange-500/[0.06] py-8 px-4 sm:px-6 lg:px-8">
        <div
          className="max-w-md w-full space-y-6 p-6 sm:p-8 rounded-lg bg-white/75 border border-white/40 shadow-[0_12px_40px_-18px_rgba(0,0,0,0.14)]"
          style={{ backdropFilter: "blur(12px) saturate(180%)" }}
        >
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#141414]">{title}</h1>
            <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed">{subtitle}</p>
          </div>

          {children}

          {footerPrompt ? (
            <div className="mt-6 border-t border-neutral-200/80 pt-5 text-center text-sm text-neutral-600">
              {footerPrompt}
            </div>
          ) : null}
        </div>
      </div>

      {/* Right: Brand Showcase Panel */}
      <div className="w-full lg:w-1/2 bg-[#FF6B00] hidden lg:flex flex-col items-center justify-center text-white p-8 relative overflow-hidden min-h-[600px]">
        <div
          aria-hidden="true"
          className="absolute bottom-8 -left-44 w-96 h-96 bg-white rounded-full -translate-y-1/2 translate-x-1/2 opacity-10 pointer-events-none"
        />

        <div className="relative w-full max-w-md h-96">
          {/* Top-left floating Facebook node */}
          <div className="absolute left-0 top-8">
            <div className="relative rotate-[30deg]">
              <div className="bg-white/10 p-2 rounded-full">
                <div className="bg-white rounded-full p-2.5 shadow-lg">
                  <FaFacebookF className="w-5 h-5 text-[#1877F2]" />
                </div>
              </div>
              <div className="absolute top-1/2 left-full w-28 h-[2px] bg-white/20" />
            </div>
          </div>

          {/* Mid-left floating Instagram node */}
          <div className="absolute -left-12 top-2/5">
            <div className="relative">
              <div className="bg-white/10 p-2 rounded-full">
                <div className="bg-white rounded-full p-2.5 shadow-lg">
                  <FaInstagram className="w-5 h-5 text-[#E4405F]" />
                </div>
              </div>
              <div className="absolute top-1/2 left-full w-44 h-[2px] bg-white/20" />
            </div>
          </div>

          {/* Bottom-left floating X node */}
          <div className="absolute left-0 bottom-8">
            <div className="relative rotate-[-30deg]">
              <div className="bg-white/10 p-2 rounded-full">
                <div className="bg-white rounded-full p-2.5 shadow-lg">
                  <FaXTwitter className="w-5 h-5 text-black" />
                </div>
              </div>
              <div className="absolute top-1/2 left-full w-28 h-[2px] bg-white/20" />
            </div>
          </div>

          {/* Browser / App Preview Card */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 bg-white rounded-lg shadow-xl w-72 overflow-hidden">
            <div className="flex items-center gap-1.5 p-3 border-b border-neutral-100">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-3 p-2 bg-neutral-50 rounded-lg">
                <FaFacebookF className="w-5 h-5 text-[#1877F2] shrink-0" />
                <div className="flex-1">
                  <div className="h-2 bg-neutral-200 rounded w-3/4" />
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 bg-neutral-50 rounded-lg">
                <FaWeixin className="w-5 h-5 text-[#7BB32E] shrink-0" />
                <div className="flex-1">
                  <div className="h-2 bg-neutral-200 rounded w-2/3" />
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 bg-neutral-50 rounded-lg">
                <FaSnapchat className="w-5 h-5 text-[#FAE100] shrink-0" />
                <div className="flex-1">
                  <div className="h-2 bg-neutral-200 rounded w-4/5" />
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 bg-neutral-50 rounded-lg">
                <FaLine className="w-5 h-5 text-[#00B900] shrink-0" />
                <div className="flex-1">
                  <div className="h-2 bg-neutral-200 rounded w-3/4" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center max-w-lg mt-12 relative z-10 px-4">
          <h2 className="text-3xl font-bold mb-3 text-white">Connect with every application.</h2>
          <p className="text-lg text-white/90">
            Discover, Authenticate, and Elevate Your Online Presence with Media Plug. Your Gateway to Genuine Social
            Media Accounts.
          </p>
        </div>

        <div className="absolute bottom-4 flex gap-2">
          <div className="w-2 h-2 rounded-full bg-white/30" />
          <div className="w-2 h-2 rounded-full bg-white" />
          <div className="w-2 h-2 rounded-full bg-white/30" />
        </div>
      </div>
    </main>
  );
}
