import { Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAtelier } from "@/lib/atelier";

const STORAGE_KEY = "rense-video-bubble-closed";

export function VideoBubble() {
  const dialogOpen = useAtelier((s) => s.bagOpen || s.payOpen);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const userPausedRef = useRef(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === "1") return;
    } catch {
      // Private browsing can block sessionStorage; still show the bubble.
    }

    const enable = () => setReady(true);
    if (document.readyState === "complete") {
      const id = window.setTimeout(enable, 600);
      return () => window.clearTimeout(id);
    }
    window.addEventListener("load", enable, { once: true });
    const fallback = window.setTimeout(enable, 2500);
    return () => {
      window.removeEventListener("load", enable);
      window.clearTimeout(fallback);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready || dialogOpen || paused) return;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;

    const play = () => {
      if (!video.isConnected || userPausedRef.current) return;
      video.muted = true;
      void video.play().catch(() => {
        // Autoplay was blocked (for example Low Power Mode); retry on the next interaction.
      });
    };
    const restart = () => {
      video.currentTime = 0;
      play();
    };
    const onPause = () => {
      // Only the pause button may stop the video; anything else resumes it.
      if (!document.hidden) window.setTimeout(play, 300);
    };
    const onVisible = () => {
      if (!document.hidden) play();
    };

    play();
    video.addEventListener("ended", restart);
    video.addEventListener("pause", onPause);
    video.addEventListener("stalled", play);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", play);
    window.addEventListener("touchstart", play, { passive: true });
    window.addEventListener("click", play);
    window.addEventListener("scroll", play, { passive: true });
    return () => {
      video.removeEventListener("ended", restart);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("stalled", play);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", play);
      window.removeEventListener("touchstart", play);
      window.removeEventListener("click", play);
      window.removeEventListener("scroll", play);
    };
  }, [ready, paused, dialogOpen]);

  function close() {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
    setReady(false);
  }

  function togglePause() {
    const video = videoRef.current;
    if (!video) return;
    if (paused) {
      userPausedRef.current = false;
      setPaused(false);
    } else {
      userPausedRef.current = true;
      setPaused(true);
      video.pause();
    }
  }

  if (!ready || dialogOpen) return null;

  return (
    <div
      role="region"
      aria-label="Journal video"
      className="fixed right-[max(0.5rem,env(safe-area-inset-right,0px))] bottom-[calc(72px+env(safe-area-inset-bottom,0px)+12px)] z-20 w-[76px] sm:right-[max(1rem,env(safe-area-inset-right,0px))] sm:w-[112px] lg:bottom-6"
    >
      <div className="relative overflow-hidden rounded-2xl bg-[#e8ddd4] shadow-[0_10px_28px_rgba(12,10,9,0.28)] lg:rounded-[1.25rem]">
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/video/bubble-poster.webp"
          width={360}
          height={512}
          className="aspect-[360/512] w-full object-cover"
          aria-label="A short, silent video of the Guided Healing Journal"
        >
          <source src="/video/bubble.webm" type="video/webm" />
          <source src="/video/bubble.mp4" type="video/mp4" />
        </video>
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "Play video" : "Pause video"}
          className="press absolute bottom-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-ink/55 text-ivory sm:size-7"
        >
          {paused ? (
            <Play className="size-3 fill-ivory sm:size-3.5" strokeWidth={0} />
          ) : (
            <Pause className="size-3 fill-ivory sm:size-3.5" strokeWidth={0} />
          )}
        </button>
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Close video"
        className="press absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-white text-ink shadow-[0_2px_8px_rgba(12,10,9,0.2)] sm:size-7"
      >
        <X className="size-3.5 sm:size-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
