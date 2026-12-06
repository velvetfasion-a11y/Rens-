/**
 * Above-the-fold promise: the "after" — a woman living the life she wanted, journal in hand —
 * full bleed, with one large serif statement and a short manifesto of the end states.
 * Followed by "Imagine" cards: one photo-led feeling per end state.
 */

const FEELINGS = [
  {
    n: "I",
    title: "A happier life",
    line: "Mornings feel lighter. The old story goes quiet.",
    src: "/images/journal-flatlay-tea-800.webp",
    alt: "The journal on linen with a cup of tea and eucalyptus, a calm morning.",
    pos: "50% 50%",
  },
  {
    n: "II",
    title: "A healed relationship",
    line: "You stop repeating the same fight, and start being heard.",
    src: "/images/journal-woman-sofa-800.webp",
    alt: "A woman reading the journal on a soft sofa, at ease.",
    pos: "38% 50%",
  },
  {
    n: "III",
    title: "The success you want",
    line: "Nothing in you holds you back anymore.",
    src: "/images/feel-success-800.webp",
    alt: "The journal standing against burgundy velvet beside a candle.",
    pos: "50% 45%",
  },
  {
    n: "IV",
    title: "Knowing yourself deeper",
    line: "You finally understand why you feel what you feel.",
    src: "/images/feel-know-800.webp",
    alt: "The journal open on its feelings wheel, by candlelight.",
    pos: "50% 50%",
  },
] as const;

export function EndStateHero() {
  return (
    <>
      <section id="top" className="end-hero relative mt-16 overflow-hidden text-ivory">
        <picture>
          <source
            media="(min-width: 768px)"
            srcSet="/images/after-lobby-900.webp 900w, /images/after-lobby-1500.webp 1500w"
            sizes="100vw"
            type="image/webp"
          />
          <source
            srcSet="/images/after-portrait-600.webp 600w, /images/after-portrait-900.webp 900w"
            sizes="100vw"
            type="image/webp"
          />
          <img
            src="/images/hero-wide.jpg"
            alt="A woman in a hotel lounge, calm and certain, holding the Guided Healing Journal."
            width={1500}
            height={1120}
            fetchPriority="high"
            className="end-hero-img"
          />
        </picture>
        <div className="end-hero-veil pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative z-10 mx-auto flex min-h-[inherit] max-w-6xl flex-col justify-end px-7 pb-12 md:justify-center md:px-10 md:pb-0">
          <div className="end-hero-copy max-w-xl">
            <p className="eyebrow hidden text-gold! md:block">The Guided Healing Journal</p>
            <h1 className="text-[3.2rem] leading-[0.98] md:mt-5 font-light text-ivory md:text-[5.6rem]">
              The life you <span className="italic">truly</span> desire.
            </h1>
            <p className="mt-5 max-w-md font-serif text-[1.25rem] md:mt-6 leading-[1.45] text-ivory/85 italic md:text-[1.55rem]">
              Be happier. Heal what hurts between you. Reach the success you want. Know yourself,
              deeper.
            </p>
            <div className="mt-8 flex flex-col md:mt-9 items-start gap-4 sm:flex-row sm:items-center sm:gap-7">
              <a href="#product" className="btn-ivory press">
                Get the journal <span aria-hidden="true">·</span> 249 kr
              </a>
              <p className="text-[11px] tracking-[0.2em] text-ivory/70 uppercase">
                14-day returns · Ships in 1–7 days
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="imagine-title" className="bg-cream pt-20 pb-20 lg:pt-28 lg:pb-28">
        <div className="mx-auto max-w-6xl px-7 lg:px-10">
          <div className="text-center lg:flex lg:items-end lg:justify-between lg:text-left">
            <div>
              <p className="eyebrow">A year from now</p>
              <h2
                id="imagine-title"
                className="rise mt-5 text-[2.6rem] leading-[1.04] font-light text-ink lg:text-6xl"
              >
                Imagine who <span className="text-wine italic">you become.</span>
              </h2>
            </div>
            <p className="mx-auto mt-5 max-w-sm font-serif text-xl leading-snug text-mute italic lg:mx-0 lg:mt-0 lg:text-right">
              One situation, written down and answered honestly, changes what comes after.
            </p>
          </div>
        </div>

        <ol className="feel-row mt-12 lg:mx-auto lg:mt-16 lg:max-w-6xl lg:px-10">
          {FEELINGS.map((f) => (
            <li key={f.title} className="feel-card group">
              <img
                src={f.src}
                alt={f.alt}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                style={{ objectPosition: f.pos }}
              />
              <div className="feel-veil absolute inset-0" aria-hidden="true" />
              <div className="relative z-10 flex h-full flex-col justify-between p-6 text-ivory">
                <span className="font-mark text-sm tracking-[0.3em] text-gold">{f.n}</span>
                <div>
                  <h3 className="text-[2rem] leading-[1.02] font-light text-ivory italic">
                    {f.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-snug text-ivory/85">{f.line}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-14 px-7 text-center">
          <p className="font-serif text-[1.75rem] leading-tight text-ink lg:text-[2.2rem]">
            And then, <span className="text-wine italic">the life you truly desire.</span>
          </p>
          <a href="#product" className="link-quiet mt-8 inline-block text-ink">
            Begin with the journal <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>
    </>
  );
}
