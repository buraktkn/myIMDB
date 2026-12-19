import { useState } from "react";
import { useLibrary } from "../context/contexts";

export default function AddButton({ media }) {
  const { find, add, loading } = useLibrary();
  const [saving, setSaving] = useState(false);
  const inLibrary = Boolean(find(media));

  const handleAdd = async () => {
    setSaving(true);
    await add(media);
    setSaving(false);
  };

  return (
    <button
      onClick={handleAdd}
      disabled={inLibrary || saving || loading}
      className={`w-full py-2.5 px-3 text-xs font-bold rounded-full transition duration-200 active:scale-95 ${
        inLibrary
          ? "pop bg-isik/15 text-isik"
          : "bg-perde/10 text-perde hover:bg-isik hover:text-salon disabled:opacity-60"
      }`}
    >
      {inLibrary ? "✓ Listende" : saving ? "Ekleniyor..." : "+ Listeye Ekle"}
    </button>
  );
}
