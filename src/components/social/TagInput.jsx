import { useState } from "react";
import { Link } from "react-router-dom";
import { cleanTags, normalizeTag } from "../../services/social";

export function TagChips({ tags, className = "" }) {
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {tags.map((t) => (
        <li key={t}>
          <Link to={`/etiket/${encodeURIComponent(t)}`} className="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-perde/10 text-perde/85 hover:bg-isik hover:text-salon transition">
            #{t}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Enter, virgül ya da boşlukla etiket eklenir; en fazla 10
export default function TagInput({ value = [], onChange }) {
  const [text, setText] = useState("");
  const add = (raw) => {
    const tag = normalizeTag(raw);
    if (tag) onChange(cleanTags([...value, tag]));
    setText("");
  };
  return (
    <div className="space-y-2">
      <span className="text-sm font-bold block">Etiketler <span className="text-los font-normal">(isteğe bağlı, en fazla 10)</span></span>
      <div className="field flex flex-wrap items-center gap-1.5 p-2">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 text-xs font-bold pl-2.5 pr-1 py-1 rounded-full bg-isik/15 text-isik">
            #{t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`${t} etiketini kaldır`} className="w-5 h-5 rounded-full hover:bg-isik/25">
              ✕
            </button>
          </span>
        ))}
        {value.length < 10 && (
          <input
            value={text}
            onChange={(e) => {
              const v = e.target.value;
              if (/[,\s]$/.test(v)) add(v);
              else setText(v);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(text);
              }
              if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
            }}
            onBlur={() => text && add(text)}
            maxLength={30}
            placeholder={value.length ? "" : "ör. yılbaşı, ağlatan, kült"}
            aria-label="Etiket ekle"
            className="flex-1 min-w-28 bg-transparent outline-none text-sm px-1 py-1"
          />
        )}
      </div>
    </div>
  );
}
