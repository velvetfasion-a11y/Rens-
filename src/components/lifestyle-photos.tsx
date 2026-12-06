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
      {BLOCKS.map((block) => (
        <article key={block.src} className="bg-white">
          <img
            src={block.src}
            srcSet={block.srcSet}
            sizes="100vw"
            alt={block.alt}
            width={block.width}
            height={block.height}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
          <div className="px-6 py-10 text-center sm:py-14">
            <h2 className="font-serif text-[1.85rem] leading-snug text-ink sm:text-4xl">
              {block.title}
            </h2>
            <p className="mx-auto mt-3 max-w-md font-serif text-lg leading-snug text-mute">
              {block.text}
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
