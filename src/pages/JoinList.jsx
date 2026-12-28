import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { useProfile, useToast } from "../context/contexts";
import { getInvite, joinList, notifyJoined } from "../services/social";
import ProfileGate from "../components/social/ProfileGate";

function Join({ id, code, invite }) {
  const { profile } = useProfile();
  const showToast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const join = async () => {
    setBusy(true);
    try {
      await joinList(id, code, profile);
      notifyJoined(profile, id).catch(() => {});
      showToast(`"${invite.title}" listesine katıldın.`);
      navigate(`/liste/${id}`, { replace: true });
    } catch (error) {
      console.error(error);
      // Zaten ortaksa kurala takılır; listeye götür
      navigate(`/liste/${id}`, { replace: true });
    }
    setBusy(false);
  };

  return (
    <button onClick={join} disabled={busy} className="btn-isik w-full">
      {busy ? "Katılıyor..." : "Listeye Katıl"}
    </button>
  );
}

export default function JoinList() {
  const { id, code } = useParams();
  const { data: invite, loading } = useAsync(() => getInvite(id, code), [id, code]);

  return (
    <div className="wrap pt-36 pb-16 max-w-lg mx-auto text-center space-y-6">
      {loading ? (
        <div className="skeleton h-40 rounded-2xl" />
      ) : !invite ? (
        <>
          <h1 className="text-5xl">Davet geçersiz</h1>
          <p className="text-los">Bağlantı yanlış ya da davet kaldırılmış olabilir.</p>
          <Link to="/listeler" className="btn-isik">Listelere git</Link>
        </>
      ) : (
        <>
          <p className="text-los">{invite.from} seni ortak bir listeye davet etti</p>
          <h1 className="text-5xl sm:text-6xl break-words">{invite.title}</h1>
          <p className="text-perde/80 text-sm">Katılınca listeye film ve dizi ekleyip sırasını birlikte değiştirebilirsiniz.</p>
          <ProfileGate reason="Listeye katılmak için">
            <Join id={id} code={code} invite={invite} />
          </ProfileGate>
        </>
      )}
    </div>
  );
}
