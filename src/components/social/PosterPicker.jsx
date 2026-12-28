import { useTmdb } from "../../hooks/useTmdb";
import { imageUrl } from "../../services/tmdb";

// Yapımın TMDB'deki afişlerinden (ya da arka planlarından) birini seçtirir
export default function PosterPicker({ media, value, onChange, kind = "posters" }) {
  const { data, loading } = useTmdb(
    media ? `/${media.media_type}/${media.id}/images?include_image_language=tr,en,null` : null,
  );
  const images = (data?.[kind] ?? []).slice(0, 24);
  const backdrop = kind === "backdrops";
  if (loading) return <div className="skeleton h-28 rounded-xl" />;
  if (!images.length) return <p className="text-sm text-los">Bu yapım için başka görsel yok.</p>;
  return (
    <div className={`grid ${backdrop ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-4 sm:grid-cols-6"} gap-2 max-h-64 overflow-y-auto pr-1`}>
      {!backdrop && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`aspect-[2/3] rounded-lg border-2 text-xs text-los ${!value ? "border-isik" : "border-cizgi"}`}
        >
          Varsayılan
        </button>
      )}
      {images.map((img) => (
        <button
          key={img.file_path}
          type="button"
          onClick={() => onChange(img.file_path)}
          aria-pressed={value === img.file_path}
          className={`rounded-lg overflow-hidden border-2 transition ${value === img.file_path ? "border-isik" : "border-transparent hover:border-cizgi"}`}
        >
          <img
            src={imageUrl(img.file_path, backdrop ? "w300" : "w185")}
            alt=""
            loading="lazy"
            className={`w-full object-cover ${backdrop ? "aspect-video" : "aspect-[2/3]"}`}
          />
        </button>
      ))}
    </div>
  );
}
