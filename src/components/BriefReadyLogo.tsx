export function BriefReadyLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 select-none sm:gap-2.5">
      <svg
        width="34"
        height="30"
        viewBox="0 0 36 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-[22px] w-[25px] shrink-0 sm:h-[30px] sm:w-[34px]"
      >
        {/* Back folded page */}
        <path d="M11.5 5.5 23.5 1.5l1.2 21.2-12 4.3-1.2-21.5Z" fill="#26A69A" fillOpacity="0.92" />
        {/* Subtle crease shadow between overlapping sheets */}
        <path d="M12.2 6.4 20.5 3.6v20.6l-8.3 2.8V6.4Z" fill="#00665E" fillOpacity="0.24" />
        {/* Front folded page */}
        <path d="M3 10.2 15.8 5.2v21L3 30.8V10.2Z" fill="#00796F" />
        {/* Light top folded corner accent */}
        <path d="M15.8 5.2 20.2 3.6v20.8l-4.4 1.8V5.2Z" fill="#004F49" fillOpacity="0.88" />
        {/* Crisp outer bright edge */}
        <path d="M20.2 6.2 31.8 2v19.8L20.2 26V6.2Z" fill="#00796F" />
        <path d="M20.2 6.2 22.8 5.2v20.3l-2.6.9V6.2Z" fill="#64C4BA" fillOpacity="0.45" />
      </svg>
      <span className="text-[18px] leading-none font-extrabold tracking-[-0.045em] text-[var(--heading)] sm:text-[26px] lg:text-[28px]">
        BriefReady
      </span>
    </span>
  );
}
