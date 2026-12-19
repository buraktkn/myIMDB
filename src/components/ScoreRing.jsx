export default function ScoreRing({ score }) {
  return (
    <div className="relative w-16 h-16 shrink-0" role="img" aria-label={`TMDB puanı 10 üzerinden ${score.toFixed(1)}`}>
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90 fill-none" strokeWidth="3">
        <circle cx="18" cy="18" r="16" className="stroke-perde/15" />
        <circle
          cx="18"
          cy="18"
          r="16"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - score * 10}
          strokeLinecap="round"
          className="ring-value stroke-isik"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-afis text-xl font-extrabold">
        {score.toFixed(1)}
      </span>
    </div>
  );
}
