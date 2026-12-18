"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";

function SteelClip() {
  return (
    <svg viewBox="0 0 48 100" className="steel" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wire" x1="0" y1="0" x2="0.55" y2="1">
          <stop stopColor="#272926" />
          <stop offset=".25" stopColor="#c1b9aa" />
          <stop offset=".34" stopColor="#fafafa" />
          <stop offset=".56" stopColor="#676055" />
          <stop offset=".76" stopColor="#b2aba0" />
          <stop offset="1" stopColor="#34312c" />
        </linearGradient>
        <path id="pin" d="M40 34V21a17 17 0 0 0-34 0v58a13.8 13.8 0 1 0 27.6 0V32" />
      </defs>
      <g strokeLinecap="round">
        <use href="#pin" stroke="#49433c" strokeWidth="4.4" />
        <use href="#pin" stroke="url(#wire)" strokeWidth="3.5" />
        <use
          href="#pin"
          stroke="#fff"
          opacity=".82"
          strokeWidth="1.25"
          transform="translate(-.7 -.65)"
        />
      </g>
    </svg>
  );
}

// Each layer shares one CSS 3D perspective so rotations stay registered.
export function HeroArtwork({ onPreview }: { onPreview?: () => void }) {
  const [open, setOpen] = useState(false);
  const scene = useRef<HTMLDivElement>(null);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    const b = event.currentTarget.getBoundingClientRect();
    scene.current?.style.setProperty(
      "--yaw",
      `${((event.clientX - b.left) / b.width) * 32 - 16}deg`,
    );
    scene.current?.style.setProperty(
      "--pitch",
      `${13 - ((event.clientY - b.top) / b.height) * 26}deg`,
    );
  }

  function reset() {
    scene.current?.style.removeProperty("--yaw");
    scene.current?.style.removeProperty("--pitch");
  }

  return (
    <div
      className="desk-scene"
      ref={scene}
      onPointerMove={tilt}
      onPointerLeave={reset}
      data-open={open}
    >
      <div className="desk-ball" aria-hidden="true">
        <Image
          src="/images/briefready/crumpled-paper.webp"
          alt=""
          width={380}
          height={353}
          unoptimized
          priority
        />
      </div>

      <svg aria-hidden="true" viewBox="0 0 140 92" fill="none" className="desk-flight">
        <g stroke="#00796f" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M4 82C50 75 75 13 47 11C20 9 13 51 49 58C77 64 97 37 133 35"
            strokeDasharray="5.4 6.7"
          />
          <path d="m121 26 14 8-10 14" />
        </g>
      </svg>

      <div className="desk-camera">
        <div className="portfolio" aria-hidden="true">
          <span className="portfolio-back" />
          <span className="leaf extra-page" />
          <span className="leaf primary-page">
            <SteelClip />
            <svg className="pen-lines" viewBox="0 0 246 58" fill="none">
              <path
                d="M7 14Q69 15 172 13M19 31L185 30M32 47L227 46"
                stroke="#403a30"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="m194 18 11 10Q221 7 231 5"
                stroke="#00685e"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="peek-heading font-editorial">Project brief</span>
            <span className="peek-lines" />
          </span>
          <span className="portfolio-spine" />
          <span className="portfolio-front">
            <span className="folder-stock" />
            <span className="post-it">
              <svg viewBox="0 0 100 100" fill="none">
                <path
                  d="M31 32C33 16 60 10 68 24C79 46 45 47 49 65"
                  stroke="#3c261c"
                  strokeWidth="5.1"
                  strokeLinecap="round"
                />
                <ellipse cx="49" cy="80" rx="3.6" ry="4.4" fill="#3c261c" />
              </svg>
            </span>
          </span>
        </div>
      </div>

      <button
        className="folder-hit"
        type="button"
        aria-label={open ? "Close 3D folder" : "Open 3D folder"}
        aria-pressed={open}
        title={open ? "Close folder" : "Open folder"}
        onClick={() => setOpen((prev) => !prev)}
      />

      {open && onPreview && (
        <button type="button" className="example-link" onClick={onPreview}>
          View example brief <span aria-hidden="true">↗</span>
        </button>
      )}
    </div>
  );
}
