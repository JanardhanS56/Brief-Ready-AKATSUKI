import Image from "next/image";

export function HeroArtwork() {
  return (
    <div
      aria-hidden="true"
      className="hero-artwork relative mx-auto flex h-[178px] w-full max-w-[330px] items-end justify-end select-none sm:h-[224px] sm:max-w-[430px] lg:mx-0 lg:ml-auto lg:h-[268px] lg:max-w-[500px]"
    >
      {/* Crumpled white paper ball (messy request) */}
      <div className="animate-paper-ball absolute bottom-[8px] left-[2%] z-10 w-[86px] sm:bottom-[14px] sm:left-[4%] sm:w-[114px] lg:bottom-[18px] lg:left-[2%] lg:w-[132px]">
        <Image
          src="/images/briefready/crumpled-paper.webp"
          alt=""
          width={380}
          height={353}
          priority
          className="h-auto w-full object-contain"
        />
      </div>

      {/* Playful curved dashed teal arrow */}
      <svg
        viewBox="0 0 118 82"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute bottom-[76px] left-[22%] z-20 h-[48px] w-[68px] -rotate-[8deg] sm:bottom-[94px] sm:left-[24%] sm:h-[60px] sm:w-[86px] lg:bottom-[108px] lg:left-[24%] lg:h-[68px] lg:w-[98px]"
      >
        <path
          d="M6 67C13 55 24 44 35 37C47 29 57 31 55 41C53 50 40 52 38 42C36 30 53 21 71 21C85 21 97 23 108 26"
          stroke="#00796F"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="4.5 5"
        />
        <path
          d="M99.5 17L109.5 26.2L97 33"
          stroke="#00796F"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Deep teal textured paper folder with emerging sheet, paperclip, and sticky note */}
      <div className="hero-folder-tilt relative z-10 w-[200px] sm:w-[258px] lg:w-[298px]">
        <Image
          src="/images/briefready/teal-folder.webp"
          alt=""
          width={760}
          height={821}
          priority
          className="h-auto w-full object-contain"
        />
      </div>
    </div>
  );
}
