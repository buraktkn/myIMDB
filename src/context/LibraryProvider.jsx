import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  addItem,
  mediaKey,
  removeItem,
  restoreItem,
  subscribeLibrary,
  updateItem,
} from "../services/library";
import { LibraryContext, useAuth, useToast } from "./contexts";

const EMPTY = [];

export default function LibraryProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();
  const [state, setState] = useState({});
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    return subscribeLibrary(
      uid,
      (items) => setState({ uid, items }),
      (error) => {
        console.error("Kütüphane okunamadı:", error);
        setState({ uid, error });
      },
    );
  }, [uid]);

  // Başka bir kullanıcıdan kalan veriyi asla gösterme
  const current = uid && state.uid === uid ? state : {};
  const items = current.items ?? EMPTY;

  const run = async (action, errorMessage) => {
    try {
      return await action();
    } catch (error) {
      console.error(errorMessage, error);
      showToast(errorMessage, { type: "error" });
    }
  };

  const find = (media) =>
    items.find((item) => mediaKey(item) === mediaKey(media));

  const add = async (media) => {
    if (!uid) {
      showToast("Listeye eklemek için giriş yapmalısın.", {
        action: { label: "Giriş Yap", onClick: () => navigate("/login") },
      });
      return;
    }
    if (find(media)) return;
    const added = await run(
      () => addItem(uid, media),
      "İçerik eklenirken bir sorun oluştu.",
    );
    if (added) showToast(`"${media.title}" kütüphanene eklendi.`);
  };

  const update = (item, changes) =>
    run(async () => {
      await updateItem(uid, item.docId, changes);
      return true;
    }, "Değişiklik kaydedilemedi.");

  const remove = (item) =>
    run(async () => {
      await removeItem(uid, item.docId);
      showToast(`"${item.title}" listenden kaldırıldı.`, {
        action: {
          label: "Geri Al",
          onClick: () =>
            run(() => restoreItem(uid, item), "İçerik geri alınamadı."),
        },
      });
    }, "İçerik silinirken bir hata oluştu.");

  return (
    <LibraryContext.Provider
      value={{
        items,
        error: current.error,
        loading:
          authLoading || Boolean(uid && !current.items && !current.error),
        find,
        add,
        update,
        remove,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}
