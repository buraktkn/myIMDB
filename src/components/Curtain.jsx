import { useEffect, useState } from "react";

const KEY = "perde-acildi";

const shouldPlay = () => {
  try {
    return (
      !sessionStorage.getItem(KEY) &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
};

// Oturumda ana sayfaya ilk girişte açılan sinema perdesi. Dekoratiftir, tıklamayı engellemez.
export default function Curtain() {
  const [playing, setPlaying] = useState(shouldPlay);

  useEffect(() => {
    if (!playing) return;
    sessionStorage.setItem(KEY, "1");
    const timer = setTimeout(() => setPlaying(false), 3000);
    return () => clearTimeout(timer);
  }, [playing]);

  if (!playing) return null;

  return (
    <div aria-hidden="true" className="curtain">
      <div className="curtain-half curtain-left" />
      <div className="curtain-half curtain-right" />
      <div className="curtain-spot" />
      <p className="curtain-logo font-afis font-black">
        my<span className="text-isik">IMDB</span>
      </p>
    </div>
  );
}
