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

export function ImagineSection() {
  return (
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
  );
}
