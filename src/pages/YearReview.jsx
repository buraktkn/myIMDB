import { Link, useParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { imageUrl } from "../services/tmdb";
import { getProfileByUsername, getUserLogs } from "../services/social";
import Avatar from "../components/Avatar";
import ShareButton from "../components/social/ShareButton";
import { formatDay, MONTHS, MONTHS_SHORT } from "../components/social/format";

function Bars({ values, labels, highlight }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-end gap-1.5 h-36">
      {values.map((v, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
          <span className="text-[10px] text-los tabular-nums">{v || ""}</span>
          <div
            className={`w-full rounded-t-md transition-all ${i === highlight ? "bg-isik" : "bg-isik/35"}`}
            style={{ height: `${(v / max) * 100}%`, minHeight: v ? 4 : 0 }}
          />
          <span className="text-[10px] text-los">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

export default function YearReview() {
  const { username, year } = useParams();
  const { data, loading } = useAsync(async () => {
    const profile = await getProfileByUsername(username);
    if (!profile) return null;
    const logs = (await getUserLogs(profile.id)).filter((l) => l.watchedOn?.startsWith(year));
    return { profile, logs };
  }, [username, year]);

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
  const byMonth = Array(12).fill(0);
  logs.forEach((l) => byMonth[Number(l.watchedOn.slice(5, 7)) - 1]++);
  const busiest = byMonth.indexOf(Math.max(...byMonth));
  const histogram = Array(10).fill(0);
  rated.forEach((l) => histogram[l.rating - 1]++);
  const films = logs.filter((l) => l.media.media_type === "movie").length;
  const top = [...rated].sort((a, b) => b.rating - a.rating || (b.liked ? 1 : 0) - (a.liked ? 1 : 0)).slice(0, 5);
  const ordered = [...logs].sort((a, b) => a.watchedOn.localeCompare(b.watchedOn));
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  const url = `${window.location.origin}/u/${profile.username}/yil/${year}`;

  const tiles = [
    { label: "izleme kaydı", value: logs.length },
    { label: "film", value: films },
    { label: "dizi", value: logs.length - films },
    { label: "ortalama puan", value: avg },
    { label: "♥ sevdiği", value: logs.filter((l) => l.liked).length },
    { label: "inceleme", value: logs.filter((l) => l.review).length },
    { label: "tekrar izleme", value: logs.filter((l) => l.rewatch).length },
    { label: "en yoğun ay", value: logs.length ? MONTHS[busiest] : "–" },
  ];

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 max-w-4xl space-y-10">
      <section className="rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-koltuk via-salon to-[#2a1a10] border border-cizgi p-6 sm:p-10 space-y-8">
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-isik/20 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <Avatar person={profile} size="w-14 h-14" ring />
          <div>
            <p className="text-los text-sm">{name}</p>
            <h1 className="text-5xl sm:text-7xl leading-none">
              <span className="text-isik">{year}</span> özeti
            </h1>
          </div>
        </div>

        {logs.length === 0 ? (
          <p className="relative text-los">{year} yılında günlüğe kayıt girilmemiş.</p>
        ) : (
          <>
            <dl className="relative grid grid-cols-2 sm:grid-cols-4 gap-3">
              {tiles.map((t) => (
                <div key={t.label} className="bg-salon/60 rounded-2xl p-4 flex flex-col-reverse">
                  <dt className="text-xs text-los">{t.label}</dt>
                  <dd className="font-afis text-3xl sm:text-4xl font-black text-perde truncate">{t.value}</dd>
                </div>
              ))}
            </dl>

            {top.length > 0 && (
              <div className="relative space-y-3">
                <h2 className="text-2xl">En yüksek puanlıları</h2>
                <div className="grid grid-cols-5 gap-3">
                  {top.map((l) => (
                    <Link key={l.id} to={`/${l.media.media_type}/${l.media.id}`} className="space-y-1">
                      <img src={imageUrl(l.media.poster_path, "w342")} alt={l.media.title} className="w-full aspect-[2/3] rounded-lg object-cover bg-cizgi" />
                      <p className="font-afis text-xl font-extrabold text-isik">{l.rating}<span className="text-xs text-los">/10</span></p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="relative grid sm:grid-cols-2 gap-8">
              <div className="space-y-3">
                <h2 className="text-2xl">Aylara göre</h2>
                <Bars values={byMonth} labels={MONTHS_SHORT.map((m) => m[0])} highlight={busiest} />
              </div>
              <div className="space-y-3">
                <h2 className="text-2xl">Puan dağılımı</h2>
                <Bars values={histogram} labels={histogram.map((_, i) => i + 1)} highlight={histogram.indexOf(Math.max(...histogram))} />
              </div>
            </div>

            {first && (
              <p className="relative text-sm text-los">
                Yıla <b className="text-perde">{first.media.title}</b> ile başladı ({formatDay(first.watchedOn)}),
                {" "}son olarak <b className="text-perde">{last.media.title}</b> izledi ({formatDay(last.watchedOn)}).
              </p>
            )}
          </>
        )}
        <p className="relative font-afis text-2xl font-black">my<span className="text-isik">IMDB</span></p>
      </section>

      <div className="flex flex-wrap gap-3 justify-center">
        <ShareButton title={`${name} · ${year} özeti`} text={`${name} ${year}'de ${logs.length} yapım izledi. myIMDB özetine bak:`} url={url} className="btn-isik" />
        <Link to={`/u/${profile.username}`} className="btn-cam">Profile dön</Link>
        <Link to={`/u/${profile.username}/yil/${Number(year) - 1}`} className="btn-cam">← {Number(year) - 1}</Link>
      </div>
    </div>
  );
}
