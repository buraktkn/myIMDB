import { imageUrl } from "../services/tmdb";

const GROUPS = [
  { label: "Abonelikle", keys: ["flatrate"] },
  { label: "Ücretsiz", keys: ["free", "ads"] },
  { label: "Kirala veya satın al", keys: ["rent", "buy"] },
];

const collect = (region, keys) => {
  const unique = new Map();
  keys
    .flatMap((key) => region?.[key] ?? [])
    .forEach((provider) => unique.set(provider.provider_id, provider));
  return [...unique.values()].sort(
    (a, b) => a.display_priority - b.display_priority,
  );
};

// region: TMDB'nin Türkiye için döndürdüğü platform bilgisi
export default function WatchProviders({ region }) {
  const groups = GROUPS.map(({ label, keys }) => ({
    label,
    providers: collect(region, keys),
  })).filter(({ providers }) => providers.length > 0);

  return (
    <section aria-label="Nerede izlenir" className="space-y-4">
      <h2 className="text-3xl">Nerede izlenir?</h2>
      {groups.length === 0 ? (
        <p className="text-los">Türkiye'deki dijital platformlarda şu an görünmüyor.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-x-10 gap-y-5">
            {groups.map(({ label, providers }) => (
              <div key={label} className="space-y-2">
                <h3 className="text-sm text-los">{label}</h3>
                <ul className="flex flex-wrap gap-2">
                  {providers.map((provider) => (
                    <li key={provider.provider_id}>
                      <a
                        href={region.link}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2.5 bg-perde/10 hover:bg-perde/20 rounded-xl p-1.5 pr-4 text-sm font-semibold transition"
                      >
                        <img
                          src={imageUrl(provider.logo_path, "w92")}
                          alt=""
                          className="w-9 h-9 rounded-lg"
                        />
                        {provider.provider_name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-xs text-los">
            Türkiye için platform bilgisi: JustWatch. Yayın durumu değişebilir.
          </p>
        </>
      )}
    </section>
  );
}
