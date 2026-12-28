import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { useAuth, useProfile, useToast } from "../context/contexts";
import { createList, getMyLists, getPublicLists } from "../services/social";
import Dialog from "../components/Dialog";
import ListCard from "../components/social/ListCard";
import ProfileGate from "../components/social/ProfileGate";
import { ListFields } from "./ListPage";

function NewList({ onClose }) {
  const { profile } = useProfile();
  const showToast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", description: "", ranked: true, visibility: "public", tags: [] });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const id = await createList(profile, form);
      onClose();
      navigate(`/liste/${id}`);
    } catch (error) {
      console.error(error);
      showToast("Liste oluşturulamadı.", { type: "error" });
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <ListFields form={form} set={(c) => setForm((f) => ({ ...f, ...c }))} />
      <button disabled={busy} className="btn-isik w-full">Oluştur ve film ekle</button>
    </form>
  );
}

function MyLists() {
  const { profile } = useProfile();
  const { data, loading } = useAsync(() => getMyLists(profile.id), [profile.id]);
  if (loading) return <div className="skeleton h-40 rounded-2xl" />;
  if (!data?.length) return <p className="text-los">Henüz listen yok. "Yeni liste" ile ilkini oluştur ya da bir arkadaşının listesine katıl.</p>;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
      {data.map((list) => <ListCard key={list.id} list={list} />)}
    </div>
  );
}

export default function Lists() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { data: popular, loading } = useAsync(
    async () => (await getPublicLists()).sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0)),
    [],
  );

  return (
    <div className="wrap pt-32 pb-16 space-y-14">
      <div className="rise flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-6xl sm:text-8xl">Listeler</h1>
          <p className="text-los max-w-xl">
            Favorilerini sırala, arkadaşlarınla ortak liste kur, bağlantıyla herkese paylaş.
          </p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-isik">+ Yeni liste</button>
      </div>

      {user && (
        <section className="space-y-6">
          <h2 className="text-4xl">Listelerim</h2>
          <ProfileGate reason="Liste oluşturmak için">
            <MyLists />
          </ProfileGate>
        </section>
      )}

      <section className="space-y-6">
        <h2 className="text-4xl">Topluluğun listeleri</h2>
        {loading ? (
          <div className="skeleton h-40 rounded-2xl" />
        ) : popular?.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {popular.map((list) => <ListCard key={list.id} list={list} />)}
          </div>
        ) : (
          <p className="text-los">Henüz herkese açık liste yok. İlkini sen oluştur!</p>
        )}
      </section>

      <Dialog open={open} onClose={() => setOpen(false)} title="Yeni liste">
        <ProfileGate reason="Liste oluşturmak için">
          <NewList onClose={() => setOpen(false)} />
        </ProfileGate>
      </Dialog>
    </div>
  );
}
