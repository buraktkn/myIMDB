import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, useProfile, useToast } from "../../context/contexts";
import { hasLiked, setLike } from "../../services/social";

// kind: "logs" ya da "lists"
// ownerId ve title: beğenince içerik sahibine bildirim gider
export default function LikeButton({ kind, id, count = 0, className = "", ownerId, title }) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const showToast = useToast();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  // Sayaç dışarıdan yenilenirse yerel değişiklik sıfırlanır
  const [local, setLocal] = useState({ base: count, delta: 0 });
  const [busy, setBusy] = useState(false);
  if (local.base !== count) setLocal({ base: count, delta: 0 });
  const total = count + local.delta;
  const setTotal = (fn) => setLocal((l) => ({ ...l, delta: fn(l.base + l.delta) - l.base }));
  useEffect(() => {
    if (!user) return;
    let alive = true;
    hasLiked(kind, id, user.uid).then((v) => alive && setLiked(v)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [kind, id, user]);

  const toggle = async () => {
    if (!user) {
      showToast("Beğenmek için giriş yapmalısın.", {
        action: { label: "Giriş Yap", onClick: () => navigate("/login") },
      });
      return;
    }
    const next = !liked;
    setBusy(true);
    setLiked(next);
    setTotal((t) => t + (next ? 1 : -1));
    try {
      await setLike(kind, id, user.uid, next, { profile, to: ownerId, title });
    } catch (error) {
      console.error("Beğeni kaydedilemedi:", error);
      setLiked(!next);
      setTotal((t) => t - (next ? 1 : -1));
      showToast("Beğeni kaydedilemedi.", { type: "error" });
    }
    setBusy(false);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={liked}
      className={`inline-flex items-center gap-1.5 text-sm font-bold transition ${
        liked ? "text-kadife" : "text-los hover:text-perde"
      } ${className}`}
    >
      <span className={liked ? "pop" : ""} aria-hidden="true">{liked ? "♥" : "♡"}</span>
      {total > 0 ? total : ""}
      <span className="sr-only">{liked ? "Beğeniyi geri al" : "Beğen"}</span>
    </button>
  );
}
