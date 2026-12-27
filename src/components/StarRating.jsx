import { useState } from "react";

// 10 üzerinden puan. Aynı puana tekrar basmak puanı kaldırır.
// compact: kartlarda kullanılan küçük hali
export default function StarRating({ value = 0, onChange, compact = false }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="flex items-center gap-2" onPointerLeave={() => setHover(0)}>
      <div
        role="radiogroup"
        aria-label="10 üzerinden puan"
        className={`flex flex-1 ${compact ? "gap-[3px]" : "gap-1"}`}
      >
        {Array.from({ length: 10 }, (_, i) => i + 1).map((point) => (
          <button
            key={point}
            type="button"
            role="radio"
            aria-checked={value === point}
            aria-label={`${point} puan`}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(point)}
            onClick={() => onChange(point === value ? 0 : point)}
            className={`flex-1 rounded-full transition-all duration-150 hover:scale-y-125 ${
              compact ? "h-2.5 min-w-[6px]" : "h-4 min-w-[10px]"
            } ${
              shown >= point
                ? hover
                  ? "bg-isik/70"
                  : "bg-isik"
                : "bg-cizgi hover:bg-los/60"
            }`}
          />
        ))}
      </div>
      <span
        className={`font-afis font-extrabold tabular-nums text-right ${
          compact ? "text-base w-9" : "text-2xl w-14"
        } ${shown ? "text-isik" : "text-los"}`}
        aria-hidden="true"
      >
        {shown ? `${shown}/10` : "–"}
      </span>
    </div>
  );
}

// Salt okunur gösterim: "8/10" rozeti
export function RatingBadge({ value, className = "" }) {
  if (!value) return null;
  return (
    <span
      className={`inline-flex items-baseline gap-0.5 font-afis font-extrabold text-isik ${className}`}
      title={`${value}/10`}
    >
      {value}
      <span className="text-[0.6em] text-los">/10</span>
    </span>
  );
}
