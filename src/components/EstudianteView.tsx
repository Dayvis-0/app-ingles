import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Award, BookOpen, Check, GraduationCap, RotateCcw, X } from "lucide-react";
import { HeaderBar } from "./ui";
import { useAuth } from "../context/AuthContext";
import { fetchLeccionesActivas, slugifyLeccion } from "../lib/lecciones";
import { fetchResultadosPorEstudiante } from "../lib/resultados";
import type { ResultadoEstudianteRow } from "../lib/resultados";
import type { Leccion } from "../types/database";

type LoadState = "loading" | "error" | "ready";

const dateFormatter = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

function formatFechaCreacion(leccion: Leccion): string {
  const date = new Date(leccion.created_at);
  if (Number.isNaN(date.getTime())) {
    return "Fecha no disponible";
  }
  return `Creada el ${dateFormatter.format(date)}`;
}

export default function EstudianteView() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [lecciones, setLecciones] = useState<Leccion[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultados, setResultados] = useState<ResultadoEstudianteRow[]>([]);
  const [resultadosLoading, setResultadosLoading] = useState(true);
  const [showLessonsModal, setShowLessonsModal] = useState(false);

  // Initial state is "loading", so the mount effect never sets state synchronously.
  // Shape mirrors DocenteView: inner async function, all setState calls after await.
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      const [leccionesResult, resultadosResult] = await Promise.allSettled([
        fetchLeccionesActivas(),
        user ? fetchResultadosPorEstudiante(user.idUsuario) : Promise.resolve([]),
      ]);

      if (!isMounted) return;

      if (leccionesResult.status === "fulfilled") {
        setLecciones(leccionesResult.value);
        setLoadState("ready");
      } else {
        setErrorMessage(
          leccionesResult.reason instanceof Error
            ? leccionesResult.reason.message
            : "Ocurrió un error inesperado al cargar las lecciones.",
        );
        setLoadState("error");
      }

      if (resultadosResult.status === "fulfilled") {
        setResultados(resultadosResult.value);
      } else {
        console.error("Error al cargar resultados del estudiante:", resultadosResult.reason);
        setResultados([]);
      }
      setResultadosLoading(false);
    }

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleRetry = () => {
    setLoadState("loading");
    setErrorMessage(null);

    void fetchLeccionesActivas()
      .then((data) => {
        setLecciones(data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado al cargar las lecciones.",
        );
        setLoadState("error");
      });
  };

  const header = (
    <HeaderBar
      icon="student"
      title={user?.nombreCompleto ?? "Estudiante"}
      subtitle="Estudiante de Manuel Vivanco Altamirano"
      onLogout={logout}
    />
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f7f7]">
      {header}

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8 flex flex-col justify-start space-y-8">
        <div className="bg-gradient-to-r from-[#1cb0f6] to-[#1489da] text-white p-6 md:p-8 rounded-3xl shadow-md flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-2 text-center md:text-left relative z-10">
            <span className="bg-yellow-400 text-slate-900 text-[10px] font-black uppercase px-2.5 py-1 rounded-full">
              IDIOMA-INGLES
            </span>
            <h4 className="text-3xl font-black">Aprende Hablando e Interactuando</h4>
            <p className="text-white/80 font-semibold text-sm max-w-lg">
              Estudia la teoría visual, traduce oraciones usando bloques y habla en inglés directo
              a tu micrófono para que el software autocalifique.
            </p>
          </div>
          <GraduationCap className="w-24 h-24 text-white/20 shrink-0 select-none absolute right-4 bottom-0 mr-4" />
        </div>

        <div>
          <h5 className="text-xs uppercase font-extrabold tracking-widest text-slate-400 mb-3">
            Tus Lecciones Activas
          </h5>

          {loadState === "loading" && (
            <div className="duo-card p-8 text-center bg-white border-2 border-slate-200 animate-pulse">
              <div className="w-12 h-12 bg-slate-200 rounded-full mx-auto mb-3" />
              <div className="h-5 bg-slate-200 rounded w-48 mx-auto mb-2" />
              <div className="h-4 bg-slate-200 rounded w-64 mx-auto" />
            </div>
          )}

          {loadState === "error" && (
            <div className="duo-card p-8 text-center bg-white border-2 border-slate-200">
              <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
              <h4 className="text-xl font-bold text-slate-700">
                No se pudieron cargar las lecciones
              </h4>
              <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">{errorMessage}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-4 py-3 px-6 font-black uppercase tracking-wider rounded-xl cursor-pointer btn-3d-blue inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> REINTENTAR
              </button>
            </div>
          )}

          {loadState === "ready" && lecciones.length === 0 && (
            <div className="duo-card p-8 text-center bg-white border-2 border-slate-200">
              <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
              <h4 className="text-xl font-bold text-slate-700">No hay lecciones asignadas</h4>
              <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                El docente aún no ha habilitado ninguna lección de manera activa en el sistema.
              </p>
            </div>
          )}

          {loadState === "ready" && lecciones.length === 1 && (
            <div className="flex flex-col gap-4">
              {(() => {
                const leccion = lecciones[0];
                const resultado = resultados.find(
                  (item) => item.idLeccion === leccion.id_leccion,
                );
                const hasResult = !!resultado;
                const isApproved = resultado?.estado === "aprobado";

                return (
                  <div className="duo-card p-6 md:p-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 hover:shadow-lg transition-all">
                    <div className="space-y-3 flex-1 text-left">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-[#58cc02] text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                          LECCIÓN ACTIVA
                        </span>
                        {hasResult && (
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1.5 ${
                              isApproved
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3px]" />
                            {isApproved ? "APROBADO" : "DESAPROBADO"} (Nota {resultado.nota})
                          </span>
                        )}
                      </div>
                      <h4 className="text-2xl font-black text-slate-800">{leccion.titulo}</h4>
                      <p className="text-xs text-slate-400 font-bold">
                        {formatFechaCreacion(leccion)}
                      </p>
                      {hasResult && (
                        <p className="text-xs text-slate-500 font-semibold">
                          Último intento: {resultado.aciertos}/{resultado.totalPreguntas} aciertos · {resultado.fechaFormateada}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 flex flex-col items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/estudiante/leccion/${slugifyLeccion(leccion.titulo)}/vocabulario`)
                        }
                        className={`py-5 px-10 text-xl font-black uppercase tracking-wider rounded-2xl w-full md:w-auto cursor-pointer ${
                          hasResult ? "btn-3d-blue" : "btn-3d-green"
                        }`}
                      >
                        {hasResult ? "REPASAR LECCIÓN" : "EMPEZAR LECCIÓN"}
                      </button>
                      <p className="text-[10px] text-slate-400 font-bold">
                        Recorrido guiado de 5 etapas
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {loadState === "ready" && lecciones.length > 1 && (
            <>
              <div className="duo-card p-6 md:p-8 bg-white border-2 border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6">
                <div className="space-y-3 flex-1 text-left">
                  <span className="bg-[#58cc02] text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                    LECCIONES DE HOY
                  </span>
                  <h4 className="text-2xl font-black text-slate-800">
                    Tienes {lecciones.length} lecciones activas
                  </h4>
                  <p className="text-sm text-slate-500 font-semibold max-w-xl">
                    Elige cuál quieres realizar ahora. Puedes entrar a cualquiera desde la lista.
                  </p>
                </div>

                <div className="shrink-0 flex flex-col items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLessonsModal(true)}
                    className="py-5 px-10 text-xl font-black uppercase tracking-wider rounded-2xl w-full md:w-auto btn-3d-green cursor-pointer inline-flex items-center justify-center gap-3"
                  >
                    <BookOpen className="w-6 h-6" />
                    Ver lecciones de hoy
                  </button>
                  <p className="text-[10px] text-slate-400 font-bold">
                    Seleccioná una lección para empezar
                  </p>
                </div>
              </div>

              {showLessonsModal && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
                  onClick={() => setShowLessonsModal(false)}
                >
                  <div
                    className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden border-2 border-slate-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="p-5 md:p-6 border-b border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-black text-slate-800">Lecciones de hoy</h3>
                        <p className="text-sm text-slate-500 font-semibold">
                          Selecciona la lección que quieres realizar.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowLessonsModal(false)}
                        aria-label="Cerrar"
                        className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="p-5 md:p-6 space-y-3 overflow-y-auto max-h-[calc(85vh-88px)]">
                      {lecciones.map((leccion) => {
                        const resultado = resultados.find(
                          (item) => item.idLeccion === leccion.id_leccion,
                        );
                        const hasResult = !!resultado;
                        const isApproved = resultado?.estado === "aprobado";

                        return (
                          <div
                            key={leccion.id_leccion}
                            className="p-4 rounded-2xl border-2 border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <h4 className="text-base font-black text-slate-800 truncate">
                                  {leccion.titulo}
                                </h4>
                                {hasResult && (
                                  <span
                                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                                      isApproved
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-rose-100 text-rose-700"
                                    }`}
                                  >
                                    Nota {resultado.nota}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400 font-bold">
                                {formatFechaCreacion(leccion)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setShowLessonsModal(false);
                                navigate(`/estudiante/leccion/${slugifyLeccion(leccion.titulo)}/vocabulario`);
                              }}
                              className={`shrink-0 py-3 px-5 text-sm font-black uppercase tracking-wider rounded-xl cursor-pointer ${
                                hasResult ? "btn-3d-blue" : "btn-3d-green"
                              }`}
                            >
                              {hasResult ? "Repasar" : "Empezar"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div>
          <h5 className="text-xs uppercase font-extrabold tracking-widest text-slate-400 mb-3">
            Tu Progreso Académico de Calificaciones
          </h5>

          <div className="bg-white duo-card p-6 shadow-sm">
            {resultadosLoading ? (
              <div className="animate-pulse text-center py-6">
                <div className="w-10 h-10 bg-slate-200 rounded-full mx-auto mb-2" />
                <div className="h-4 bg-slate-200 rounded w-48 mx-auto" />
              </div>
            ) : resultados.length === 0 ? (
              <div className="text-center py-6 text-slate-400">
                <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold">Aún no has completado evaluaciones.</p>
                <p className="text-[10px] mt-0.5">
                  Las calificaciones de tus exámenes aparecerán aquí.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-4 items-center">
                  {resultados.map((resultado, index) => {
                    const isApproved = resultado.estado === "aprobado";
                    return (
                      <div
                        key={resultado.idResultado}
                        className={`w-14 h-14 rounded-full flex flex-col items-center justify-center border-b-4 transition-transform hover:scale-105 ${
                          isApproved
                            ? "bg-emerald-100 border-emerald-500 text-emerald-800"
                            : "bg-red-100 border-red-500 text-red-800"
                        }`}
                        title={`${resultado.tituloLeccion} - Nota: ${resultado.nota}`}
                      >
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-tighter block leading-none">
                          Nº {index + 1}
                        </span>
                        <span className="text-base font-black leading-none mt-1">
                          {resultado.nota}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-2">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Historial Detallado
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {resultados.map((resultado) => (
                      <div
                        key={resultado.idResultado}
                        className="p-3 border border-slate-100 rounded-xl bg-slate-50 flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-extrabold text-slate-700 truncate">
                            {resultado.tituloLeccion}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {resultado.fechaFormateada} · {resultado.aciertos}/{resultado.totalPreguntas} aciertos
                          </p>
                        </div>
                        <span
                          className={`font-black uppercase px-2 py-0.5 rounded text-[10px] ${
                            resultado.estado === "aprobado"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          Nota {resultado.nota}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
