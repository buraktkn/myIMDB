export default function StarRating({ value = 0, onChange }) {
  return (
    <div className="flex justify-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          // Aynı yıldıza tekrar basmak puanı kaldırır
          onClick={() => onChange(star === value ? 0 : star)}
          className={`text-xl hover:scale-125 active:scale-90 transition-transform duration-200 ${
            value >= star ? "text-isik pop" : "text-cizgi"
          }`}
          aria-label={`${star} puan ver`}
          aria-pressed={value === star}
        >
          ★
        </button>
      ))}
    </div>
  );
}
