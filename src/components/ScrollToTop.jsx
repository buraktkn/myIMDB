import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Yeni sayfaya geçince en üste çık; geri tuşunda tarayıcının konumuna karışma.
export default function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return null;
}
