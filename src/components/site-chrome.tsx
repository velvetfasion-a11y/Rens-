import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { type ReactNode } from "react";
import { useAtelier } from "@/lib/atelier";

export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh w-full overflow-x-clip bg-white text-ink">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  const qty = useAtelier((s) => s.qty);
  const openBag = useAtelier((s) => s.setBagOpen);

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-[calc(4rem+env(safe-area-inset-top,0px))] items-center justify-between border-b border-ink/[0.06] bg-white/90 pt-[env(safe-area-inset-top,0px)] pr-[max(0.75rem,env(safe-area-inset-right,0px))] pl-[max(1.5rem,env(safe-area-inset-left,0px))] text-ink backdrop-blur-md lg:pr-[max(2.5rem,env(safe-area-inset-right,0px))] lg:pl-[max(2.5rem,env(safe-area-inset-left,0px))]">
      <Link to="/" hash="top" className="font-mark text-[13px] tracking-[0.5em]">
        RENSÉ
      </Link>
      <button
        type="button"
        className="press relative grid size-11 place-items-center"
        aria-label="Open bag"
        onClick={() => openBag(true)}
      >
        <ShoppingBag className="size-5 text-ink" strokeWidth={1} aria-hidden="true" />
        {qty > 0 && (
          <span className="absolute top-1.5 right-1 text-[10px] text-wine tabular-nums">{qty}</span>
        )}
      </button>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="bg-cream">
      <div className="mx-auto grid max-w-6xl gap-12 px-8 py-20 sm:grid-cols-3 sm:gap-10 lg:py-24">
        <div>
          <p className="font-mark text-xl tracking-[0.4em] text-ink">RENSÉ</p>
          <p className="mt-3 font-serif text-lg text-mute italic">A private transformation</p>
        </div>
        <div>
          <p className="eyebrow">Rensé Advisory</p>
          <p className="mt-4 text-[15px] leading-relaxed text-ink">
            Brommavägen 7
            <br />
            Sweden
          </p>
          <a
            href="mailto:hello@rense.se"
            className="mt-2 inline-block text-[15px] text-ink underline decoration-ink/25 underline-offset-4"
          >
            hello@rense.se
          </a>
        </div>
        <div>
          <p className="eyebrow">Delivery</p>
          <p className="mt-4 text-[15px] leading-relaxed text-ink">Sweden, 1–4 business days</p>
          <p className="text-[15px] leading-relaxed text-ink">Europe, 2–7 business days</p>
          <Link
            to="/returns"
            className="mt-4 block text-[15px] text-ink underline decoration-ink/25 underline-offset-4"
          >
            Refund policy
          </Link>
          <Link
            to="/privacy"
            className="mt-1.5 block text-[15px] text-ink underline decoration-ink/25 underline-offset-4"
          >
            Privacy notice
          </Link>
        </div>
      </div>
      <div className="border-t border-ink/[0.08] py-8">
        <PayMarks />
      </div>
    </footer>
  );
}

export function PayMarks({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-2.5 ${className}`}>
      <p className="text-[10px] tracking-[0.28em] text-mute uppercase">Secure payment</p>
      <div className="flex items-center justify-center gap-1.5" aria-label="Visa, Mastercard, American Express and Klarna">
        <Visa />
        <Mastercard />
        <Amex />
        <Klarna />
      </div>
    </div>
  );
}

const STEPS = [
  "Pick a situation that happened in your life",
  "Answer the questions concerning that situation",
  <>
    Start using the new way <span className="underline underline-offset-2">you</span> discover answering the questions
  </>,
];

export function Steps() {
  return (
    <section className="section-y mx-auto w-full max-w-5xl px-8" aria-label="How it works">
      <p className="eyebrow text-center">The method</p>
      <h2 className="rise mt-5 text-center text-[2.6rem] font-light text-ink lg:text-6xl">How it works</h2>
      <ol className="mx-auto mt-14 max-w-sm lg:mt-20 lg:grid lg:max-w-none lg:grid-cols-3 lg:gap-16">
        {STEPS.map((step, index) => (
          <li
            key={index}
            className="rise border-t border-ink/10 py-8 text-center first:border-t-0 first:pt-0 lg:border-t-0 lg:py-0"
          >
            <span className="block font-display text-5xl leading-none font-light text-gold italic">
              {index + 1}
            </span>
            <p className="mx-auto mt-5 max-w-[17rem] font-serif text-[1.35rem] leading-snug text-ink">{step}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Klarna() {
  return (
    <span className="inline-flex h-[22px] items-center rounded-[4px] bg-[#FFB3C7] px-1.5 text-[11px] font-bold tracking-tight text-black">
      Klarna
    </span>
  );
}

function Visa() {
  return (
    <span className="inline-flex h-[22px] w-9 items-center justify-center rounded-[4px] bg-[#1a1f71] text-[11px] font-bold tracking-tight text-white italic">
      VISA
    </span>
  );
}

function Mastercard() {
  return (
    <span className="inline-flex h-[22px] w-9 items-center justify-center rounded-[4px] bg-white ring-1 ring-ink/15">
      <svg viewBox="0 0 36 22" className="h-4 w-7" aria-hidden="true">
        <circle cx="14" cy="11" r="7" fill="#eb001b" />
        <circle cx="22" cy="11" r="7" fill="#f79e1b" />
        <path d="M18 5.8a7 7 0 0 1 0 10.4 7 7 0 0 1 0-10.4z" fill="#ff5f00" />
      </svg>
    </span>
  );
}

function Amex() {
  return (
    <span className="inline-flex h-[22px] items-center rounded-[4px] bg-[#2e77bc] px-1.5 text-[9px] font-bold tracking-tight text-white">
      AMEX
    </span>
  );
}

export function SaveButton() {
  const saved = useAtelier((s) => s.saved);
  const toggle = useAtelier((s) => s.toggleSaved);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label="Save this journal"
      onClick={toggle}
      className="press grid size-12 place-items-center rounded-full border border-gold/50 text-ink"
    >
      <Heart
        className={saved ? "size-5 fill-gold text-gold" : "size-5 fill-transparent text-ink/70"}
        strokeWidth={1.25}
      />
    </button>
  );
}
