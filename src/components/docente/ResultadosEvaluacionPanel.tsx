import { AlertCircle, BarChart3, CheckCircle2, Clock3, XCircle } from "lucide-react";
import type { ResultadoPanelRow } from "../../lib/resultados";

interface ResultadosEvaluacionPanelProps {
  rows: ResultadoPanelRow[];
  loading: boolean;
  error: string | null;
}

function EstadoBadge({ row }: { row: ResultadoPanelRow }) {
  const Icon = row.estado === "aprobado" ? CheckCircle2 : XCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-black uppercase tracking-wide ${row.estadoBadgeClassName}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {row.estadoLabel}
    </span>
  );
}

export default function ResultadosEvaluacionPanel({
  rows,
  loading,
  error,
}: ResultadosEvaluacionPanelProps) {
  return (
    <div className="bg-white rounded-[18px] p-5 md:p-6 w-full shadow-sm space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b-2 border-slate-100">
        <h4 className="text-base md:text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-violet-500" />
          Resultados de evaluación
        </h4>
        <span className="text-xs md:text-sm bg-violet-50 text-violet-700 font-extrabold px-3 py-1 rounded-xl border border-violet-100">
          {rows.length} {rows.length === 1 ? "resultado" : "resultados"}
        </span>
      </div>

      <p className="text-sm text-slate-500 font-medium">
        Se muestra el último intento registrado por alumno en cada lección.
      </p>

      {error && (
        <div className="bg-rose-50 border-2 border-rose-200 text-rose-600 rounded-xl p-3.5 text-sm font-bold flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse" aria-label="Cargando resultados">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-14 rounded-xl bg-slate-100 border border-slate-200"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <Clock3 className="w-10 h-10 stroke-[1.5] mx-auto mb-2 text-slate-300" />
          <p className="font-bold text-sm">Aún no hay resultados registrados.</p>
          <p className="text-xs text-slate-400 mt-1">
            Cuando un estudiante complete la evaluación, verás aquí su nota,
            aciertos, estado y fecha.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm border-separate border-spacing-y-2">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-3 py-2 font-black">Alumno</th>
                <th className="px-3 py-2 font-black">Lección</th>
                <th className="px-3 py-2 font-black">Nota</th>
                <th className="px-3 py-2 font-black">Aciertos</th>
                <th className="px-3 py-2 font-black">Estado</th>
                <th className="px-3 py-2 font-black">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.idResultado} className="bg-slate-50/70">
                  <td className="px-3 py-3 rounded-l-xl font-bold text-slate-800">
                    <div>{row.nombreEstudiante}</div>
                    <div className="text-xs text-slate-400 font-semibold">
                      Intento {row.intentos}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-semibold text-slate-600">
                    {row.tituloLeccion}
                  </td>
                  <td className="px-3 py-3 font-black text-slate-800">
                    {row.nota}
                    <span className="text-slate-400 font-bold"> / 20</span>
                  </td>
                  <td className="px-3 py-3 font-semibold text-slate-600">
                    {row.aciertos} / {row.totalPreguntas}
                  </td>
                  <td className="px-3 py-3">
                    <EstadoBadge row={row} />
                  </td>
                  <td className="px-3 py-3 rounded-r-xl font-semibold text-slate-600 whitespace-nowrap">
                    {row.fechaFormateada}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
