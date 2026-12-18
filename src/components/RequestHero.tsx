import { HeroArtwork } from "./HeroArtwork";

export function RequestHero({ onPreview }: { onPreview?: () => void }) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="grid grid-cols-1 items-center gap-2 pt-3 pb-1 md:grid-cols-[minmax(0,1.01fr)_minmax(0,1fr)] md:gap-4 lg:pt-0 lg:pb-0"
    >
      <div className="animate-hero-enter min-w-0">
        <h1
          id="hero-heading"
          className="text-[clamp(42px,5.55vw,80px)] leading-[0.98] font-extrabold tracking-[-0.052em] text-[var(--heading)]"
        >
          <span className="block">Messy request.</span>
          <span className="relative mt-0.5 inline-block pb-2.5 sm:pb-3">
            <span className="font-editorial text-[clamp(46px,6.1vw,88px)] leading-[0.98] font-normal tracking-[-0.025em] text-[var(--primary)] italic">
              Clear brief.
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 360 22"
              fill="none"
              preserveAspectRatio="none"
              className="pointer-events-none absolute right-[2%] -bottom-0.5 left-0 h-[12px] w-[84%] sm:h-[15px]"
            >
              <path
                d="M4 16Q153 -4 355 13"
                stroke="#00796F"
                strokeWidth="5"
                strokeLinecap="round"
                className="animate-underline-draw"
              />
              <path
                d="M12 17Q147 -1 330 10"
                stroke="#00796F"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeOpacity="0.45"
                className="animate-underline-draw"
              />
            </svg>
          </span>
        </h1>

        <p className="mt-3 max-w-[440px] text-[17px] leading-[1.42] font-medium tracking-[-0.01em] text-[var(--text-secondary)] sm:mt-4 sm:text-[20px]">
          Spot what’s clear, what’s missing,
          <br className="hidden sm:inline" /> and what to ask your client next.
        </p>
      </div>

      <div className="min-w-0">
        <HeroArtwork onPreview={onPreview} />
      </div>
    </section>
  );
}
