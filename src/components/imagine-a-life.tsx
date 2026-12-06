const LIVES = [
  {
    title: "Live a happier life",
    line: "Rediscover joy, inner peace and the freedom to be yourself.",
    src: "/images/life-happier-800.webp",
    srcSet: "/images/life-happier-400.webp 400w, /images/life-happier-800.webp 800w",
    alt: "A woman laughing with open arms in a sunlit meadow, wearing a white dress and straw hat.",
  },
  {
    title: "Experience deeper love",
    line: "Heal old patterns and make room for meaningful relationships.",
    src: "/images/life-love-800.webp",
    srcSet: "/images/life-love-400.webp 400w, /images/life-love-800.webp 800w",
    alt: "A couple embracing in a rose garden in front of a French chateau.",
  },
  {
    title: "Create your dream life",
    line: "Break the beliefs standing between you and the life you desire.",
    src: "/images/life-dream-800.webp",
    srcSet: "/images/life-dream-400.webp 400w, /images/life-dream-800.webp 800w",
    alt: "A woman in white at a stone balustrade overlooking a lake and mountains.",
  },
  {
    title: "Elevate your life",
    line: "Own your worth, raise your standards and pursue greater success.",
    src: "/images/life-elevate-v2-800.webp",
    srcSet: "/images/life-elevate-v2-400.webp 400w, /images/life-elevate-v2-800.webp 800w",
    alt: "A woman in a cream suit holding a brown bag, standing on a curved marble staircase.",
  },
] as const;

export function ImagineALife() {
  return (
    <section
      id="imagine-a-life"
      aria-labelledby="imagine-life-title"
      className="section-y bg-white px-5 sm:px-8 lg:px-10"
    >
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <p className="eyebrow">Then</p>
          <h2
            id="imagine-life-title"
            className="mx-auto mt-6 max-w-2xl text-[clamp(2.3rem,8.4vw,4.25rem)] leading-[1.04] font-light text-ink"
          >
            Imagine a life where <span className="text-wine italic">nothing holds you back.</span>
          </h2>
        </div>

        <ul className="mt-12 grid grid-cols-2 gap-x-3.5 gap-y-9 sm:gap-x-7 sm:gap-y-14 lg:mt-16 lg:gap-x-10">
          {LIVES.map((l) => (
            <li key={l.title}>
              <div className="overflow-hidden rounded-[18px] shadow-[0_10px_22px_-16px_rgba(90,44,51,0.32)] sm:rounded-[26px]">
                <img
                  src={l.src}
                  srcSet={l.srcSet}
                  sizes="(min-width: 1024px) 28rem, 45vw"
                  alt={l.alt}
                  width={800}
                  height={1067}
                  loading="lazy"
                  decoding="async"
                  fetchPriority="low"
                  className="aspect-[3/4] h-auto w-full object-cover"
                />
              </div>
              <h3 className="mt-4 text-[1.3rem] leading-[1.1] font-normal text-ink sm:mt-5 sm:text-[1.9rem]">
                {l.title}
              </h3>
              <p className="mt-2 text-[13px] leading-[1.55] text-[#5c564e] sm:text-[15.5px]">
                {l.line}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-16 text-center lg:mt-24">
          <span className="mx-auto block h-px w-10 bg-gold" aria-hidden="true" />
          <p className="mx-auto mt-9 max-w-md font-serif text-[1.6rem] leading-[1.25] text-ink lg:max-w-xl lg:text-[2.1rem]">
            It begins with one situation, <span className="text-wine italic">written down honestly.</span>
          </p>
          <a href="#product" className="link-quiet mt-9 inline-block text-ink">
            Begin with the journal <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
