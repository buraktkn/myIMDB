import { useCallback, useEffect, useState } from "react";

// Bir Firestore okumasını çalıştırır; deps değişince yeniden, geç gelen yanıt yenisini ezmez.
export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(fn)
      .then((data) => alive && setState({ data, loading: false }))
      .catch((error) => {
        console.error(error);
        if (alive) setState({ error, loading: false });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) };
}
