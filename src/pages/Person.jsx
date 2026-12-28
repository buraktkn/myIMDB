import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTmdb } from "../hooks/useTmdb";
import { imageUrl, tmdbPaths, toMedia } from "../services/tmdb";
import { mediaKey } from "../services/library";
import AddButton from "../components/AddButton";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import { ErrorMessage, SkeletonGrid } from "../components/Feedback";
import NotFound from "./NotFound";

const DIRECTING_JOBS = ["Director", "Creator", "Series Director", "Showrunner", "Co-Director"];
const dateOf = (m) => m.release_date || m.first_air_date || "";
const ROLES = [
  { value: "yonetmen", label: "Yönettikleri" },
  { value: "oyuncu", label: "Oynadıkları" },
  { value: "senarist", label: "Yazdıkları", jobs: ["Screenplay", "Writer", "Story", "Novel", "Author", "Teleplay"] },
  { value: "goruntu", label: "Görüntü yönetmenliği", jobs: ["Director of Photography"] },
  { value: "muzik", label: "Müzikleri", jobs: ["Original Music Composer", "Music", "Composer"] },
  { value: "yapimci", label: "Yapımcılığı", jobs: ["Producer", "Executive Producer"] },
];
const TYPES = [
  { value: "", label: "Tümü" },
  { value: "movie", label: "Filmler" },
  { value: "tv", label: "Diziler" },
];
const SORTS = [
  { value: "yeni", label: "En yeni" },
  { value: "populer", label: "Popüler" },
  { value: "puan", label: "En yüksek puan" },
];

