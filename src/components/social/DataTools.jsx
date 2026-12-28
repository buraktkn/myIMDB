import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, useLibrary, useProfile, useToast } from "../../context/contexts";
import { mediaKey } from "../../services/library";
import {
  deleteAccount,
  exportData,
  importEntries,
  matchEntries,
  mergeEntries,
  parseCsv,
  readExport,
  saveProfileFields,
} from "../../services/account";
import { unblock } from "../../services/social";
import { imageUrl } from "../../services/tmdb";
import Avatar from "../Avatar";
import Dialog from "../Dialog";
import MediaPicker from "./MediaPicker";
import PosterPicker from "./PosterPicker";

function Card({ title, children }) {
  return (
    <section className="bg-koltuk rounded-2xl p-6 sm:p-8 space-y-4">
      <h2 className="text-3xl">{title}</h2>
      {children}
    </section>
  );
}

export function Privacy() {
  const { profile } = useProfile();
  const showToast = useToast();
  const on = Boolean(profile.watchlistPublic);
  const toggle = async () => {
    try {
      await saveProfileFields(profile.id, { watchlistPublic: !on });
      showToast(!on ? "İzleme listen artık profilinde görünüyor." : "İzleme listen gizlendi.");
    } catch (error) {
      console.error(error);
      showToast("Ayar kaydedilemedi.", { type: "error" });
    }
  };
  return (
    <Card title="Gizlilik">
      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={on} onChange={toggle} className="accent-isik w-5 h-5 mt-0.5" />
        <span>
          <span className="font-bold block">İzleme listem profilimde herkese açık olsun</span>
          <span className="text-sm text-los">
            Sadece "İzlenecek" olarak işaretlediklerin görünür. Puanların, notların ve kütüphanenin geri kalanı gizli kalır.
            Arkadaşların ikinizin de izlemek istediklerini görebilir.
          </span>
        </span>
      </label>
    </Card>
  );
}

export function Backdrop() {
  const { profile } = useProfile();
  const showToast = useToast();
  const [media, setMedia] = useState(null);
  const save = async (backdrop) => {
    try {
      await saveProfileFields(profile.id, { backdrop: backdrop || "" });
      showToast(backdrop ? "Profil arka planın değişti." : "Arka plan kaldırıldı.");
      setMedia(null);
    } catch (error) {
      console.error(error);
      showToast("Kaydedilemedi.", { type: "error" });
    }
  };
  return (
    <Card title="Profil arka planı">
      {profile.backdrop && (
        <div className="relative rounded-xl overflow-hidden">
          <img src={imageUrl(profile.backdrop, "w780")} alt="" className="w-full aspect-[21/9] object-cover" />
          <button onClick={() => save("")} className="absolute top-2 right-2 chip-off bg-salon/80">Kaldır</button>
        </div>
      )}
      <p className="text-sm text-los">Bir film ya da dizi seç, sahnelerinden birini profilinin arkasına koy.</p>
      <MediaPicker onPick={setMedia} exclude={[]} />
      {media && (
        <div className="space-y-2">
          <p className="text-sm font-bold">{media.title} · bir sahne seç</p>
          <PosterPicker media={media} kind="backdrops" value={profile.backdrop} onChange={save} />
        </div>
      )}
    </Card>
  );
}

