/** Comic-inspired identity illustration drawn as inline SVG (no external assets). */
export function HeroIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 540 460"
      role="img"
      aria-label="Comic illustration of a corporate identity card being decoded with a magnifying glass"
      className={`h-auto w-full ${className}`}
    >
      <defs>
        <pattern id="cinova-dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.6" fill="#0d0d0d" opacity="0.16" />
        </pattern>
        <pattern id="cinova-dots-yellow" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="2" fill="#0d0d0d" opacity="0.22" />
        </pattern>
      </defs>

      {/* Backdrop panel with offset comic shadow */}
      <rect x="30" y="34" width="480" height="400" fill="#0d0d0d" />
      <rect x="18" y="22" width="480" height="400" fill="#fff7e0" stroke="#0d0d0d" strokeWidth="6" />
      <rect x="18" y="22" width="480" height="400" fill="url(#cinova-dots)" />
      <rect x="18" y="22" width="480" height="52" fill="#e51a1a" stroke="#0d0d0d" strokeWidth="6" />
      <text
        x="42"
        y="59"
        fontFamily="Bangers, Impact, sans-serif"
        fontSize="30"
        letterSpacing="1.5"
        fill="#fff7e0"
      >
        CINOVA CASE FILE #001
      </text>

      {/* Speech bubble */}
      <g className="cinova-svg-float" style={{ animationDelay: "-1.4s" }}>
      <g transform="rotate(-3 192 114)">
        <rect x="42" y="88" width="300" height="52" rx="14" fill="#ffffff" stroke="#0d0d0d" strokeWidth="5" />
        <path d="M96 139 L86 160 L122 139 Z" fill="#ffffff" stroke="#0d0d0d" strokeWidth="5" />
        <rect x="91" y="134" width="34" height="10" fill="#ffffff" />
        <text
          x="192"
          y="114"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Outfit, sans-serif"
          fontWeight="700"
          fontSize="16"
          fill="#0d0d0d"
        >
          Decode. Discover. Understand.
        </text>
      </g>
      </g>

      {/* Corporate identity card */}
      <g className="cinova-svg-float">
      <g transform="rotate(-2.5 270 255)">
        <rect x="62" y="168" width="412" height="214" fill="#0d0d0d" />
        <rect x="52" y="158" width="412" height="214" fill="#ffffff" stroke="#0d0d0d" strokeWidth="6" />
        <rect x="52" y="158" width="412" height="48" fill="#ffd400" stroke="#0d0d0d" strokeWidth="6" />
        <text x="70" y="190" fontFamily="Bangers, Impact, sans-serif" fontSize="25" letterSpacing="1.2" fill="#0d0d0d">
          CORPORATE IDENTITY CARD
        </text>

        {/* Avatar badge */}
        <circle cx="94" cy="252" r="26" fill="#1a5cff" stroke="#0d0d0d" strokeWidth="5" />
        <text x="94" y="261" textAnchor="middle" fontFamily="Bangers, Impact, sans-serif" fontSize="27" fill="#ffffff">
          C
        </text>

        <text x="134" y="245" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="15" fill="#0d0d0d">
          CIN — 21 CHARACTERS
        </text>
        <text x="134" y="265" fontFamily="ui-monospace, Menlo, Consolas, monospace" fontSize="12.5" fill="#3a3a3a">
          L 85110 KA 1981 PLC 013115
        </text>

        {/* Six CIN segment chips */}
        {[
          { x: 68, label: "LISTED", value: "L", fill: "#1a5cff", color: "#ffffff" },
          { x: 132, label: "INDUSTRY", value: "85110", fill: "#ffd400", color: "#0d0d0d" },
          { x: 220, label: "STATE", value: "KA", fill: "#16a34a", color: "#ffffff" },
          { x: 284, label: "YEAR", value: "1981", fill: "#f97316", color: "#0d0d0d" },
          { x: 350, label: "TYPE", value: "PLC", fill: "#7c3aed", color: "#ffffff" },
          { x: 414, label: "REG NO.", value: "013115", fill: "#e51a1a", color: "#ffffff" },
        ].map((chip) => (
          <g key={chip.label}>
            <rect
              x={chip.x}
              y="288"
              width={chip.label === "INDUSTRY" || chip.label === "REG NO." ? 80 : 56}
              height="38"
              fill={chip.fill}
              stroke="#0d0d0d"
              strokeWidth="4"
            />
            <text
              x={chip.x + (chip.label === "INDUSTRY" || chip.label === "REG NO." ? 40 : 28)}
              y="314"
              textAnchor="middle"
              fontFamily="ui-monospace, Menlo, Consolas, monospace"
              fontWeight="800"
              fontSize="17"
              fill={chip.color}
            >
              {chip.value}
            </text>
            <text
              x={chip.x + (chip.label === "INDUSTRY" || chip.label === "REG NO." ? 40 : 28)}
              y="342"
              textAnchor="middle"
              fontFamily="Outfit, sans-serif"
              fontWeight="700"
              fontSize="8.5"
              letterSpacing="0.8"
              fill="#3a3a3a"
            >
              {chip.label}
            </text>
          </g>
        ))}

        <text x="68" y="359" fontFamily="Outfit, sans-serif" fontWeight="600" fontSize="11" fill="#5a5a5a">
          Format check plus segment-by-segment decode. No AI needed.
        </text>
      </g>
      </g>

      {/* Magnifying glass */}
      <g className="cinova-magnify">
      <g>
        <circle cx="438" cy="334" r="46" fill="#ffd400" fillOpacity="0.92" stroke="#0d0d0d" strokeWidth="12" />
        <circle cx="438" cy="334" r="34" fill="none" stroke="#ffffff" strokeWidth="4" />
        <line x1="470" y1="366" x2="506" y2="408" stroke="#0d0d0d" strokeWidth="18" strokeLinecap="round" />
        <line x1="470" y1="366" x2="506" y2="408" stroke="#e51a1a" strokeWidth="8" strokeLinecap="round" />
      </g>
      </g>

      {/* Burst sticker */}
      <g className="cinova-sticker-wiggle">
      <g transform="rotate(9 462 150)">
        <polygon
          points="462,98 476,128 510,122 488,148 502,180 468,166 448,194 444,160 412,154 436,134 420,104 452,116"
          fill="#7c3aed"
          stroke="#0d0d0d"
          strokeWidth="5"
        />
        <text
          x="460"
          y="152"
          textAnchor="middle"
          fontFamily="Bangers, Impact, sans-serif"
          fontSize="24"
          fill="#ffffff"
        >
          21!
        </text>
      </g>
      </g>

      {/* Small comic spark */}
      <g className="cinova-twinkle" fill="#e51a1a" stroke="#0d0d0d" strokeWidth="3">
        <path d="M38 396 l10 -18 l6 12 l16 -8 l-8 16 l16 6 l-20 4 l2 16 l-12 -12 l-14 10 l4 -18 z" />
      </g>

      {/* Twinkling accents */}
      <g className="cinova-twinkle" style={{ animationDelay: "-1.1s" }} fill="#ffd400" stroke="#0d0d0d" strokeWidth="3">
        <path d="M502 54 l7 13 l14 -5 l-9 12 l11 11 l-15 -4 l-7 13 l-4 -13 l-15 4 l11 -11 l-9 -12 l14 5 z" />
      </g>
      <g className="cinova-twinkle" style={{ animationDelay: "-2s" }} fill="#1a5cff" stroke="#0d0d0d" strokeWidth="3">
        <path d="M22 148 l6 11 l12 -4 l-8 10 l9 10 l-13 -4 l-6 11 l-4 -11 l-12 4 l9 -10 l-8 -10 l12 4 z" />
      </g>
    </svg>
  );
}
