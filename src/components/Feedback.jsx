import { MediaGrid } from "./MediaCard";

export function SkeletonGrid({ count = 10 }) {
  return (
    <div role="status" aria-label="Yükleniyor">
      <MediaGrid>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="space-y-3">
            <div className="skeleton aspect-[2/3] rounded-xl" />
            <div className="skeleton h-4 w-3/4 rounded" />
          </div>
        ))}
      </MediaGrid>
    </div>
  );
}

export function ErrorMessage({ children, onRetry }) {
  return (
    <div className="text-center py-12 space-y-4" role="alert">
      <p className="text-los">{children}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-cam">
          Tekrar Dene
        </button>
      )}
    </div>
  );
}
