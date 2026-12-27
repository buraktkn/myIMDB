import { Link } from "react-router-dom";
import { useAuth, useProfile } from "../../context/contexts";
import ProfileForm from "./ProfileForm";

// Sosyal özellikler için önce giriş, sonra kullanıcı adı gerekir.
export default function ProfileGate({ children, reason = "Bu özelliği kullanmak için" }) {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading } = useProfile();

  if (authLoading || (user && loading)) {
    return <div className="skeleton h-40 rounded-2xl" role="status" aria-label="Yükleniyor" />;
  }
  if (!user) {
    return (
      <div className="text-center bg-koltuk rounded-2xl p-8 space-y-4">
        <p className="text-lg font-bold">{reason} giriş yapmalısın.</p>
        <Link to="/login" className="btn-isik">Giriş Yap</Link>
      </div>
    );
  }
  if (!profile) {
    return (
      <div className="bg-koltuk rounded-2xl p-6 sm:p-8 space-y-4 max-w-lg mx-auto">
        <h2 className="text-3xl">Önce bir kullanıcı adı seç</h2>
        <p className="text-los text-sm">{reason} herkese açık bir profile ihtiyacın var.</p>
        <ProfileForm />
      </div>
    );
  }
  return children;
}
