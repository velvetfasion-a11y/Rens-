const BLOCKS = [
  {
    title: "Write it down.",
    text: "Answer honestly. Then live what you find.",
    alt: "A woman reading the Guided Healing Journal on a sofa.",
    width: 1600,
    height: 1067,
    src: "/images/journal-woman-sofa.webp",
    srcSet: "/images/journal-woman-sofa-800.webp 800w, /images/journal-woman-sofa.webp 1600w",
  },
  {
    title: "The life you desire.",
    text: "A guided journal, to break patterns, and live a better life.",
    alt: "The Guided Healing Journal on linen, with a cup of tea and eucalyptus.",
    width: 1408,
    height: 1408,
    src: "/images/journal-flatlay-tea.webp",
    srcSet: "/images/journal-flatlay-tea-800.webp 800w, /images/journal-flatlay-tea.webp 1408w",
  },
] as const;

export function LifestylePhotos() {
  return (
    <section aria-label="The journal, in use" className="bg-white">
      {BLOCKS.map((block, index) => (
        <article
          key={block.src}
          className="lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-center lg:gap-20 lg:px-10 lg:py-16"
        >
          <img
            src={block.src}
            srcSet={block.srcSet}
            sizes="(min-width: 1024px) 50vw, 100vw"
            alt={block.alt}
            width={block.width}
            height={block.height}
            loading="lazy"
            decoding="async"
            className={`block aspect-[4/5] h-auto w-full object-cover ${index % 2 ? "lg:order-2" : ""}`}
          />
          <div className="section-y px-8 text-center lg:py-0 lg:text-left">
            <p className="eyebrow">{index === 0 ? "The ritual" : "The promise"}</p>
            <h2 className="rise mt-5 text-[2.6rem] leading-[1.05] font-light text-ink lg:text-6xl">
              {block.title}
            </h2>
            <p className="rise mx-auto mt-5 max-w-xs font-serif text-xl leading-snug text-mute lg:mx-0 lg:max-w-sm">
              {block.text}
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
