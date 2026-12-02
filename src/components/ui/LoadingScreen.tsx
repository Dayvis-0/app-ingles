export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7f7f7] p-4">
      <div className="w-full max-w-sm bg-white duo-card p-8 text-center space-y-4 shadow-sm">
        <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-800 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest">
          UNAJMA · I.E. Manuel Vivanco Altamirano
        </div>

        <h1 className="text-2xl font-black tracking-tight text-[#3c3c3c]">
          Refuerzo de Inglés
        </h1>

        <div className="flex justify-center pt-1">
          <div
            className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-[#58cc02] animate-spin"
            aria-hidden="true"
          />
        </div>

        <p className="text-sm font-bold text-slate-500" role="status" aria-live="polite">
          Cargando sesión...
        </p>
      </div>
    </div>
  );
}
