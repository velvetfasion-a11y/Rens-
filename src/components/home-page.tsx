import { useEffect, useRef, useState, type FormEvent } from "react";
import { HoldingYouBack } from "@/components/holding-you-back";
import { ImagineALife } from "@/components/imagine-a-life";
import { LifestylePhotos } from "@/components/lifestyle-photos";
import { MobileBuyBar } from "@/components/mobile-buy-bar";
import { ProductView } from "@/components/product-view";
import { SiteChrome } from "@/components/site-chrome";
import { VideoBubble } from "@/components/video-bubble";
import { getJournalSaleCapState } from "@/lib/inventory";
import {
  SUBSCRIBE_SECTION_ID,
  ZOHO_CIRCLE_OPTIN_ACTION,
  ZOHO_CIRCLE_OPTIN_HIDDEN,
} from "@/lib/subscribe";

export function HomePage() {
  const [addLabel, setAddLabel] = useState("Add to bag");

  useEffect(() => {
    void getJournalSaleCapState().then((state) => {
      if (state.atCap) setAddLabel("Preorder");
    });
  }, []);

  return (
    <SiteChrome>
      <main>
        <section id="top" className="relative mt-[calc(4rem+env(safe-area-inset-top,0px))] bg-[#5a2c33]">
          <h1 className="sr-only max-w-px overflow-hidden whitespace-normal">
            A better life is in your hands. Fights with your partner? Stuck in your business? Unhappy? Take back control. A journal full of relief.
          </h1>
          <HeroStill />
          <a
            href="#product"
            className="mx-auto flex min-h-11 w-fit items-center px-6 pt-5 pb-7 text-[11px] tracking-[0.3em] text-ivory uppercase underline decoration-ivory decoration-1 underline-offset-8 lg:text-[12px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            Get the journal
          </a>
        </section>

        <ProductView bagLabel={addLabel} />

        <HoldingYouBack />

        <ImagineALife />

        <LifestylePhotos />

        <section
          id="about"
          className="section-y relative overflow-hidden bg-cream px-8 text-center"
        >
          <p className="eyebrow">About us</p>
          <h2 className="rise mx-auto mt-7 max-w-3xl text-[clamp(2.4rem,9vw,4.75rem)] leading-[1.04] font-light text-ink">
            Rensé believes limitations can <span className="text-wine italic">be overcome.</span>
          </h2>
          <span className="mx-auto mt-10 block h-px w-10 bg-gold" aria-hidden="true" />
          <div className="rise mx-auto mt-10 max-w-md space-y-6 font-serif text-[1.3rem] leading-[1.6] text-[#5c564e] lg:max-w-xl lg:text-[1.45rem]">
            <p>There is usually one situation behind the life you do not want.</p>
            <p>Write it down. Answer honestly. Then live what you find.</p>
          </div>
          <a href="#product" className="link-quiet mt-12 inline-block text-ink">
            Get the journal <span aria-hidden="true">→</span>
          </a>
        </section>

        <Circle />
      </main>
      <MobileBuyBar label={addLabel} />
      <VideoBubble />
    </SiteChrome>
  );
}

function Circle() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const zohoEmailRef = useRef<HTMLInputElement>(null);
  const zohoFormRef = useRef<HTMLFormElement>(null);

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = email.trim();
    if (!next.includes("@")) return;
    if (zohoEmailRef.current) zohoEmailRef.current.value = next;
    zohoFormRef.current?.requestSubmit();
    setDone(true);
  }

  return (
    <section id={SUBSCRIBE_SECTION_ID} className="section-y bg-blush px-8 text-center">
      <h2 className="text-[2.5rem] font-light text-ink lg:text-5xl">Join the circle</h2>
      <p className="mt-4 font-serif text-lg text-mute italic">Private releases, by email.</p>
      {done ? (
        <p className="mt-8 text-sm text-mute">You&apos;re on the list.</p>
      ) : (
        <form
          className="mx-auto mt-10 flex w-full max-w-xs items-center border-b border-ink/25"
          onSubmit={join}
        >
          <input
            type="email"
            required
            inputMode="email"
            autoComplete="email"
            enterKeyHint="done"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            aria-label="Email"
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-[#a39b93]"
          />
          <button type="submit" className="press h-11 shrink-0 text-[11px] tracking-[0.22em] text-ink uppercase">
            Join
          </button>
        </form>
      )}
      <iframe
        name="rense-zoho-circle"
        title=""
        className="hidden"
        tabIndex={-1}
      />
      <form
        ref={zohoFormRef}
        action={ZOHO_CIRCLE_OPTIN_ACTION}
        method="POST"
        target="rense-zoho-circle"
        className="hidden"
        aria-hidden="true"
      >
        <input ref={zohoEmailRef} type="hidden" name="CONTACT_EMAIL" defaultValue="" />
        {Object.entries(ZOHO_CIRCLE_OPTIN_HIDDEN).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      </form>
    </section>
  );
}

function HeroStill() {
  return (
    <picture className="block w-full">
      <source
        srcSet="/images/hero-cover-640.avif 640w, /images/hero-cover-1024.avif 1024w, /images/hero-cover-1368.avif 1368w"
        sizes="100vw"
        type="image/avif"
      />
      <source
        srcSet="/images/hero-cover-640.webp 640w, /images/hero-cover-1024.webp 1024w, /images/hero-cover-1368.webp 1368w"
        sizes="100vw"
        type="image/webp"
      />
      <img
        src="/images/hero-cover.jpg"
        alt="A better life is in your hands. Two floral Guided Healing Journals with pink and lilac silk bows, standing on a marble plinth. Fights with your partner? Stuck in your business? Unhappy? Take back control. A journal full of relief."
        width={1368}
        height={1074}
        fetchPriority="high"
        loading="eager"
        decoding="sync"
        className="block h-auto w-full aspect-[1368/1074]"
      />
    </picture>
  );
}
