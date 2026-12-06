const PAINS = [
  {
    n: "I",
    title: "Unfulfilling relationships",
    line: "Understand why you keep experiencing the same disappointments, attracting unhealthy relationships or settling for less than you deserve.",
    src: "/images/hold-relationships-400.webp",
    srcSet: "/images/hold-relationships-400.webp 400w, /images/hold-relationships.webp 576w",
    alt: "A pensive woman by a window, holding lilac flowers.",
  },
  {
    n: "II",
    title: "Feeling unhappy and unfulfilled",
    line: "Discover what is preventing you from experiencing genuine happiness, even when everything seems fine on the outside.",
    src: "/images/hold-unhappy-400.webp",
    srcSet: "/images/hold-unhappy-400.webp 400w, /images/hold-unhappy.webp 576w",
    alt: "A woman resting quietly on a white bed, lost in thought.",
  },
  {
    n: "III",
    title: "Struggling to achieve success",
    line: "Identify the beliefs surrounding money, success and your own capabilities that may be keeping you from reaching your potential.",
    src: "/images/hold-success-400.webp",
    srcSet: "/images/hold-success-400.webp 400w, /images/hold-success.webp 576w",
    alt: "A woman in cream walking alone down a Paris street at dusk.",
  },
  {
    n: "IV",
    title: "Never feeling good enough",
    line: "Explore the roots of self-doubt, insecurity, people-pleasing and the constant need for external validation.",
    src: "/images/hold-enough-400.webp",
    srcSet: "/images/hold-enough-400.webp 400w, /images/hold-enough.webp 576w",
    alt: "A woman looking uncertainly at her reflection in a gilded mirror.",
  },
  {
    n: "V",
    title: "Feeling stuck in a life you didn't choose",
    line: "Recognise the patterns keeping you in the same circumstances and begin creating a life that reflects what you truly want.",
    src: "/images/hold-stuck-400.webp",
    srcSet: "/images/hold-stuck-400.webp 400w, /images/hold-stuck.webp 576w",
    alt: "A woman in white standing still on a lakeside terrace, looking out.",
  },
] as const;

const SHIFTS = [
  { from: "Repeating relationship patterns", to: "Healthy, secure love" },
  { from: "Unhappiness", to: "Inner peace" },
  { from: "Financial limiting beliefs", to: "An abundance mindset" },
  { from: "Self-doubt", to: "Self-worth" },
  { from: "Feeling stuck", to: "A life you choose" },
] as const;

export function HoldingYouBack() {
  return (
    <section
      id="holding-you-back"
      aria-labelledby="holding-title"
      className="section-y bg-cream px-7 lg:px-10"
    >
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <p className="eyebrow">Does this sound familiar?</p>
          <p className="mx-auto mt-6 max-w-xl font-serif text-[1.3rem] leading-[1.5] text-mute italic lg:text-[1.5rem]">
            Break limiting beliefs, overcome destructive patterns and discover a new way to
            experience love, happiness and success.
          </p>
          <span className="mx-auto mt-9 block h-px w-10 bg-gold" aria-hidden="true" />
          <h2
            id="holding-title"
            className="mt-9 text-[clamp(2.4rem,9vw,4.25rem)] leading-[1.04] font-light text-ink"
          >
            What is <span className="text-wine italic">holding you back?</span>
          </h2>
        </div>

        <ol className="mt-12 lg:mt-16">
          {PAINS.map((p) => (
            <li
              key={p.title}
              className="grid grid-cols-[6rem_1fr] items-start gap-5 border-t border-ink/10 py-6 last:border-b sm:grid-cols-[8rem_1fr] sm:gap-8 sm:py-8 lg:grid-cols-[10rem_1fr] lg:gap-10"
            >
              <img
                src={p.src}
                srcSet={p.srcSet}
                sizes="(min-width: 1024px) 10rem, (min-width: 640px) 8rem, 6rem"
                alt={p.alt}
                width={576}
                height={768}
                loading="lazy"
                decoding="async"
                fetchPriority="low"
                className="aspect-[3/4] h-auto w-full rounded-[18px] object-cover shadow-[0_8px_16px_-12px_rgba(90,44,51,0.3)] sm:rounded-[22px]"
              />
              <div>
                <span className="font-mark text-[13px] tracking-[0.3em] text-gold-deep">{p.n}</span>
                <h3 className="mt-1.5 text-[1.55rem] leading-[1.08] font-normal text-ink sm:text-[2rem]">
                  {p.title}
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#5c564e] sm:text-[16px]">
                  {p.line}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-16 rounded-[22px] bg-wine px-6 py-10 text-ivory sm:px-10 sm:py-12 lg:mt-24 lg:px-14 lg:py-16">
          <p className="eyebrow text-center text-gold!">From → To</p>
          <h3 className="mt-4 text-center text-[2.1rem] leading-[1.05] font-light text-ivory sm:text-[2.6rem]">
            The <span className="italic">transformation</span>
          </h3>

          <div className="mt-9">
            <div className="grid grid-cols-[1fr_1.5rem_1fr] gap-x-3 pb-3 sm:grid-cols-[1fr_2.25rem_1fr] sm:gap-x-6">
              <p className="text-[10px] tracking-[0.28em] text-ivory/50 uppercase">From</p>
              <span aria-hidden="true" />
              <p className="text-[10px] tracking-[0.28em] text-gold uppercase">To</p>
            </div>
            {SHIFTS.map((s) => (
              <div
                key={s.from}
                className="grid grid-cols-[1fr_1.5rem_1fr] items-center gap-x-3 border-t border-ivory/15 py-4 sm:grid-cols-[1fr_2.25rem_1fr] sm:gap-x-6 sm:py-5"
              >
                <p className="font-serif text-[1.05rem] leading-snug text-ivory/60 sm:text-[1.3rem]">
                  {s.from}
                </p>
                <svg
                  className="h-4 w-full text-gold"
                  viewBox="0 0 36 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  preserveAspectRatio="xMidYMid meet"
                  aria-hidden="true"
                >
                  <path d="M1 8h32M27 3l6 5-6 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="font-serif text-[1.2rem] leading-snug text-ivory italic sm:text-[1.55rem]">
                  {s.to}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
