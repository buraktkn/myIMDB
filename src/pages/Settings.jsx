import { useNavigate } from "react-router-dom";
import { useProfile } from "../context/contexts";
import ProfileForm from "../components/social/ProfileForm";
import ProfileGate from "../components/social/ProfileGate";

function Editor() {
  const { profile } = useProfile();
  const navigate = useNavigate();
  return <ProfileForm profile={profile} onSaved={(name) => navigate(`/u/${name}`)} />;
}

export default function Settings() {
  return (
    <div className="wrap pt-32 pb-16 max-w-lg space-y-8">
      <h1 className="rise text-6xl">Profil ayarları</h1>
      <ProfileGate reason="Profilini düzenlemek için">
        <div className="bg-koltuk rounded-2xl p-6 sm:p-8">
          <Editor />
        </div>
      </ProfileGate>
    </div>
  );
}
