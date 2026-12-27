import { useAsync } from "../hooks/useAsync";
import { toMedia } from "../services/tmdb";
import { creditIds } from "../services/discover";
import { mediaKey } from "../services/library";
import AddButton from "./AddButton";
import MediaCard, { MediaGrid } from "./MediaCard";
import { SkeletonGrid } from "./Feedback";


const dateOf = (m) => m.release_date || m.first_air_date || "";

// Dizilerde TMDB keşif aracı kişiye göre süzemediği için kişinin
// yapım listesi alınır, diğer filtreler burada uygulanır.
export default function PersonCredits({ type, cast, crew, filters }) {
  const key = [type, ...cast.map((p) => p.id), "|", ...crew.map((p) => p.id), JSON.stringify(filters)].join(",");
  const { data, loading, error } = useAsync(async () => {
    const groups = await Promise.all([
      ...cast.map((p) => creditIds(type, p, "cast")),
      ...crew.map((p) => creditIds(type, p, "crew")),
    ]);
    // Seçilen herkesin ortak yapımları
    const [first, ...rest] = groups;
    const sets = rest.map((g) => new Set(g.map((m) => m.id)));
    const seen = new Set();
    let items = first.filter((m) => {
      if (seen.has(m.id) || !m.poster_path) return false;
      seen.add(m.id);
      return sets.every((s) => s.has(m.id));
    });
    const { genre, yearFrom, yearTo, minRating, lang, sort } = filters;
    items = items.filter((m) => {
      const year = dateOf(m).slice(0, 4);
      if (genre && !m.genre_ids?.includes(Number(genre))) return false;
      if (yearFrom && (!year || year < yearFrom)) return false;
      if (yearTo && (!year || year > yearTo)) return false;
      if (minRating && !(m.vote_count >= 20 && m.vote_average >= Number(minRating))) return false;
      if (lang && m.original_language !== lang) return false;
      return true;
    });
    const sorters = {
      // Az oylu yapımlar puan sıralamasında sona kalsın
      puan: (a, b) => (b.vote_count >= 20) - (a.vote_count >= 20) || b.vote_average - a.vote_average,
      yeni: (a, b) => dateOf(b).localeCompare(dateOf(a)),
      eski: (a, b) => (dateOf(a) || "9999").localeCompare(dateOf(b) || "9999"),
      oy: (a, b) => b.vote_count - a.vote_count,
    };
    return items.sort(sorters[sort] ?? ((a, b) => b.popularity - a.popularity));
  }, [key]);

  if (loading) return <SkeletonGrid />;
  if (error) return <p className="text-center text-los py-16">Sonuçlar yüklenemedi.</p>;
  if (!data.length) return <p className="text-center text-los py-16 text-lg">Bu filtrelere uyan içerik bulunamadı.</p>;
  return (
    <MediaGrid>
      {data.map((item, i) => {
        const media = toMedia(item, type);
        return (
          <MediaCard key={mediaKey(media)} media={media} index={i}>
            <AddButton media={media} />
          </MediaCard>
        );
      })}
    </MediaGrid>
  );
}
