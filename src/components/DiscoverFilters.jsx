import { useState } from "react";
import { useTmdb } from "../hooks/useTmdb";
import { imageUrl, tmdbPaths } from "../services/tmdb";
import PersonFilter from "./PersonFilter";
import { DECADES } from "../services/discover";

// Türkiye'de yaygın platformlar, gösterim sırasıyla (TMDB kimlikleri):
// Netflix, Prime Video, Disney+, HBO Max, TV+, TOD, Exxen, puhutv, MUBI, Crunchyroll
const PLATFORM_IDS = [8, 119, 337, 1899, 1904, 1826, 1791, 342, 11, 283];

// Türkiye'deki resmi sınıflar film ve dizide farklı
const AGES = {
  movie: [
    { value: "Genel İzleyici Kitlesi", label: "Genel izleyici" },
    { value: "6+", label: "6 yaşa uygun" },
    { value: "10+", label: "10 yaşa uygun" },
    { value: "13+", label: "13 yaşa uygun" },
    { value: "16+", label: "16 yaşa uygun" },
  ],
  tv: [
    { value: "Genel İzleyici", label: "Genel izleyici" },
    { value: "7+", label: "7 yaşa uygun" },
    { value: "13+", label: "13 yaşa uygun" },
  ],
};

const RATINGS = ["6", "7", "8"];

const LANGS = [
  { value: "tr", label: "Türk yapımı" },
  { value: "en", label: "İngilizce" },
  { value: "ko", label: "Kore" },
  { value: "ja", label: "Japon" },
  { value: "es", label: "İspanyol" },
  { value: "fr", label: "Fransız" },
  { value: "hi", label: "Hint" },
];


function Chips({ options, value, onPick }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.label}
          onClick={() => onPick(o)}
          aria-pressed={value === o.value}
          className={value === o.value ? "chip-on" : "chip-off"}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function YearInput({ label, value, onCommit }) {
  const [text, setText] = useState(value);
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setText(value);
  }
  const commit = () => {
    const year = text.trim();
    if (year === value) return;
    if (!year || /^(19|20)\d\d$/.test(year)) onCommit(year);
    else setText(value);
  };
  return (
    <input
      inputMode="numeric"
      maxLength={4}
      value={text}
      onChange={(e) => setText(e.target.value.replace(/\D/g, ""))}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
      placeholder={label}
      aria-label={label}
      className="field w-24 px-3 py-2 text-sm text-center"
    />
  );
}

export default function DiscoverFilters({ type, age, platforms, extra, onChange }) {
  const { cast, crew, yearFrom, yearTo, minRating, lang } = extra;
  const count =
    platforms.length +
    (age ? 1 : 0) +
    cast.length +
    crew.length +
    (yearFrom || yearTo ? 1 : 0) +
    (minRating ? 1 : 0) +
    (lang ? 1 : 0);
  const decade = DECADES.find((d) => d.from === yearFrom && d.to === yearTo)?.label ?? "";
  const [open, setOpen] = useState(count > 0);
  const { data } = useTmdb(open ? tmdbPaths.providers(type) : null);
  const available = PLATFORM_IDS.map((id) =>
    data?.results.find((provider) => provider.provider_id === id),
  ).filter(Boolean);

  const togglePlatform = (id) =>
    onChange({
      platforms: platforms.includes(id)
        ? platforms.filter((p) => p !== id)
        : [...platforms, id],
    });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="filtreler"
          className="btn-cam !px-5 !py-2 text-sm"
        >
          Filtreler{count > 0 && ` (${count})`}
          <span aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}>
            ▾
          </span>
        </button>
        {count > 0 && (
          <button
            onClick={() =>
              onChange({ age: "", platforms: [], cast: [], crew: [], yearFrom: "", yearTo: "", minRating: "", lang: "" })
            }
            className="text-sm font-semibold text-los hover:text-perde underline underline-offset-4"
          >
            Temizle
          </button>
        )}
      </div>

      {open && (
        <div id="filtreler" className="rise bg-koltuk rounded-2xl p-5 space-y-6">
          {/* Kişi önerileri alttaki bölümlerin üstünde açılsın */}
          <div className="grid md:grid-cols-2 gap-6 relative z-10">
            <PersonFilter
              label="Oyuncu"
              placeholder="Oyuncu ara, örn. Haluk Bilginer"
              department="Acting"
              people={cast}
              onChange={(next) => onChange({ cast: next })}
            />
            <PersonFilter
              label={type === "movie" ? "Yönetmen" : "Yönetmen / yaratıcı"}
              placeholder="Yönetmen ara, örn. Nuri Bilge Ceylan"
              department="Directing"
              people={crew}
              onChange={(next) => onChange({ crew: next })}
            />
          </div>

          <fieldset className="space-y-3">
            <legend className="font-bold">Yıl</legend>
            <Chips
              options={[{ label: "Farketmez", value: "" }, ...DECADES.map((d) => ({ ...d, value: d.label }))]}
              value={decade || (yearFrom || yearTo ? "özel" : "")}
              onPick={(d) => onChange({ yearFrom: d.from ?? "", yearTo: d.to ?? "" })}
            />
            <div className="flex items-center gap-2 text-sm text-los">
              <YearInput label="Başlangıç" value={yearFrom} onCommit={(y) => onChange({ yearFrom: y })} />
              <span>–</span>
              <YearInput label="Bitiş" value={yearTo} onCommit={(y) => onChange({ yearTo: y })} />
            </div>
          </fieldset>

          <div className="grid md:grid-cols-2 gap-6">
            <fieldset className="space-y-3">
              <legend className="font-bold">En az puan (TMDB)</legend>
              <Chips
                options={[{ label: "Farketmez", value: "" }, ...RATINGS.map((r) => ({ label: `${r}+`, value: r }))]}
                value={minRating}
                onPick={(o) => onChange({ minRating: o.value })}
              />
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="font-bold">Yapım dili</legend>
              <Chips
                options={[{ label: "Farketmez", value: "" }, ...LANGS]}
                value={lang}
                onPick={(o) => onChange({ lang: o.value })}
              />
            </fieldset>
          </div>

          <fieldset className="space-y-3">
            <legend className="font-bold">Platform</legend>
            <div className="flex flex-wrap gap-2">
              {available.map((provider) => {
                const id = String(provider.provider_id);
                const selected = platforms.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => togglePlatform(id)}
                    aria-pressed={selected}
                    className={`flex items-center gap-2 !pl-1.5 !py-1.5 ${selected ? "chip-on" : "chip-off"}`}
                  >
                    <img
                      src={imageUrl(provider.logo_path, "w92")}
                      alt=""
                      className="w-7 h-7 rounded-full"
                    />
                    {provider.provider_name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold">Yaş</legend>
            <div className="flex flex-wrap gap-2">
              {[{ value: "", label: "Farketmez" }, ...AGES[type]].map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => onChange({ age: value })}
                  aria-pressed={age === value}
                  className={age === value ? "chip-on" : "chip-off"}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-los max-w-2xl">
              Türkiye yaş sınıfı belli olan içerikler gösterilir. Sınıflar TMDB'den
              gelir ve hatalı olabilir; çocuklar için seçerken ayrıca kontrol et.
            </p>
          </fieldset>
        </div>
      )}
    </div>
  );
}
