import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useProfile, useToast } from "../../context/contexts";
import { addComment, deleteComment, subscribeComments } from "../../services/social";
import Avatar, { PersonName } from "../Avatar";
import { timeAgo } from "./format";
import RichText from "./RichText";
import ReportButton from "./ReportButton";

// ownerId: yorum silebilecek içerik sahibi
export default function Comments({ kind, id, ownerId, title = "" }) {
  const { user } = useAuth();
  const { profile, blocked } = useProfile();
  const showToast = useToast();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(
    () => subscribeComments(kind, id, setComments, (e) => console.error("Yorumlar okunamadı:", e)),
    [kind, id],
  );

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await addComment(kind, id, profile, text, { to: ownerId, title });
      setText("");
    } catch (error) {
      console.error("Yorum gönderilemedi:", error);
      showToast(
        blocked && error?.code === "permission-denied" ? "Bu içeriğe yorum yapamazsın." : "Yorum gönderilemedi.",
        { type: "error" },
      );
    }
    setSending(false);
  };

  const visible = comments.filter((c) => !blocked.has(c.uid));
  const removeComment = async (c) => {
    try {
      await deleteComment(kind, id, c.id);
      showToast("Yorum silindi.");
    } catch (error) {
      console.error(error);
      showToast("Yorum silinemedi.", { type: "error" });
    }
  };

  return (
    <section className="space-y-5">
      <h2 className="text-3xl">Yorumlar {visible.length > 0 && <span className="text-los">({visible.length})</span>}</h2>
      {visible.length === 0 && <p className="text-los text-sm">Henüz yorum yok. İlk yorumu sen yaz.</p>}
      <ul className="space-y-4">
        {visible.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar person={c} size="w-9 h-9" />
            <div className="flex-1 min-w-0 bg-salon/60 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2 text-sm">
                <PersonName person={c} />
                <span className="text-los text-xs">{timeAgo(c.createdAt)}</span>
                <span className="ml-auto flex items-center gap-3">
                  {user && c.uid !== user.uid && (
                    <ReportButton kind="comment" id={c.id} path={`${kind}/${id}/comments/${c.id}`} />
                  )}
                  {user && (c.uid === user.uid || ownerId === user.uid) && (
                    <button onClick={() => removeComment(c)} className="text-xs text-los hover:text-kadife">
                      Sil
                    </button>
                  )}
                </span>
              </div>
              <RichText text={c.text} className="text-sm mt-1" />
            </div>
          </li>
        ))}
      </ul>
      {profile ? (
        <form onSubmit={send} className="flex gap-3 items-start">
          <Avatar person={profile} size="w-9 h-9" link={false} />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Bir yorum yaz · @kullanıcıadı ile birini an"
            aria-label="Yorum"
            className="field flex-1 p-3 text-sm"
          />
          <button disabled={sending || !text.trim()} className="btn-isik !px-5 !py-2 text-sm">
            Gönder
          </button>
        </form>
      ) : (
        <p className="text-sm text-los">
          Yorum yapmak için{" "}
          <Link to={user ? "/ayarlar" : "/login"} className="text-isik font-bold">
            {user ? "profilini oluştur" : "giriş yap"}
          </Link>
          .
        </p>
      )}
    </section>
  );
}
