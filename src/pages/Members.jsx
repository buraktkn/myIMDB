import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { searchMembers } from "../services/social";
import Avatar from "../components/Avatar";

export default function Members() {
  const [text, setText] = useState("");
  const [found, setFound] = useState({ q: "", results: [] });
  const q = text.trim().replace(/^@/, "").toLowerCase();
  const active = q.length >= 2;
  const state = {
    results: active && found.q === q ? found.results : [],
    loading: active && found.q !== q,
    searched: active && found.q === q ? q : "",
  };

  useEffect(() => {
    if (!active) return;
    let alive = true;
    const timer = setTimeout(() => {
      searchMembers(q)
        .then((results) => alive && setFound({ q, results }))
        .catch(() => alive && setFound({ q, results: [] }));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q, active]);

  return (
    <div className="wrap pt-32 pb-16 max-w-2xl space-y-8">
      <div className="rise space-y-2">
        <h1 className="text-6xl sm:text-8xl">Üyeler</h1>
        <p className="text-los">Arkadaşlarını kullanıcı adıyla bul, takip et.</p>
      </div>
      <input
        type="search"
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="@kullaniciadi"
        aria-label="Kullanıcı adıyla ara"
        className="field w-full px-5 py-4 text-lg"
      />
      {state.loading && <p className="text-los text-sm">Aranıyor...</p>}
      {state.searched && !state.results.length && !state.loading && (
        <p className="text-los">"{state.searched}" ile başlayan kullanıcı yok.</p>
      )}
      <ul className="space-y-3">
        {state.results.map((p) => (
          <li key={p.id}>
            <Link to={`/u/${p.username}`} className="flex items-center gap-4 p-4 rounded-2xl bg-koltuk hover:bg-cizgi/60 transition">
              <Avatar person={p} size="w-12 h-12" link={false} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold truncate">{p.displayName || p.username}</span>
                <span className="text-sm text-los">@{p.username}</span>
              </span>
              <span className="text-isik font-bold text-sm">Profil →</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
