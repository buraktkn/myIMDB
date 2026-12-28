import { useEffect, useMemo, useState } from "react";

const EMPTY = [];
import { subscribeBlocks, subscribeProfile } from "../services/social";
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

  // Engellediğim kişiler: içerikleri bana gösterilmez
  const [blocks, setBlocks] = useState({});
  useEffect(() => {
    if (!uid) return;
    return subscribeBlocks(
      uid,
      (list) => setBlocks({ uid, list }),
      (error) => console.error("Engellemeler okunamadı:", error),
    );
  }, [uid]);
  const blockedList = uid && blocks.uid === uid ? blocks.list : EMPTY;
  const blocked = useMemo(() => new Set(blockedList.map((b) => b.blocked)), [blockedList]);

  const current = uid && state.uid === uid ? state : {};
  const loading = authLoading || Boolean(uid && !("profile" in current));

  return (
    <ProfileContext.Provider value={{ profile: current.profile ?? null, loading, error: current.error, blocked, blockedList }}>
      {children}
    </ProfileContext.Provider>
  );
}
