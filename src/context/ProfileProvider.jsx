import { useEffect, useState } from "react";
import { subscribeProfile } from "../services/social";
import { ProfileContext, useAuth } from "./contexts";

// Giriş yapan kullanıcının herkese açık profili. null: henüz kullanıcı adı seçmemiş.
export default function ProfileProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState({});
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    return subscribeProfile(
      uid,
      (profile) => setState({ uid, profile }),
      (error) => {
        console.error("Profil okunamadı:", error);
        setState({ uid, profile: null, error });
      },
    );
  }, [uid]);

  const current = uid && state.uid === uid ? state : {};
  const loading = authLoading || Boolean(uid && !("profile" in current));

  return (
    <ProfileContext.Provider value={{ profile: current.profile ?? null, loading, error: current.error }}>
      {children}
    </ProfileContext.Provider>
  );
}
