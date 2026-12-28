import { Link } from "react-router-dom";

// @kullanıcıadı ve #etiket bağlantıya dönüşür
export default function RichText({ text, className = "" }) {
  const parts = [];
  const re = /(^|[^\w.])([@#])([\p{L}\p{N}_.-]{2,30})/gu;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const start = m.index + m[1].length;
    if (start > last) parts.push(text.slice(last, start));
    const [, , sign, word] = m;
    const clean = word.replace(/[.-]+$/, "");
    const to = sign === "@" ? `/u/${clean.toLowerCase()}` : `/etiket/${encodeURIComponent(clean.toLocaleLowerCase("tr"))}`;
    parts.push(
      <Link key={start} to={to} className="text-isik font-bold hover:underline">
        {sign}
        {clean}
      </Link>,
    );
    last = start + 1 + clean.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <p className={`whitespace-pre-line break-words ${className}`}>{parts}</p>;
}
