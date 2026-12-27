import { useState } from "react";
import { Link } from "react-router-dom";
import { useAsync } from "../../hooks/useAsync";
import { useProfile, useToast } from "../../context/contexts";
import { mediaKey } from "../../services/library";
import { createList, getMyLists, listItem, saveListItems } from "../../services/social";
import Dialog from "../Dialog";
import ProfileGate from "./ProfileGate";

function Picker({ media }) {
  const { profile } = useProfile();
  const showToast = useToast();
  const { data: lists, loading, setData } = useAsync(() => getMyLists(profile.id), [profile.id]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(null);
  const key = mediaKey(media);

  const toggle = async (list) => {
    setBusy(list.id);
    const inside = list.items.some((i) => i.key === key);
    const items = inside
      ? list.items.filter((i) => i.key !== key)
      : [...list.items, listItem(media, profile.id)];
    try {
      await saveListItems(list.id, items);
      setData(lists.map((l) => (l.id === list.id ? { ...l, items } : l)));
      showToast(inside ? `"${list.title}" listesinden çıkarıldı.` : `"${list.title}" listesine eklendi.`);
    } catch (error) {
      console.error(error);
      showToast("Liste güncellenemedi.", { type: "error" });
    }
    setBusy(null);
  };

  const create = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy("new");
    try {
      const items = [listItem(media, profile.id)];
      const id = await createList(profile, { title, visibility: "public", ranked: false, items });
      setData([{ id, title: title.trim(), items, visibility: "public" }, ...(lists ?? [])]);
      setTitle("");
      showToast(`"${title.trim()}" listesi oluşturuldu.`);
    } catch (error) {
      console.error(error);
      showToast("Liste oluşturulamadı.", { type: "error" });
    }
    setBusy(null);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={create} className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          placeholder="Yeni liste adı"
          aria-label="Yeni liste adı"
          className="field flex-1 px-3 py-2.5"
        />
        <button disabled={busy === "new" || !title.trim()} className="btn-isik !px-5 !py-2 text-sm">
          Oluştur
        </button>
      </form>
      {loading && <div className="skeleton h-24 rounded-xl" />}
      {lists?.length === 0 && <p className="text-sm text-los">Henüz listen yok; yukarıdan ilkini oluştur.</p>}
      <ul className="space-y-2 max-h-80 overflow-y-auto">
        {lists?.map((list) => {
          const inside = list.items.some((i) => i.key === key);
          return (
            <li key={list.id}>
              <button
                onClick={() => toggle(list)}
                disabled={busy === list.id}
                aria-pressed={inside}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${
                  inside ? "border-isik bg-isik/10" : "border-cizgi hover:border-los"
                }`}
              >
                <span className={`w-6 h-6 rounded-md grid place-items-center text-sm font-bold ${inside ? "bg-isik text-salon" : "bg-cizgi"}`}>
                  {inside ? "✓" : ""}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold truncate">{list.title}</span>
                  <span className="text-xs text-los">{list.items.length} yapım</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <Link to="/listeler" className="block text-center text-sm font-bold text-isik">Listelerimi yönet →</Link>
    </div>
  );
}

export default function AddToListDialog({ open, onClose, media }) {
  return (
    <Dialog open={open} onClose={onClose} title="Listeye ekle">
      <ProfileGate reason="Liste oluşturmak için">
        <Picker media={media} />
      </ProfileGate>
    </Dialog>
  );
}
