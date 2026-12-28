import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { useAuth, useLibrary, useProfile, useToast } from "../context/contexts";
import { mediaKey } from "../services/library";
import { imageUrl } from "../services/tmdb";
import {
  follow,
  getFollowers,
  getFollowing,
  getProfile,
  getProfileByUsername,
  getPublicLists,
  getUserLogs,
  getWatchlist,
  block,
  unblock,
  isFollowing,
  saveFavorites,
  unfollow,
} from "../services/social";
import Avatar from "../components/Avatar";
import Dialog from "../components/Dialog";
import { RatingBadge } from "../components/StarRating";
import ListCard from "../components/social/ListCard";
import LogCard from "../components/social/LogCard";
import LogDialog from "../components/social/LogDialog";
import MediaPicker from "../components/social/MediaPicker";
import ShareButton from "../components/social/ShareButton";
import SortableItems from "../components/social/SortableItems";
import { formatDay, MONTHS } from "../components/social/format";
import DiaryCalendar from "../components/social/DiaryCalendar";
import RandomPick from "../components/social/RandomPick";
import ReportButton from "../components/social/ReportButton";
import Poster from "../components/Poster";

const TABS = { profil: "Profil", gunluk: "Günlük", incelemeler: "İncelemeler", listeler: "Listeler", izlenecek: "İzleme listesi", takip: "Ağ" };

function FollowButton({ target }) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const showToast = useToast();
  const [state, setState] = useState(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    isFollowing(user.uid, target.id).then((v) => alive && setState(v)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, target.id]);

  if (!user || user.uid === target.id) return null;
  if (!profile) {
    return <Link to="/ayarlar" className="btn-isik">Takip etmek için profil oluştur</Link>;
  }

  const toggle = async () => {
    const next = !state;
    setState(next);
    try {
      if (next) await follow(user.uid, target.id, profile);
      else await unfollow(user.uid, target.id);
    } catch (error) {
      console.error(error);
      setState(!next);
      showToast("İşlem yapılamadı.", { type: "error" });
    }
  };

  return (
    <button onClick={toggle} disabled={state === null} className={state ? "btn-cam" : "btn-isik"}>
      {state ? "✓ Takip ediliyor" : "+ Takip et"}
    </button>
  );
}

function FavoritesEditor({ profile, onClose }) {
  const showToast = useToast();
  const [items, setItems] = useState(
    (profile.favorites ?? []).map((m) => ({ ...m, key: mediaKey(m) })),
  );
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await saveFavorites(profile.id, items);
      showToast("Favorilerin kaydedildi.");
      onClose();
    } catch (error) {
      console.error(error);
      showToast("Favoriler kaydedilemedi.", { type: "error" });
    }
    setSaving(false);
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-los">En sevdiğin 10 film ve diziyi seç, sürükleyerek ya da oklarla sırala.</p>
      {items.length < 10 ? (
        <MediaPicker
          exclude={items.map((i) => i.key)}
          onPick={(m) => setItems([...items, { ...m, key: mediaKey(m) }])}
        />
      ) : (
        <p className="text-sm font-bold text-isik">10 favori seçtin. Yenisi için birini çıkar.</p>
      )}
      <div className="max-h-[45svh] overflow-y-auto pr-1">
        <SortableItems items={items} onChange={setItems} editable ranked />
      </div>
      <button onClick={save} disabled={saving} className="btn-isik w-full">
        {saving ? "Kaydediliyor..." : "Favorileri Kaydet"}
      </button>
    </div>
  );
}

