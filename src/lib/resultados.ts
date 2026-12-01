import { supabase } from "./supabase";
import type { ResultadoEvaluacion } from "./evaluacion";
import { NOTA_APROBATORIA } from "./evaluacion";
import type { Resultado } from "../types/database";

/**
 * Persistencia de resultados de evaluación (HU09 - Yunior).
 *
 * La nota se calcula en `evaluacion.ts` con la misma fórmula que usa la
 * pantalla. Aquí solo se guarda el resultado final.
 *
 * Cada intento se inserta como una fila nueva para conservar el historial:
 * repetir la lección ya no sobrescribe el resultado anterior y `intentos`
 * queda como el número de intento de esa fila.
 */

export type GuardarResultadoInput = {
  idUsuario: number;
  idLeccion: string;
  resultado: ResultadoEvaluacion;
};

type ResultadoPayload = Omit<Resultado, "id_leccion_estudiante">;

async function getEstudianteIdByUsuario(idUsuario: number): Promise<number> {
  const { data, error } = await supabase
    .from("estudiante")
    .select("id_estudiante")
    .eq("id_usuario", idUsuario)
    .maybeSingle();

  if (error) {
    console.error("Error fetching estudiante for resultado:", error);
    throw new Error("No se pudo verificar el perfil del estudiante.");
  }

  if (!data) {
    throw new Error("El usuario no tiene un perfil de estudiante.");
  }

  return data.id_estudiante;
}

/** Número de intento que corresponde al registro que se va a insertar. */
async function getSiguienteIntento(
  idEstudiante: number,
  idLeccion: string,
): Promise<number> {
  const { data, error } = await supabase
    .from("resultado")
    .select("intentos")
    .eq("id_estudiante", idEstudiante)
    .eq("id_leccion", idLeccion)
    .order("intentos", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Error fetching previous intento:", error);
    throw new Error("No se pudo verificar el intento anterior.");
  }

  return (data?.intentos ?? 0) + 1;
}

/**
 * Guarda un nuevo intento de una lección para el estudiante.
 * Devuelve la fila persistida para que la vista pueda mostrarla.
 */
export async function guardarResultadoEvaluacion({
  idUsuario,
  idLeccion,
  resultado,
}: GuardarResultadoInput): Promise<Resultado> {
  if (resultado.totalPreguntas <= 0) {
    throw new Error("La evaluación no tiene preguntas para calificar.");
  }

  const idEstudiante = await getEstudianteIdByUsuario(idUsuario);
  const intentos = await getSiguienteIntento(idEstudiante, idLeccion);

  const payload: ResultadoPayload = {
    id_estudiante: idEstudiante,
    id_leccion: idLeccion,
    fecha_realizacion: new Date().toISOString(),
    nota_obtenida: resultado.nota,
    aciertos: resultado.aciertos,
    total_preguntas: resultado.totalPreguntas,
    estado: resultado.aprobado ? "aprobado" : "desaprobado",
    intentos,
    completada: true,
  };

  const { data, error } = await supabase
    .from("resultado")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    console.error("Error inserting resultado:", error);
    throw new Error("No se pudo guardar el resultado de la evaluación.");
  }

  return data as Resultado;
}

// ---------------------------------------------------------------------------
// HU10 - Panel del docente: consulta y presentación de resultados
// ---------------------------------------------------------------------------

export type EstadoResultado = Resultado["estado"];

/** Strategy contract for presenting an evaluation status in the teacher panel. */
export interface EstadoEvaluacionStrategy {
  key: EstadoResultado;
  label: string;
  badgeClassName: string;
  matches(estado: EstadoResultado): boolean;
}

const estadoAprobadoStrategy: EstadoEvaluacionStrategy = {
  key: "aprobado",
  label: "Aprobado",
  badgeClassName: "bg-emerald-100 text-emerald-800 border-emerald-200",
  matches: (estado) => estado === "aprobado",
};

const estadoDesaprobadoStrategy: EstadoEvaluacionStrategy = {
  key: "desaprobado",
  label: "Desaprobado",
  badgeClassName: "bg-rose-100 text-rose-700 border-rose-200",
  matches: (estado) => estado === "desaprobado",
};

/** Registry keeps status presentation open for extension (OCP). */
export const ESTADO_EVALUACION_STRATEGIES: Record<
  EstadoResultado,
  EstadoEvaluacionStrategy
> = {
  aprobado: estadoAprobadoStrategy,
  desaprobado: estadoDesaprobadoStrategy,
};

export function getEstadoEvaluacionStrategy(
  estado: EstadoResultado,
): EstadoEvaluacionStrategy {
  return ESTADO_EVALUACION_STRATEGIES[estado] ?? estadoDesaprobadoStrategy;
}

