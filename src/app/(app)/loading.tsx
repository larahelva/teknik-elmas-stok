// Sayfa sunucuda hazırlanırken gösterilen iskelet
export default function Yukleniyor() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Yükleniyor">
      <div className="h-8 w-56 rounded-lg bg-slate-200" />
      <div className="h-4 w-80 max-w-full rounded bg-slate-200" />
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-slate-200" />
        ))}
      </div>
      <div className="h-64 rounded-xl bg-slate-200" />
      <span className="sr-only">Yükleniyor…</span>
    </div>
  );
}
