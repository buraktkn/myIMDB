import { useCallback, useEffect, useState } from "react";
import { fetchTmdb } from "../services/tmdb";

// Verilen TMDB yolunu çeker. path null ise istek atılmaz.
// Yol değişince eski istek iptal edilir, geç gelen yanıt yenisini ezemez.
export function useTmdb(path) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({});
  const requestId = path ? `${attempt}:${path}` : null;

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();

    fetchTmdb(path, controller.signal)
      .then((data) => setState({ requestId, data }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        // Hata nesnesinin tamamı API anahtarını içerdiği için sadece mesajı yazıyoruz.
        console.error("TMDB API hatası:", error.message);
        setState({ requestId, error });
      });

    return () => controller.abort();
  }, [path, requestId]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const current = path && state.requestId === requestId ? state : {};

  return {
    data: current.data,
    error: current.error,
    loading: Boolean(path) && !current.data && !current.error,
    retry,
  };
}
