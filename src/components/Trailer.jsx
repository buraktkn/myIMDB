import { useEffect, useRef, useState } from "react";

export default function Trailer({ videoKey, title }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);

  useEffect(() => {
    if (open) dialog.current.showModal();
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-isik">
        ▶ Fragmanı İzle
      </button>
      {open && (
        <dialog
          ref={dialog}
          aria-label={`${title} fragmanı`}
          onClose={() => setOpen(false)}
          onClick={(e) => e.target === dialog.current && dialog.current.close()}
          className="w-[min(94vw,1100px)] max-w-none bg-transparent p-0 m-auto"
        >
          <div className="flex justify-end pb-3">
            <button onClick={() => dialog.current.close()} className="btn-cam !px-4 !py-2 text-sm">
              Kapat ✕
            </button>
          </div>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoKey)}?autoplay=1`}
            title={`${title} fragmanı`}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full aspect-video rounded-xl bg-black"
          />
        </dialog>
      )}
    </>
  );
}