/** Row shape consumed by the HU10 teacher panel. */
export interface ResultadoPanelRow {
  idResultado: number;
  idEstudiante: number;
  idLeccion: string;
  nombreEstudiante: string;
  tituloLeccion: string;
  nota: number;
  aciertos: number;
  totalPreguntas: number;
  estado: EstadoResultado;
  estadoLabel: string;
  estadoBadgeClassName: string;
  fechaRealizacion: string;
  fechaFormateada: string;
  intentos: number;
}

/** Raw row returned by Supabase before UI mapping. */
export type ResultadoPanelRaw = {
  id_leccion_estudiante: number;
  id_estudiante: number;
  id_leccion: string;
  fecha_realizacion: string;
  nota_obtenida: number;
  aciertos: number;
  total_preguntas: number;
  estado: EstadoResultado;
  intentos: number;
  nombre_estudiante: string;
  titulo_leccion: string;
};

export function formatFechaResultado(fechaIso: string): string {
  const date = new Date(fechaIso);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/** Pure mapping keeps formatting/testability separate from data access (SRP/DIP). */
export function mapResultadoPanelRow(raw: ResultadoPanelRaw): ResultadoPanelRow {
  const strategy = getEstadoEvaluacionStrategy(raw.estado);
  const nota = Number(raw.nota_obtenida);

  return {
    idResultado: raw.id_leccion_estudiante,
    idEstudiante: raw.id_estudiante,
    idLeccion: raw.id_leccion,
    nombreEstudiante: raw.nombre_estudiante || "Estudiante sin nombre",
    tituloLeccion: raw.titulo_leccion || raw.id_leccion,
    nota: Number.isFinite(nota) ? nota : 0,
    aciertos: raw.aciertos,
    totalPreguntas: raw.total_preguntas,
    estado: raw.estado,
    estadoLabel: strategy.label,
    estadoBadgeClassName: strategy.badgeClassName,
    fechaRealizacion: raw.fecha_realizacion,
    fechaFormateada: formatFechaResultado(raw.fecha_realizacion),
    intentos: raw.intentos,
  };
}

/**
 * Keeps only the latest attempt per student+lesson.
 * The table stores attempt history; the panel shows the current outcome.
 */
export function seleccionarUltimoIntentoPorAlumnoYLeccion(
  rows: ResultadoPanelRaw[],
): ResultadoPanelRaw[] {
  const latest = new Map<string, ResultadoPanelRaw>();

  for (const row of rows) {
    const key = `${row.id_estudiante}::${row.id_leccion}`;
    const current = latest.get(key);
    if (!current) {
      latest.set(key, row);
      continue;
    }

    const currentTime = new Date(current.fecha_realizacion).getTime();
    const nextTime = new Date(row.fecha_realizacion).getTime();
    const currentIntento = current.intentos ?? 0;
    const nextIntento = row.intentos ?? 0;

    if (
      nextTime > currentTime ||
      (nextTime === currentTime && nextIntento > currentIntento)
    ) {
      latest.set(key, row);
    }
  }

  return Array.from(latest.values()).sort((a, b) => {
    const byDate =
      new Date(b.fecha_realizacion).getTime() -
      new Date(a.fecha_realizacion).getTime();
    if (byDate !== 0) return byDate;
    return a.nombre_estudiante.localeCompare(b.nombre_estudiante, "es");
  });
}

/** Repository contract allows the UI/tests to depend on abstraction (DIP). */
export interface IResultadosRepository {
  fetchResultadosPorDocente(idDocente: number): Promise<ResultadoPanelRow[]>;
}

type LeccionTituloRow = { id_leccion: string; titulo: string };

type ResultadoConEstudianteRow = Resultado & {
  estudiante:
    | {
        id_estudiante: number;
        usuario:
          | { nombre_completo: string | null; nombre_usuario: string | null }
          | { nombre_completo: string | null; nombre_usuario: string | null }[]
          | null;
      }
    | {
        id_estudiante: number;
        usuario:
          | { nombre_completo: string | null; nombre_usuario: string | null }
          | { nombre_completo: string | null; nombre_usuario: string | null }[]
          | null;
      }[]
    | null;
};

function firstOrSelf<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function createSupabaseResultadosRepository(): IResultadosRepository {
  return {
    async fetchResultadosPorDocente(
      idDocente: number,
    ): Promise<ResultadoPanelRow[]> {
      const { data: lecciones, error: leccionesError } = await supabase
        .from("leccion")
        .select("id_leccion, titulo")
        .eq("id_docente", idDocente);

      if (leccionesError) {
        console.error("Error fetching docente lecciones for resultados:", leccionesError);
        throw new Error("No se pudieron cargar las lecciones del docente.");
      }

      const lessonRows = (lecciones ?? []) as LeccionTituloRow[];
      if (lessonRows.length === 0) return [];

      const lessonTitleById = new Map(
        lessonRows.map((lesson) => [lesson.id_leccion, lesson.titulo]),
      );
      const lessonIds = lessonRows.map((lesson) => lesson.id_leccion);

      const { data: resultados, error: resultadosError } = await supabase
        .from("resultado")
        .select(
          "id_leccion_estudiante, id_estudiante, id_leccion, fecha_realizacion, nota_obtenida, aciertos, total_preguntas, estado, intentos, completada, estudiante(id_estudiante, usuario(nombre_completo, nombre_usuario))",
        )
        .in("id_leccion", lessonIds)
        .order("fecha_realizacion", { ascending: false });

      if (resultadosError) {
        console.error("Error fetching resultados for docente panel:", resultadosError);
        throw new Error("No se pudieron cargar los resultados de evaluación.");
      }

      const rawRows: ResultadoPanelRaw[] = (
        (resultados ?? []) as ResultadoConEstudianteRow[]
      ).map((row) => {
        const estudiante = firstOrSelf(row.estudiante);
        const usuario = firstOrSelf(estudiante?.usuario);
        const nombre =
          usuario?.nombre_completo?.trim() ||
          usuario?.nombre_usuario?.trim() ||
          `Estudiante #${row.id_estudiante}`;

        return {
          id_leccion_estudiante: row.id_leccion_estudiante,
          id_estudiante: row.id_estudiante,
          id_leccion: row.id_leccion,
          fecha_realizacion: row.fecha_realizacion,
          nota_obtenida: Number(row.nota_obtenida),
          aciertos: row.aciertos,
          total_preguntas: row.total_preguntas,
          estado: row.estado,
          intentos: row.intentos,
          nombre_estudiante: nombre,
          titulo_leccion: lessonTitleById.get(row.id_leccion) ?? row.id_leccion,
        };
      });

      return seleccionarUltimoIntentoPorAlumnoYLeccion(rawRows).map(
        mapResultadoPanelRow,
      );
    },
  };
}

export const resultadosRepository = createSupabaseResultadosRepository();

export async function fetchResultadosPorDocente(
  idDocente: number,
  repository: IResultadosRepository = resultadosRepository,
): Promise<ResultadoPanelRow[]> {
  return repository.fetchResultadosPorDocente(idDocente);
}

export const NOTA_MINIMA_APROBACION = NOTA_APROBATORIA;

// ---------------------------------------------------------------------------
// HU10 - Vista del estudiante: historial de resultados propios
// ---------------------------------------------------------------------------

export interface ResultadoEstudianteRow {
  idResultado: number;
  idLeccion: string;
  tituloLeccion: string;
  nota: number;
  aciertos: number;
  totalPreguntas: number;
  estado: EstadoResultado;
  estadoLabel: string;
  fechaRealizacion: string;
  fechaFormateada: string;
  intentos: number;
}

type ResultadoEstudianteRaw = Resultado & {
  leccion:
    | { titulo: string | null }
    | { titulo: string | null }[]
    | null;
};

export async function fetchResultadosPorEstudiante(
  idUsuario: number,
): Promise<ResultadoEstudianteRow[]> {
  const idEstudiante = await getEstudianteIdByUsuario(idUsuario);

  const { data, error } = await supabase
    .from("resultado")
    .select(
      "id_leccion_estudiante, id_estudiante, id_leccion, fecha_realizacion, nota_obtenida, aciertos, total_preguntas, estado, intentos, completada, leccion(titulo)",
    )
    .eq("id_estudiante", idEstudiante)
    .order("fecha_realizacion", { ascending: false });

  if (error) {
    console.error("Error fetching resultados for estudiante:", error);
    throw new Error("No se pudieron cargar tus resultados de evaluación.");
  }

  const rawRows: ResultadoPanelRaw[] = (
    (data ?? []) as ResultadoEstudianteRaw[]
  ).map((row) => {
    const leccion = firstOrSelf(row.leccion);
    return {
      id_leccion_estudiante: row.id_leccion_estudiante,
      id_estudiante: row.id_estudiante,
      id_leccion: row.id_leccion,
      fecha_realizacion: row.fecha_realizacion,
      nota_obtenida: Number(row.nota_obtenida),
      aciertos: row.aciertos,
      total_preguntas: row.total_preguntas,
      estado: row.estado,
      intentos: row.intentos,
      nombre_estudiante: "",
      titulo_leccion: leccion?.titulo?.trim() || row.id_leccion,
    };
  });

  return seleccionarUltimoIntentoPorAlumnoYLeccion(rawRows).map((row) => {
    const strategy = getEstadoEvaluacionStrategy(row.estado);
    const nota = Number(row.nota_obtenida);
    return {
      idResultado: row.id_leccion_estudiante,
      idLeccion: row.id_leccion,
      tituloLeccion: row.titulo_leccion,
      nota: Number.isFinite(nota) ? nota : 0,
      aciertos: row.aciertos,
      totalPreguntas: row.total_preguntas,
      estado: row.estado,
      estadoLabel: strategy.label,
      fechaRealizacion: row.fecha_realizacion,
      fechaFormateada: formatFechaResultado(row.fecha_realizacion),
      intentos: row.intentos,
    };
  });
}
