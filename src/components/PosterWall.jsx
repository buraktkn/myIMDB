import { useTmdb } from "../hooks/useTmdb";
import { imageUrl, tmdbPaths } from "../services/tmdb";

const COLUMNS = 9;
const PER_COLUMN = 5;

// Arka planda yavaşça akan, tamamen dekoratif afiş duvarı.
export default function PosterWall() {
  const movies = useTmdb(tmdbPaths.trending("movie")).data?.results ?? [];
  const shows = useTmdb(tmdbPaths.trending("tv")).data?.results ?? [];
  const posters = [...movies, ...shows]
    .map((item) => item.poster_path)
    .filter(Boolean);

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {posters.length > 0 && (
        <div className="wall">
          {Array.from({ length: COLUMNS }, (_, column) => {
            const strip = Array.from(
              { length: PER_COLUMN },
              (_, row) => posters[(column * PER_COLUMN + row) % posters.length],
            );
            // Şerit iki kez çizilir ki döngü dikişsiz olsun
            return (
              <div key={column} className="wall-column">
                {[...strip, ...strip].map((path, i) => (
                  <img key={i} src={imageUrl(path, "w342")} alt="" />
                ))}
              </div>
            );
          })}
        </div>
      )}
      <div className="absolute inset-0 bg-salon/70" />
      <div className="absolute inset-0 bg-gradient-to-b from-salon/60 via-transparent to-salon" />
    </div>
  );
}
