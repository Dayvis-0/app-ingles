import { supabase } from "./supabase";
import type { ResultadoEvaluacion } from "./evaluacion";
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