function Favorites({ profile, isMe }) {
  const [open, setOpen] = useState(false);
  const favorites = profile.favorites ?? [];
  if (!favorites.length && !isMe) return null;

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-4xl">Favori sıralaması</h2>
        {isMe && (
          <button onClick={() => setOpen(true)} className="chip-off">
            {favorites.length ? "Düzenle" : "+ Favori ekle"}
          </button>
        )}
      </div>
      {favorites.length === 0 ? (
        <button onClick={() => setOpen(true)} className="w-full py-12 rounded-2xl border-2 border-dashed border-cizgi text-los hover:border-isik hover:text-isik transition">
          En sevdiğin 10 yapımı seç ve sırala
        </button>
      ) : (
        <ol className="grid grid-cols-5 sm:grid-cols-5 lg:grid-cols-10 gap-3">
          {favorites.map((m, i) => (
            <li key={mediaKey(m)}>
              <Link to={`/${m.media_type}/${m.id}`} className="group block relative" title={`${i + 1}. ${m.title}`}>
                <img
                  src={imageUrl(m.poster_path, "w342")}
                  alt={m.title}
                  loading="lazy"
                  className="w-full aspect-[2/3] rounded-lg object-cover bg-cizgi transition group-hover:-translate-y-1 group-hover:shadow-2xl"
                />
                <span className="absolute -bottom-2 -left-1 font-afis font-black text-3xl text-isik drop-shadow-[0_2px_4px_rgba(0,0,0,.9)]">
                  {i + 1}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title="Favori sıralaman" wide>
        <FavoritesEditor profile={profile} onClose={() => setOpen(false)} />
      </Dialog>
    </section>
  );
}

function Watchlist({ profile, isMe }) {
  const { user } = useAuth();
  const { items: library } = useLibrary();
  const mine = library.filter((i) => i.status === "İzlenecek");
  const theirs = useAsync(() => (isMe ? null : getWatchlist(profile.id)), [profile.id, isMe]);
  const items = isMe ? mine : theirs.data ?? [];
  const myKeys = new Set(mine.map(mediaKey));
  const shared = !isMe && user ? items.filter((m) => myKeys.has(mediaKey(m))) : [];

  if (!isMe && theirs.loading) return <div className="skeleton h-48 rounded-2xl" />;
  if (!isMe && (theirs.error || !profile.watchlistPublic)) {
    return <p className="text-los">{profile.displayName || profile.username} izleme listesini gizli tutuyor.</p>;
  }
  const grid = (list) => (
    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-3">
      {list.map((m) => (
        <Link key={mediaKey(m)} to={`/${m.media_type}/${m.id}`} className="group space-y-1" title={m.title}>
          <div className="rounded-lg overflow-hidden group-hover:-translate-y-1 transition"><Poster path={m.poster_path} title={m.title} /></div>
          <p className="text-[11px] font-bold line-clamp-1 group-hover:text-isik">{m.title}</p>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="space-y-10">
      {isMe && (
        <p className="text-sm text-los">
          {profile.watchlistPublic
            ? "İzleme listen profilinde herkese açık."
            : "İzleme listeni sadece sen görüyorsun."}{" "}
          <Link to="/ayarlar" className="text-isik font-bold">Ayarlardan değiştir</Link>
        </p>
      )}
      {shared.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-3xl">İkinizin de izlemek istedikleri ({shared.length})</h2>
            <RandomPick items={shared} label="🎲 Birlikte ne izleyelim?" />
          </div>
          {grid(shared)}
        </section>
      )}
      <section className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-3xl">İzleme listesi ({items.length})</h2>
          <RandomPick items={items} />
        </div>
        {items.length ? grid(items) : <p className="text-los">İzleme listesi boş.</p>}
      </section>
    </div>
  );
}

function BlockButton({ target }) {
  const { user } = useAuth();
  const { blocked } = useProfile();
  const showToast = useToast();
  const [asking, setAsking] = useState(false);
  if (!user || user.uid === target.id) return null;
  const isBlocked = blocked.has(target.id);
  const run = async () => {
    try {
      if (isBlocked) {
        await unblock(user.uid, target.id);
        showToast("Engel kaldırıldı.");
      } else {
        await block(user.uid, target);
        showToast(`${target.displayName || target.username} engellendi.`);
      }
    } catch (error) {
      console.error(error);
      showToast("İşlem yapılamadı.", { type: "error" });
    }
    setAsking(false);
  };
  return (
    <>
      <button onClick={() => (isBlocked ? run() : setAsking(true))} className="text-xs text-los hover:text-kadife">
        {isBlocked ? "Engeli kaldır" : "Engelle"}
      </button>
      <Dialog open={asking} onClose={() => setAsking(false)} title="Engellensin mi?">
        <p className="text-los text-sm">
          {target.displayName || target.username} artık seni takip edemez, incelemelerine ve listelerine yorum yapamaz.
          Onun yorumlarını ve incelemelerini görmezsin. Karşılıklı takipler kalkar. Engellediğini kendisine bildirmeyiz.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setAsking(false)} className="btn-cam flex-1" autoFocus>Vazgeç</button>
          <button onClick={run} className="btn flex-1 bg-kadife text-white">Engelle</button>
        </div>
      </Dialog>
    </>
  );
}

function Diary({ logs, isMe, onEdit }) {
  const [view, setView] = useState("liste");
  if (!logs.length) return <p className="text-los">Günlük henüz boş.</p>;
  const toggle = (
    <div className="flex gap-2">
      {[["liste", "Liste"], ["takvim", "Takvim"]].map(([v, l]) => (
        <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={view === v ? "chip-on" : "chip-off"}>{l}</button>
      ))}
    </div>
  );
  if (view === "takvim") {
    return (
      <div className="space-y-6">
        {toggle}
        <DiaryCalendar logs={logs} />
      </div>
    );
  }
  const groups = [];
  logs.forEach((log) => {
    const month = log.watchedOn?.slice(0, 7) ?? "";
    const last = groups[groups.length - 1];
    if (last?.month === month) last.logs.push(log);
    else groups.push({ month, logs: [log] });
  });

  return (
    <div className="space-y-8">
      {toggle}
      {groups.map(({ month, logs: monthLogs }) => {
        const [y, m] = month.split("-").map(Number);
        return (
          <section key={month} className="space-y-2">
            <h3 className="font-afis text-2xl font-extrabold text-isik">{MONTHS[m - 1]} {y}</h3>
            <ul className="divide-y divide-cizgi bg-koltuk/60 rounded-2xl">
              {monthLogs.map((log) => (
                <li key={log.id} className="flex items-center gap-3 sm:gap-4 p-3">
                  <span className="font-afis text-3xl font-black w-10 text-center text-los tabular-nums">
                    {Number(log.watchedOn.slice(8))}
                  </span>
                  <Link to={`/${log.media.media_type}/${log.media.id}`} className="shrink-0">
                    <img src={imageUrl(log.poster || log.media.poster_path, "w92")} alt="" className="w-9 rounded aspect-[2/3] object-cover bg-cizgi" />
                  </Link>
                  <Link to={`/${log.media.media_type}/${log.media.id}`} className="flex-1 min-w-0 font-bold truncate hover:text-isik">
                    {log.media.title} <span className="text-los font-normal text-sm">{log.media.year}</span>
                  </Link>
                  <span className="flex items-center gap-3 shrink-0 text-sm">
                    {log.rewatch && <span className="text-los" title="Tekrar izledi">↻</span>}
                    {log.liked && <span className="text-kadife">♥</span>}
                    {log.review && (
                      <Link to={`/inceleme/${log.id}`} className="text-los hover:text-perde" title="İncelemeyi oku">≡</Link>
                    )}
                    <RatingBadge value={log.rating} className="text-xl w-12 justify-end" />
                    {isMe && (
                      <button onClick={() => onEdit(log)} className="text-xs font-bold text-los hover:text-perde">
                        Düzenle
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function PeopleList({ uids }) {
  const { data, loading } = useAsync(
    async () => (await Promise.all(uids.slice(0, 60).map(getProfile))).filter(Boolean),
    [uids.join(",")],
  );
  if (loading) return <div className="skeleton h-20 rounded-xl" />;
  if (!data?.length) return <p className="text-los text-sm">Kimse yok.</p>;
  return (
    <ul className="grid sm:grid-cols-2 gap-3">
      {data.map((p) => (
        <li key={p.id}>
          <Link to={`/u/${p.username}`} className="flex items-center gap-3 p-3 rounded-xl bg-koltuk/60 hover:bg-koltuk transition">
            <Avatar person={p} link={false} />
            <span className="min-w-0">
              <span className="block font-bold truncate">{p.displayName || p.username}</span>
              <span className="text-xs text-los">@{p.username}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Profile() {
  const { username } = useParams();
  const { user } = useAuth();
  const { profile: myProfile } = useProfile();
  const [params, setParams] = useSearchParams();
  const tab = TABS[params.get("sekme")] ? params.get("sekme") : "profil";
  const [editing, setEditing] = useState(null);

  const { data: person, loading } = useAsync(() => getProfileByUsername(username), [username]);
  // Kendi profilindeyken favori değişiklikleri anında görünsün
  const profile = myProfile && person && myProfile.id === person.id ? myProfile : person;
  const pid = profile?.id;
  const logsState = useAsync(() => (pid ? getUserLogs(pid) : []), [pid]);
  const lists = useAsync(() => (pid ? getPublicLists(pid) : []), [pid]);
  const network = useAsync(
    async () => (pid ? { following: await getFollowing(pid), followers: await getFollowers(pid) } : null),
    [pid],
  );

  if (loading) {
    return (
      <div className="wrap pt-32 space-y-6" role="status" aria-label="Yükleniyor">
        <div className="skeleton h-28 rounded-2xl" />
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    );
  }
  if (!profile) {
    return (
      <div className="wrap pt-40 text-center space-y-4">
        <h1 className="text-5xl">Kullanıcı bulunamadı</h1>
        <Link to="/uyeler" className="btn-isik">Üyeleri ara</Link>
      </div>
    );
  }

  const isMe = user?.uid === profile.id;
  const logs = logsState.data ?? [];
  const year = new Date().getFullYear();
  const thisYear = logs.filter((l) => l.watchedOn?.startsWith(String(year))).length;
  const reviews = logs.filter((l) => l.review);
  const stats = [
    { label: "İzlenen", value: logs.length, tab: "gunluk" },
    { label: `${year}'da`, value: thisYear, to: `/u/${profile.username}/yil/${year}` },
    { label: "Liste", value: lists.data?.length ?? "–", tab: "listeler" },
    { label: "Takip", value: network.data?.following.length ?? "–", tab: "takip" },
    { label: "Takipçi", value: network.data?.followers.length ?? "–", tab: "takip" },
  ];
  const closeEdit = (changed) => {
    setEditing(null);
    if (changed) logsState.reload();
  };

  return (
    <div className="relative">
      {profile.backdrop && (
        <div className="absolute inset-x-0 top-0 h-[55svh] -z-0 pointer-events-none" aria-hidden="true">
          <img src={imageUrl(profile.backdrop, "w1280")} alt="" className="w-full h-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-t from-salon via-salon/70 to-salon/20" />
        </div>
      )}
    <div className="wrap relative pt-28 sm:pt-36 pb-16 space-y-10">
      <header className="rise flex flex-col sm:flex-row sm:items-center gap-6">
        <Avatar person={profile} size="w-24 h-24 sm:w-28 sm:h-28" link={false} ring />
        <div className="flex-1 min-w-0 space-y-2">
          <h1 className="text-5xl sm:text-6xl break-words">{profile.displayName || profile.username}</h1>
          <p className="text-los">@{profile.username}</p>
          {profile.bio && <p className="text-perde/85 max-w-xl whitespace-pre-line">{profile.bio}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <FollowButton target={profile} />
          {isMe && <Link to="/ayarlar" className="btn-cam">Profili düzenle</Link>}
          <ShareButton
            title={`${profile.displayName || profile.username} · myIMDB`}
            text={`${profile.displayName || profile.username} myIMDB'de ne izliyor?`}
            url={`${window.location.origin}/u/${profile.username}`}
            className="btn-cam"
          />
          <span className="flex items-center gap-3 w-full sm:w-auto">
            <BlockButton target={profile} />
            {user && !isMe && <ReportButton kind="profile" id={profile.id} path={`profiles/${profile.id}`} />}
          </span>
        </div>
      </header>

      <dl className="grid grid-cols-5 gap-2 bg-koltuk/70 rounded-2xl p-3 sm:p-4">
        {stats.map((s) => {
          const inner = (
            <>
              <dd className="font-afis text-3xl sm:text-4xl font-extrabold text-isik tabular-nums">{s.value}</dd>
              <dt className="text-[11px] sm:text-sm text-los">{s.label}</dt>
            </>
          );
          return (
            <div key={s.label} className="text-center flex flex-col-reverse">
              {s.to ? (
                <Link to={s.to} className="flex flex-col-reverse hover:opacity-80">{inner}</Link>
              ) : (
                <button onClick={() => setParams({ sekme: s.tab })} className="flex flex-col-reverse hover:opacity-80">
                  {inner}
                </button>
              )}
            </div>
          );
        })}
      </dl>

      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Profil bölümleri">
        {Object.entries(TABS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setParams(key === "profil" ? {} : { sekme: key })}
            aria-pressed={tab === key}
            className={tab === key ? "chip-on" : "chip-off"}
          >
            {label}
          </button>
        ))}
        <Link to={`/u/${profile.username}/yil/${year}`} className="chip-off whitespace-nowrap">✨ {year} özeti</Link>
        <Link to={`/u/${profile.username}/istatistik`} className="chip-off whitespace-nowrap">📊 İstatistikler</Link>
      </nav>

      {tab === "profil" && (
        <div className="space-y-14">
          <Favorites profile={profile} isMe={isMe} />
          {logs.length > 0 && (
            <section className="space-y-5">
              <h2 className="text-4xl">Son izledikleri</h2>
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3">
                {logs.slice(0, 8).map((log) => (
                  <Link key={log.id} to={`/${log.media.media_type}/${log.media.id}`} className="group space-y-1" title={`${log.media.title} · ${formatDay(log.watchedOn)}`}>
                    <img src={imageUrl(log.media.poster_path, "w185")} alt={log.media.title} loading="lazy" className="w-full aspect-[2/3] rounded-lg object-cover bg-cizgi group-hover:-translate-y-1 transition" />
                    <div className="flex items-center justify-between text-xs">
                      <RatingBadge value={log.rating} className="text-base" />
                      {log.liked && <span className="text-kadife">♥</span>}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {reviews.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-4xl">Son incelemeler</h2>
              {reviews.slice(0, 3).map((log) => <LogCard key={log.id} log={log} showAuthor={false} />)}
            </section>
          )}
          {lists.data?.length > 0 && (
            <section className="space-y-6">
              <h2 className="text-4xl">Listeleri</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
                {lists.data.slice(0, 4).map((l) => <ListCard key={l.id} list={l} />)}
              </div>
            </section>
          )}
          {!logs.length && !profile.favorites?.length && (
            <p className="text-los text-center py-10">
              {isMe ? "Bir filmin sayfasında \"İzledim\" diyerek günlüğüne ilk kaydı ekle." : "Henüz bir hareket yok."}
            </p>
          )}
        </div>
      )}

      {tab === "gunluk" && <Diary logs={logs} isMe={isMe} onEdit={setEditing} />}

      {tab === "incelemeler" &&
        (reviews.length ? (
          <div>{reviews.map((log) => <LogCard key={log.id} log={log} showAuthor={false} />)}</div>
        ) : (
          <p className="text-los">Henüz inceleme yok.</p>
        ))}

      {tab === "listeler" &&
        (lists.data?.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {lists.data.map((l) => <ListCard key={l.id} list={l} />)}
          </div>
        ) : (
          <p className="text-los">Herkese açık liste yok.</p>
        ))}

      {tab === "izlenecek" && <Watchlist profile={profile} isMe={isMe} />}

      {tab === "takip" && network.data && (
        <div className="grid md:grid-cols-2 gap-10">
          <section className="space-y-4">
            <h2 className="text-3xl">Takip ettikleri ({network.data.following.length})</h2>
            <PeopleList uids={network.data.following} />
          </section>
          <section className="space-y-4">
            <h2 className="text-3xl">Takipçileri ({network.data.followers.length})</h2>
            <PeopleList uids={network.data.followers} />
          </section>
        </div>
      )}

      {editing && (
        <LogDialog open onClose={closeEdit} media={editing.media} existing={editing} />
      )}
    </div>
    </div>
  );
}
