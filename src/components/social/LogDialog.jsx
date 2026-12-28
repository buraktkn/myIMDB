import { useState } from "react";
import { useAuth, useProfile, useToast } from "../../context/contexts";
import { markWatched } from "../../services/library";
import { createLog, deleteLog, today, updateLog } from "../../services/social";
import Dialog from "../Dialog";
import StarRating from "../StarRating";
import ProfileGate from "./ProfileGate";
import TagInput from "./TagInput";
import PosterPicker from "./PosterPicker";

// existing: düzenlenen kayıt; yoksa yeni kayıt açılır
function LogForm({ media, existing, onDone }) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const showToast = useToast();
  const [entry, setEntry] = useState({
    watchedOn: existing?.watchedOn ?? today(),
    rating: existing?.rating ?? 0,
    liked: existing?.liked ?? false,
    rewatch: existing?.rewatch ?? false,
    review: existing?.review ?? "",
    spoiler: existing?.spoiler ?? false,
    tags: existing?.tags ?? [],
    poster: existing?.poster ?? null,
  });
  const [pickPoster, setPickPoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (changes) => setEntry((e) => ({ ...e, ...changes }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (existing) await updateLog(existing.id, entry);
      else await createLog(profile, media, entry);
      await markWatched(user.uid, media, entry.rating).catch(() => {});
      showToast(existing ? "Kayıt güncellendi." : `"${media.title}" günlüğüne eklendi.`);
      onDone(true);
    } catch (error) {
      console.error("Günlük kaydı yazılamadı:", error);
      showToast("Kaydedilemedi. Biraz sonra tekrar dene.", { type: "error" });
    }
    setSaving(false);
  };

  const remove = async () => {
    setSaving(true);
    try {
      await deleteLog(existing.id);
      showToast("Kayıt silindi.");
      onDone(true);
    } catch (error) {
      console.error(error);
      showToast("Kayıt silinemedi.", { type: "error" });
    }
    setSaving(false);
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="space-y-1.5">
          <span className="text-sm font-bold block">İzlediğim gün</span>
          <input
            type="date"
            value={entry.watchedOn}
            max={today()}
            required
            onChange={(e) => set({ watchedOn: e.target.value })}
            className="field w-full px-3 py-2.5 [color-scheme:dark]"
          />
        </label>
        <div className="flex items-end gap-5 pb-1">
          <button
            type="button"
            onClick={() => set({ liked: !entry.liked })}
            aria-pressed={entry.liked}
            className={`text-sm font-bold flex items-center gap-1.5 ${entry.liked ? "text-kadife" : "text-los hover:text-perde"}`}
          >
            <span className="text-2xl leading-none">{entry.liked ? "♥" : "♡"}</span> Sevdim
          </button>
          <label className="text-sm font-bold flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={entry.rewatch}
              onChange={(e) => set({ rewatch: e.target.checked })}
              className="accent-isik w-4 h-4"
            />
            Tekrar izledim
          </label>
        </div>
      </div>
      <div className="space-y-1.5">
        <span className="text-sm font-bold block">Puanım</span>
        <StarRating value={entry.rating} onChange={(rating) => set({ rating })} />
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-bold">İncelemem <span className="text-los font-normal">(isteğe bağlı, herkese açık)</span></span>
        <textarea
          rows={5}
          maxLength={5000}
          value={entry.review}
          onChange={(e) => set({ review: e.target.value })}
          placeholder="Ne düşündün?"
          className="field w-full p-3 text-sm"
        />
      </label>
      {entry.review.trim() && (
        <label className="text-sm flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={entry.spoiler}
            onChange={(e) => set({ spoiler: e.target.checked })}
            className="accent-isik w-4 h-4"
          />
          Sürpriz bozan (spoiler) içeriyor
        </label>
      )}
      <TagInput value={entry.tags} onChange={(tags) => set({ tags })} />
      <div className="space-y-2">
        <button type="button" onClick={() => setPickPoster((v) => !v)} className="text-sm font-bold text-los hover:text-perde">
          {pickPoster ? "▾" : "▸"} Afişi değiştir {entry.poster && <span className="text-isik">· özel afiş seçildi</span>}
        </button>
        {pickPoster && <PosterPicker media={media} value={entry.poster} onChange={(poster) => set({ poster })} />}
      </div>
      <div className="flex gap-3">
        {existing && (
          <button type="button" onClick={remove} disabled={saving} className="btn-cam text-kadife">
            Sil
          </button>
        )}
        <button disabled={saving} className="btn-isik flex-1">
          {saving ? "Kaydediliyor..." : existing ? "Güncelle" : "Günlüğe Ekle"}
        </button>
      </div>
    </form>
  );
}

export default function LogDialog({ open, onClose, media, existing }) {
  return (
    <Dialog open={open} onClose={() => onClose(false)} title={existing ? "Kaydı düzenle" : `${media?.title ?? ""}`}>
      <ProfileGate reason="Günlük tutmak için">
        <LogForm media={media} existing={existing} onDone={onClose} />
      </ProfileGate>
    </Dialog>
  );
}
