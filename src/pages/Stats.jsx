import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { fetchTmdb, imageUrl } from "../services/tmdb";
import { getProfileByUsername, getUserLogs } from "../services/social";
import Avatar from "../components/Avatar";
import ShareButton from "../components/social/ShareButton";

const LIMIT = 250; // en çok bu kadar farklı yapımın ayrıntısı alınır

// Yapım ayrıntılarını 6'şar 6'şar çeker; ilerleme gösterilir
function useDetails(logs) {
  const [state, setState] = useState({ key: "", done: 0, details: [] });
  const unique = [];
  const seen = new Set();
  for (const l of logs ?? []) {
    if (seen.has(l.mediaKey)) continue;
    seen.add(l.mediaKey);
    unique.push(l.media);
    if (unique.length >= LIMIT) break;
  }
  const key = unique.map((m) => `${m.media_type}${m.id}`).join(",");

  useEffect(() => {
    if (!logs) return;
    let alive = true;
    const details = [];
    let done = 0;
    let next = 0;
    const worker = async () => {
      while (alive && next < unique.length) {
        const m = unique[next++];
        try {
          details.push(await fetchTmdb(`/${m.media_type}/${m.id}?append_to_response=credits`).then((d) => ({ ...d, media_type: m.media_type })));
        } catch {
          // silinmiş yapım: geç
        }
        done++;
        if (alive && (done % 10 === 0 || done === unique.length)) setState({ key, done, details: [...details] });
      }
    };
    Promise.all(Array.from({ length: 6 }, worker));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = state.key === key ? state : { done: 0, details: [] };
  return { ...current, total: unique.length };
}

function Ranking({ title, rows, link }) {
  if (!rows.length) return null;
  const max = rows[0].count;
  return (
    <section className="space-y-3 bg-koltuk/60 rounded-2xl p-5">
      <h2 className="text-2xl">{title}</h2>
      <ol className="space-y-2">
        {rows.map((r, i) => (
          <li key={r.key} className="flex items-center gap-3 text-sm">
            <span className="w-5 text-los tabular-nums">{i + 1}</span>
            {r.image !== undefined &&
              (r.image ? (
                <img src={imageUrl(r.image, "w92")} alt="" loading="lazy" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <span className="w-8 h-8 rounded-full bg-cizgi" />
              ))}
            <span className="flex-1 min-w-0">
              {link ? (
                <Link to={link(r)} className="font-bold hover:text-isik truncate block">{r.name}</Link>
              ) : (
                <span className="font-bold truncate block">{r.name}</span>
              )}
              <span className="block h-1.5 mt-1 rounded-full bg-isik/70" style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="text-los tabular-nums">{r.count}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const regionName = (code) => {
  try {
    return new Intl.DisplayNames(["tr"], { type: "region" }).of(code);
  } catch {
    return code;
  }
};
const top = (map, n = 10) => [...map.values()].sort((a, b) => b.count - a.count).slice(0, n);
const bump = (map, key, base) => {
  const e = map.get(key) ?? { ...base, key, count: 0 };
  e.count++;
  map.set(key, e);
};

export default function Stats() {
  const { username } = useParams();
  const { data, loading } = useAsync(async () => {
    const profile = await getProfileByUsername(username);
    return profile ? { profile, logs: await getUserLogs(profile.id) } : null;
  }, [username]);
  const details = useDetails(data?.logs);

  if (loading) return <div className="wrap pt-32"><div className="skeleton h-96 rounded-3xl" /></div>;
  if (!data) {
    return (
      <div className="wrap pt-40 text-center space-y-4">
        <h1 className="text-5xl">Kullanıcı bulunamadı</h1>
        <Link to="/uyeler" className="btn-isik">Üyeleri ara</Link>
      </div>
    );
  }

  const { profile, logs } = data;
  const name = profile.displayName || profile.username;
  const rated = logs.filter((l) => l.rating > 0);
  const avg = rated.length ? (rated.reduce((s, l) => s + l.rating, 0) / rated.length).toFixed(1) : "–";
  const films = new Set(logs.filter((l) => l.media.media_type === "movie").map((l) => l.mediaKey)).size;
  const shows = new Set(logs.filter((l) => l.media.media_type === "tv").map((l) => l.mediaKey)).size;
  const years = new Set(logs.map((l) => l.watchedOn?.slice(0, 4)).filter(Boolean));

  const directors = new Map();
  const actors = new Map();
  const genres = new Map();
  const countries = new Map();
  const decades = new Map();
  let minutes = 0;
  details.details.forEach((d) => {
    if (d.media_type === "movie") minutes += d.runtime || 0;
    (d.credits?.crew ?? [])
      .filter((c) => c.job === "Director")
      .forEach((c) => bump(directors, c.id, { name: c.name, image: c.profile_path, id: c.id }));
    (d.created_by ?? []).forEach((c) => bump(directors, c.id, { name: c.name, image: c.profile_path, id: c.id }));
    (d.credits?.cast ?? []).slice(0, 6).forEach((c) => bump(actors, c.id, { name: c.name, image: c.profile_path, id: c.id }));
    (d.genres ?? []).forEach((g) => bump(genres, g.id, { name: g.name }));
    const cs = d.production_countries?.length ? d.production_countries : (d.origin_country ?? []).map((c) => ({ iso_3166_1: c, name: c }));
    cs.forEach((c) => bump(countries, c.iso_3166_1, { name: regionName(c.iso_3166_1), code: c.iso_3166_1 }));
    const year = Number((d.release_date || d.first_air_date || "").slice(0, 4));
    if (year) bump(decades, Math.floor(year / 10) * 10, { name: `${Math.floor(year / 10) * 10}'ler` });
  });
  const hours = Math.round(minutes / 60);
  const loadingDetails = details.done < details.total;
  const url = `${window.location.origin}/u/${profile.username}/istatistik`;

  const big = [
    { label: "kayıt", value: logs.length },
    { label: "film", value: films },
    { label: "dizi", value: shows },
    { label: "saat film", value: details.total ? `${hours}${loadingDetails ? "+" : ""}` : 0 },
    { label: "ortalama puan", value: avg },
    { label: "yıl", value: years.size },
  ];

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 space-y-10">
      <header className="rise flex flex-wrap items-center gap-5">
        <Avatar person={profile} size="w-20 h-20" />
        <div className="flex-1 min-w-0">
          <p className="text-los text-sm">Tüm zamanlar</p>
          <h1 className="text-5xl sm:text-6xl break-words">{name} · istatistikler</h1>
        </div>
        <ShareButton title={`${name} · myIMDB istatistikleri`} text={`${name} bugüne kadar ${logs.length} kayıt tuttu.`} url={url} className="btn-cam" />
      </header>

      {!logs.length ? (
        <p className="text-los">Henüz günlük kaydı yok.</p>
      ) : (
        <>
          <dl className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {big.map((s) => (
              <div key={s.label} className="bg-koltuk/70 rounded-2xl p-4 text-center flex flex-col-reverse">
                <dt className="text-xs text-los">{s.label}</dt>
                <dd className="font-afis font-black text-3xl sm:text-4xl text-isik tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          {loadingDetails && (
            <p className="text-sm text-los" role="status">
              Yapım bilgileri toplanıyor… {details.done}/{details.total}
            </p>
          )}
          {details.total >= LIMIT && <p className="text-xs text-los">Yönetmen, oyuncu ve tür istatistikleri son {LIMIT} farklı yapımdan hesaplanır.</p>}
          <div className="grid md:grid-cols-2 gap-5">
            <Ranking title="En çok izlediğin yönetmenler" rows={top(directors)} link={(r) => `/kisi/${r.id}?rol=yonetmen`} />
            <Ranking title="En çok izlediğin oyuncular" rows={top(actors)} link={(r) => `/kisi/${r.id}?rol=oyuncu`} />
            <Ranking title="Türler" rows={top(genres)} />
            <Ranking title="Ülkeler" rows={top(countries)} link={(r) => `/kesfet/ulke/${r.code}?ad=${encodeURIComponent(r.name)}`} />
            <Ranking title="On yıllar" rows={top(decades, 8)} />
          </div>
        </>
      )}
    </div>
  );
}