// Aynı yapım birden çok görevde (ör. hem yönetmen hem yaratıcı) gelebilir: tekilleştir
function collect(list, keep) {
  const seen = new Set();
  return list.filter((m) => {
    if (!keep(m) || !m.poster_path || !["movie", "tv"].includes(m.media_type)) return false;
    const key = `${m.media_type}-${m.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const sorters = {
  yeni: (a, b) => (dateOf(b) || "9999").localeCompare(dateOf(a) || "9999"),
  populer: (a, b) => b.popularity - a.popularity,
  puan: (a, b) => (b.vote_count >= 20) - (a.vote_count >= 20) || b.vote_average - a.vote_average,
};

function Biography({ text }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  const long = text.length > 420;
  return (
    <div className="space-y-2 max-w-3xl">
      <p className={`text-perde/85 leading-relaxed whitespace-pre-line ${!open && long ? "line-clamp-5" : ""}`}>{text}</p>
      {long && (
        <button onClick={() => setOpen((v) => !v)} className="text-sm text-isik font-bold">
          {open ? "Daha az göster" : "Devamını oku"}
        </button>
      )}
    </div>
  );
}

export default function Person() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data, error, retry } = useTmdb(/^\d+$/.test(id) ? tmdbPaths.person(id) : null);

  if (!/^\d+$/.test(id) || error?.response?.status === 404) return <NotFound />;

  const credits = data?.combined_credits ?? { cast: [], crew: [] };
  const directed = collect(credits.crew, (m) => DIRECTING_JOBS.includes(m.job));
  // Talk show, haber ve kendisini oynadığı belgeseller oyunculuk sayılmaz
  const acted = collect(
    credits.cast,
    (m) =>
      ![10767, 10763].some((g) => (m.genre_ids ?? []).includes(g)) &&
      !/^(him|her|them)sel(f|ves)\b|^self\b|kendisi/i.test(m.character ?? ""),
  );
  const byRole = { yonetmen: directed, oyuncu: acted };
  ROLES.filter((r) => r.jobs).forEach((r) => {
    byRole[r.value] = collect(credits.crew, (m) => r.jobs.includes(m.job));
  });
  const DEPARTMENT_ROLE = { Directing: "yonetmen", Acting: "oyuncu", Writing: "senarist", Camera: "goruntu", Sound: "muzik", Production: "yapimci" };
  const preferred = DEPARTMENT_ROLE[data?.known_for_department];
  const defaultRole =
    (preferred && byRole[preferred]?.length && preferred) ||
    ROLES.map((r) => r.value).find((v) => byRole[v]?.length) ||
    "oyuncu";
  const role = ROLES.some((r) => r.value === params.get("rol")) ? params.get("rol") : defaultRole;
  const type = params.get("tur") === "movie" || params.get("tur") === "tv" ? params.get("tur") : "";
  const sort = sorters[params.get("sirala")] ? params.get("sirala") : "yeni";

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const source = byRole[role] ?? [];
  const items = source.filter((m) => !type || m.media_type === type).sort(sorters[sort]);
  const count = (list, t) => list.filter((m) => m.media_type === t).length;

  const bio =
    data?.biography ||
    data?.translations?.translations?.find((t) => t.iso_639_1 === "en")?.data?.biography ||
    "";
  const born = data?.birthday ? new Date(data.birthday).getFullYear() : null;

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 space-y-10">
      {error && <ErrorMessage onRetry={retry}>Kişi bilgileri yüklenemedi.</ErrorMessage>}
      {!data && !error && <SkeletonGrid />}
      {data && (
        <>
          <header className="rise grid sm:grid-cols-[180px_1fr] gap-6 sm:gap-10 items-start">
            {data.profile_path ? (
              <img
                src={imageUrl(data.profile_path, "h632")}
                alt={data.name}
                className="w-36 sm:w-full aspect-[2/3] object-cover rounded-2xl shadow-2xl"
              />
            ) : (
              <div className="w-36 sm:w-full aspect-[2/3] rounded-2xl bg-koltuk" />
            )}
            <div className="space-y-4 min-w-0">
              <p className="text-sm text-los">
                {[
                  data.known_for_department === "Directing" ? "Yönetmen" : data.known_for_department === "Acting" ? "Oyuncu" : data.known_for_department === "Writing" ? "Senarist" : null,
                  born && `${born} doğumlu`,
                  data.place_of_birth,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <h1 className="text-5xl sm:text-7xl break-words">{data.name}</h1>
              <Biography text={bio} />
            </div>
          </header>

          <section className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              {ROLES.map((r) => {
                const list = byRole[r.value] ?? [];
                if (!list.length) return null;
                return (
                  <button
                    key={r.value}
                    onClick={() => set("rol", r.value === defaultRole ? "" : r.value)}
                    className={role === r.value ? "chip-on" : "chip-off"}
                  >
                    {r.label} ({list.length})
                  </button>
                );
              })}
              <span className="w-px h-6 bg-cizgi mx-1" aria-hidden />
              {TYPES.map((t) => {
                const n = t.value ? count(source, t.value) : source.length;
                if (t.value && !n) return null;
                return (
                  <button key={t.value} onClick={() => set("tur", t.value)} className={type === t.value ? "chip-on" : "chip-off"}>
                    {t.label} {t.value && `(${n})`}
                  </button>
                );
              })}
              <select
                value={sort}
                onChange={(e) => set("sirala", e.target.value === "yeni" ? "" : e.target.value)}
                aria-label="Sırala"
                className="field !rounded-full px-3 py-1.5 text-sm ml-auto"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            {items.length ? (
              <MediaGrid>
                {items.map((item, i) => {
                  const media = toMedia(item, item.media_type);
                  return (
                    <MediaCard key={mediaKey(media)} media={media} index={i} morph={false}>
                      <AddButton media={media} />
                    </MediaCard>
                  );
                })}
              </MediaGrid>
            ) : (
              <p className="text-center text-los py-16">Bu kişi için yapım bulunamadı.</p>
            )}
            <p className="text-sm text-los">
              Daha ayrıntılı arama için{" "}
              <Link
                className="text-isik font-bold"
                to={`/search?${new URLSearchParams({ [role === "oyuncu" ? "oyuncu" : "yonetmen"]: `${data.id}~${data.name}` })}`}
              >
                Keşfet filtrelerinde aç
              </Link>
              .
            </p>
          </section>
        </>
      )}
    </div>
  );
}
