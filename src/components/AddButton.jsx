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
      className={`w-full py-2.5 px-3 text-xs font-bold rounded transition-colors duration-200 ${
        inLibrary
          ? "bg-green-50 text-green-700"
          : "bg-slate-100 hover:bg-yellow-400 text-slate-800 disabled:opacity-60"
      }`}
    >
      {inLibrary ? "✓ Listende" : saving ? "Ekleniyor..." : "+ Listeye Ekle"}
    </button>
  );
}
