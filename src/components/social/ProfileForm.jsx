import { useState } from "react";
import { useAuth, useToast } from "../../context/contexts";
import { isUsernameFree, saveProfile, suggestUsername, USERNAME_RULE } from "../../services/social";
import Avatar from "../Avatar";

// İlk kurulumda ve ayarlarda kullanılır.
export default function ProfileForm({ profile, onSaved }) {
  const { user } = useAuth();
  const showToast = useToast();
  const [username, setUsername] = useState(
    profile?.username ?? suggestUsername(user?.displayName || user?.email?.split("@")[0]),
  );
  const [displayName, setDisplayName] = useState(profile?.displayName ?? user?.displayName ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const name = username.trim().toLowerCase();
    if (!USERNAME_RULE.test(name)) {
      setProblem("3–20 karakter; küçük harf, rakam, nokta ve alt çizgi kullanabilirsin.");
      return;
    }
    setSaving(true);
    setProblem("");
    try {
      if (name !== profile?.username && !(await isUsernameFree(name))) {
        setProblem("Bu kullanıcı adı alınmış, başka bir tane dene.");
        setSaving(false);
        return;
      }
      await saveProfile(user.uid, profile, {
        username: name,
        displayName: displayName.trim().slice(0, 60),
        bio: bio.trim().slice(0, 300),
        photoURL: profile?.photoURL ?? user.photoURL ?? null,
      });
      showToast(profile ? "Profilin güncellendi." : "Profilin hazır!");
      onSaved?.(name);
    } catch (error) {
      console.error("Profil kaydedilemedi:", error);
      showToast("Profil kaydedilemedi. Biraz sonra tekrar dene.", { type: "error" });
    }
    setSaving(false);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar person={{ photoURL: user?.photoURL, displayName }} size="w-16 h-16" link={false} />
        <p className="text-sm text-los">Fotoğrafın Google hesabından gelir. Profilin herkese açıktır.</p>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-bold">Kullanıcı adı</span>
        <div className="flex items-center field px-3">
          <span className="text-los">@</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            maxLength={20}
            required
            className="bg-transparent flex-1 py-3 px-1 focus:outline-none"
          />
        </div>
        <span className="text-xs text-los">Profil adresin: myimdb.com.tr/u/{username || "..."}</span>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-bold">Görünen ad</span>
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={60}
          className="field w-full px-3 py-3"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-bold">Hakkımda</span>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="Hangi filmler seni anlatır?"
          className="field w-full p-3 text-sm"
        />
      </label>
      {problem && <p className="text-sm text-kadife font-semibold" role="alert">{problem}</p>}
      <button disabled={saving} className="btn-isik w-full">
        {saving ? "Kaydediliyor..." : profile ? "Kaydet" : "Profilimi Oluştur"}
      </button>
    </form>
  );
}