export function Blocked() {
  const { user } = useAuth();
  const { blockedList } = useProfile();
  return (
    <Card title="Engellediklerin">
      {blockedList.length === 0 ? (
        <p className="text-sm text-los">Kimseyi engellemedin. Bir kişiyi profilindeki "Engelle" bağlantısıyla engelleyebilirsin.</p>
      ) : (
        <ul className="space-y-2">
          {blockedList.map((b) => (
            <li key={b.id} className="flex items-center gap-3">
              <Avatar person={b} size="w-9 h-9" link={false} />
              <span className="flex-1 min-w-0 font-bold truncate">{b.displayName} <span className="text-los font-normal text-sm">@{b.username}</span></span>
              <button onClick={() => unblock(user.uid, b.blocked)} className="chip-off">Engeli kaldır</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function Import() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { items } = useLibrary();
  const showToast = useToast();
  const [state, setState] = useState({ step: "idle" });

  const onFiles = async (files) => {
    const groups = [];
    const sources = [];
    for (const f of files) {
      const { source, entries } = readExport(f.name, parseCsv(await f.text()));
      if (source) {
        sources.push(`${source} (${entries.length})`);
        groups.push(entries);
      }
    }
    const entries = mergeEntries(groups).slice(0, 3000);
    if (!entries.length) {
      showToast("Dosyada içe aktarılacak kayıt bulunamadı.", { type: "error" });
      return;
    }
    setState({ step: "matching", sources, done: 0, total: entries.length, matched: 0 });
    const result = await matchEntries(entries, (done, total, matched) =>
      setState((s) => ({ ...s, done, total, matched })),
    );
    setState({ step: "ready", sources, result });
  };

  const run = async () => {
    const result = state.result;
    setState((s) => ({ ...s, step: "importing", done: 0 }));
    try {
      const keys = new Set(items.map(mediaKey));
      const summary = await importEntries(profile, user.uid, result, keys, (done, total) =>
        setState((s) => ({ ...s, done, total })),
      );
      setState({ step: "done", summary });
    } catch (error) {
      console.error("İçe aktarma hatası:", error);
      showToast("İçe aktarma yarıda kaldı. Aktarılanlar kaydedildi.", { type: "error" });
      setState({ step: "idle" });
    }
  };

  const matched = state.result?.filter((e) => e.media) ?? [];
  const missing = state.result?.filter((e) => !e.media) ?? [];

  return (
    <Card title="İçe aktar">
      <p className="text-sm text-los">
        Letterboxd ya da IMDb'den indirdiğin CSV dosyalarını seç. Letterboxd: Ayarlar → Data → Export your data (zip'i açıp{" "}
        <code>diary.csv</code>, <code>reviews.csv</code>, <code>ratings.csv</code>, <code>watched.csv</code>, <code>watchlist.csv</code>).
        IMDb: Puanlarım ya da İzleme listem → Dışa aktar.
      </p>
      {state.step === "idle" && (
        <label className="btn-cam w-full cursor-pointer">
          CSV dosyalarını seç
          <input type="file" accept=".csv,text/csv" multiple className="sr-only" onChange={(e) => e.target.files.length && onFiles([...e.target.files])} />
        </label>
      )}
      {state.step === "matching" && (
        <p className="text-sm" role="status">
          Filmler eşleştiriliyor… {state.done}/{state.total} ({state.matched} bulundu)
        </p>
      )}
      {state.step === "ready" && (
        <div className="space-y-3">
          <p className="text-sm text-los">{state.sources.join(" · ")}</p>
          <p>
            <b className="text-isik">{matched.length}</b> kayıt eşleşti
            {missing.length > 0 && <span className="text-los">, {missing.length} kayıt bulunamadı</span>}.
          </p>
          <p className="text-sm text-los">
            {matched.filter((e) => e.kind === "log").length} izleme kaydı günlüğüne,{" "}
            {matched.filter((e) => e.kind === "watchlist").length} yapım izleme listene eklenecek. İncelemeler herkese açık olur.
          </p>
          {missing.length > 0 && (
            <details className="text-xs text-los">
              <summary className="cursor-pointer">Bulunamayanlar</summary>
              <p className="mt-2">{missing.slice(0, 100).map((e) => `${e.title} (${e.year})`).join(", ")}</p>
            </details>
          )}
          <div className="flex gap-3">
            <button onClick={() => setState({ step: "idle" })} className="btn-cam flex-1">Vazgeç</button>
            <button onClick={run} disabled={!matched.length} className="btn-isik flex-1">İçe aktar</button>
          </div>
        </div>
      )}
      {state.step === "importing" && (
        <p className="text-sm" role="status">Kaydediliyor… {state.done}/{state.total ?? "?"}</p>
      )}
      {state.step === "done" && (
        <div className="space-y-3">
          <p>
            ✓ <b>{state.summary.logs}</b> izleme kaydı ve <b>{state.summary.library}</b> kütüphane yapımı aktarıldı.
          </p>
          <button onClick={() => setState({ step: "idle" })} className="chip-off">Başka dosya aktar</button>
        </div>
      )}
    </Card>
  );
}

export function Export() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const showToast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await exportData(profile, user.uid);
    } catch (error) {
      console.error(error);
      showToast("Veriler indirilemedi.", { type: "error" });
    }
    setBusy(false);
  };
  return (
    <Card title="Verilerini indir">
      <p className="text-sm text-los">Profilin, kütüphanen, günlüğün, incelemelerin ve listelerin bir JSON dosyası ile iki CSV dosyası olarak iner.</p>
      <button onClick={run} disabled={busy} className="btn-cam w-full">{busy ? "Hazırlanıyor..." : "Verilerimi indir"}</button>
    </Card>
  );
}

export function DeleteAccount() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const showToast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [step, setStep] = useState("");
  const word = profile?.username ?? "sil";

  const run = async () => {
    try {
      await deleteAccount(profile, user.uid, setStep);
      navigate("/", { replace: true });
      showToast("Hesabın ve verilerin silindi.");
    } catch (error) {
      console.error("Hesap silinemedi:", error);
      showToast(
        error?.code === "auth/popup-closed-by-user" ? "Silme işlemi iptal edildi." : "Hesap tamamen silinemedi. Tekrar dene.",
        { type: "error" },
      );
      setStep("");
    }
  };

  return (
    <Card title="Hesabı sil">
      <p className="text-sm text-los">
        Profilin, günlüğün, incelemelerin, yorumların, beğenilerin, listelerin ve kütüphanen kalıcı olarak silinir. Ortak listelerden çıkarılırsın.
        Bu işlem geri alınamaz; istersen önce verilerini indir.
      </p>
      <button onClick={() => setOpen(true)} className="btn-cam w-full text-kadife">Hesabımı sil</button>
      <Dialog open={open} onClose={() => !step && setOpen(false)} title="Hesabın silinsin mi?">
        {step ? (
          <p role="status">Siliniyor: {step}…</p>
        ) : (
          <>
            <p className="text-sm text-los">
              Onaylamak için kullanıcı adını yaz: <b className="text-perde">{word}</b>. Ardından Google hesabınla bir kez daha giriş yapman istenecek.
            </p>
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="field w-full px-3 py-3" aria-label="Kullanıcı adı" autoComplete="off" />
            <div className="flex gap-3">
              <button onClick={() => setOpen(false)} className="btn-cam flex-1" autoFocus>Vazgeç</button>
              <button onClick={run} disabled={confirm.trim().toLowerCase() !== word} className="btn flex-1 bg-kadife text-white disabled:opacity-40">
                Kalıcı olarak sil
              </button>
            </div>
          </>
        )}
      </Dialog>
    </Card>
  );
}
