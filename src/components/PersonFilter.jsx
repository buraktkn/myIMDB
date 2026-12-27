import { useEffect, useState } from "react";
import { fetchTmdb, imageUrl, tmdbPaths } from "../services/tmdb";

// Kişi arayıp seçmek için. people: [{ id, name }]
export default function PersonFilter({ label, placeholder, department, people, onChange, max = 3 }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState({ q: "", results: [] });
  const q = text.trim();
  const active = q.length >= 2;
  const results = active && found.q === q ? found.results : [];

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchTmdb(tmdbPaths.searchPerson(q), controller.signal)
        .then((data) => {
          // Aranan alanda çalışanlar önce gelsin
          const list = data.results
            .filter((p) => p.profile_path || p.known_for_department === department)
            .sort(
              (a, b) =>
                (b.known_for_department === department) - (a.known_for_department === department) ||
                b.popularity - a.popularity,
            )
            .slice(0, 6);
          setFound({ q, results: list });
        })
        .catch(() => !controller.signal.aborted && setFound({ q, results: [] }));
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, active, department]);

  const pick = (person) => {
    if (!people.some((p) => p.id === person.id)) {
      onChange([...people, { id: person.id, name: person.name }]);
    }
    setText("");
  };

  return (
    // Açık öneri listesi alttaki alanların üstünde kalsın
    <div role="group" aria-label={label} className={`space-y-3 ${results.length ? "relative z-30" : ""}`}>
      <p className="font-bold">{label}</p>
      {people.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {people.map((p) => (
            <button
              key={p.id}
              onClick={() => onChange(people.filter((x) => x.id !== p.id))}
              className="chip-on"
              aria-label={`${p.name} filtresini kaldır`}
            >
              {p.name} ✕
            </button>
          ))}
        </div>
      )}
      {people.length < max && (
        <div className="relative max-w-md">
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="field w-full px-4 py-2.5 text-sm"
          />
          {results.length > 0 && (
            <ul className="absolute z-20 left-0 right-0 mt-2 rounded-xl bg-salon border border-cizgi shadow-2xl overflow-hidden">
              {results.map((person) => (
                <li key={person.id}>
                  <button
                    onClick={() => pick(person)}
                    className="w-full flex items-center gap-3 p-2 text-left hover:bg-koltuk transition"
                  >
                    {person.profile_path ? (
                      <img src={imageUrl(person.profile_path, "w92")} alt="" className="w-9 h-9 rounded-full object-cover" />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-cizgi" />
                    )}
                    <span className="min-w-0">
                      <span className="block font-bold text-sm truncate">{person.name}</span>
                      <span className="block text-xs text-los truncate">
                        {person.known_for
                          ?.map((k) => k.title || k.name)
                          .filter(Boolean)
                          .slice(0, 2)
                          .join(", ")}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
