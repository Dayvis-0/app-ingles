import { describe, expect, it } from "vitest";
import {
  NOTA_APROBATORIA,
  NOTA_MAXIMA,
  calcularResultado,
  type PreguntaEvaluable,
} from "../evaluacion";

const preguntas: PreguntaEvaluable[] = [
  {
    alternativa_a: "a",
    alternativa_b: "b",
    alternativa_c: "c",
    alternativa_d: "d",
    respuesta_correcta: "A",
  },
  {
    alternativa_a: "a",
    alternativa_b: "b",
    alternativa_c: "c",
    alternativa_d: "d",
    respuesta_correcta: "B",
  },
  {
    alternativa_a: "a",
    alternativa_b: "b",
    alternativa_c: "c",
    alternativa_d: "d",
    respuesta_correcta: "C",
  },
  {
    alternativa_a: "a",
    alternativa_b: "b",
    alternativa_c: "c",
    alternativa_d: "d",
    respuesta_correcta: "D",
  },
];

describe("calcularResultado", () => {
  it("calcula 4/4 como 20 y aprobado", () => {
    const resultado = calcularResultado(preguntas, ["A", "B", "C", "D"]);

    expect(resultado.aciertos).toBe(4);
    expect(resultado.totalPreguntas).toBe(4);
    expect(resultado.nota).toBe(20);
    expect(resultado.aprobado).toBe(true);
  });

  it("calcula 3/4 como 15 y aprobado", () => {
    const resultado = calcularResultado(preguntas, ["A", "B", "C", "A"]);

    expect(resultado.nota).toBe(15);
    expect(resultado.aprobado).toBe(true);
  });

  it("calcula 2/4 como 10 y desaprobado", () => {
    const resultado = calcularResultado(preguntas, ["A", "B", "A", "A"]);

    expect(resultado.nota).toBe(10);
    expect(resultado.aprobado).toBe(false);
  });

  it("aplica el borde de aprobación en 14/20", () => {
    const diezPreguntas = Array.from({ length: 10 }, () => ({
      alternativa_a: "a",
      alternativa_b: "b",
      alternativa_c: "c",
      alternativa_d: "d",
      respuesta_correcta: "A" as const,
    }));

    const respuestas = [
      "A", "A", "A", "A", "A", "A", "A", // 7 correctas
      "B", "B", "B",                        // 3 incorrectas
    ] as const;

    const resultado = calcularResultado(diezPreguntas, [...respuestas]);

    expect(resultado.nota).toBe(NOTA_APROBATORIA);
    expect(resultado.aprobado).toBe(true);
  });

  it("redondea 2/3 a 13 y queda desaprobado", () => {
    const resultado = calcularResultado(preguntas.slice(0, 3), ["A", "B", "A"]);

    expect(resultado.nota).toBe(13);
    expect(resultado.aprobado).toBe(false);
  });

  it("devuelve 0 cuando no hay preguntas", () => {
    const resultado = calcularResultado([], []);

    expect(resultado.nota).toBe(0);
    expect(resultado.aciertos).toBe(0);
    expect(resultado.totalPreguntas).toBe(0);
    expect(resultado.aprobado).toBe(false);
  });

  it("cuenta respuestas null como incorrectas", () => {
    const resultado = calcularResultado(preguntas, ["A", null, null, null]);

    expect(resultado.aciertos).toBe(1);
    expect(resultado.nota).toBe(5);
    expect(resultado.aprobado).toBe(false);
  });

  it("expone las constantes de evaluación", () => {
    expect(NOTA_MAXIMA).toBe(20);
    expect(NOTA_APROBATORIA).toBe(14);
  });
});
