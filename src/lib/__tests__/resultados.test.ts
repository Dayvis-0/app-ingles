import { describe, expect, it, vi } from "vitest";

vi.mock("../supabase", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

import {
  fetchResultadosPorDocente,
  formatFechaResultado,
  getEstadoEvaluacionStrategy,
  mapResultadoPanelRow,
  seleccionarUltimoIntentoPorAlumnoYLeccion,
  type IResultadosRepository,
  type ResultadoPanelRaw,
} from "../resultados";

function crearRaw(
  overrides: Partial<ResultadoPanelRaw> = {},
): ResultadoPanelRaw {
  return {
    id_leccion_estudiante: 1,
    id_estudiante: 10,
    id_leccion: "lesson-1",
    fecha_realizacion: "2026-12-01T13:00:00.000Z",
    nota_obtenida: 14,
    aciertos: 7,
    total_preguntas: 10,
    estado: "aprobado",
    intentos: 1,
    nombre_estudiante: "Ana Pérez",
    titulo_leccion: "Present Simple",
    ...overrides,
  };
}

describe("getEstadoEvaluacionStrategy", () => {
  it("devuelve la estrategia de aprobado", () => {
    const strategy = getEstadoEvaluacionStrategy("aprobado");

    expect(strategy.label).toBe("Aprobado");
    expect(strategy.badgeClassName).toContain("emerald");
    expect(strategy.matches("aprobado")).toBe(true);
  });

  it("devuelve la estrategia de desaprobado", () => {
    const strategy = getEstadoEvaluacionStrategy("desaprobado");

    expect(strategy.label).toBe("Desaprobado");
    expect(strategy.badgeClassName).toContain("rose");
    expect(strategy.matches("desaprobado")).toBe(true);
  });
});

describe("formatFechaResultado", () => {
  it("formatea una fecha ISO válida en es-PE", () => {
    const formatted = formatFechaResultado("2026-12-01T13:00:00.000Z");

    expect(formatted).not.toBe("Fecha no disponible");
    expect(formatted).toContain("2026");
  });

  it("devuelve fallback para fecha inválida", () => {
    expect(formatFechaResultado("fecha-invalida")).toBe("Fecha no disponible");
  });
});

describe("mapResultadoPanelRow", () => {
  it("mapea una fila cruda al formato del panel docente", () => {
    const row = mapResultadoPanelRow(
      crearRaw({
        nota_obtenida: 20,
        aciertos: 8,
        total_preguntas: 10,
        estado: "aprobado",
        intentos: 2,
      }),
    );

    expect(row.nombreEstudiante).toBe("Ana Pérez");
    expect(row.tituloLeccion).toBe("Present Simple");
    expect(row.nota).toBe(20);
    expect(row.aciertos).toBe(8);
    expect(row.totalPreguntas).toBe(10);
    expect(row.estado).toBe("aprobado");
    expect(row.estadoLabel).toBe("Aprobado");
    expect(row.intentos).toBe(2);
    expect(row.fechaFormateada).not.toBe("Fecha no disponible");
  });
});

describe("seleccionarUltimoIntentoPorAlumnoYLeccion", () => {
  it("mantiene el intento más reciente por alumno y lección", () => {
    const rows = [
      crearRaw({
        id_leccion_estudiante: 1,
        intentos: 1,
        nota_obtenida: 10,
        fecha_realizacion: "2026-12-01T10:00:00.000Z",
      }),
      crearRaw({
        id_leccion_estudiante: 2,
        intentos: 2,
        nota_obtenida: 18,
        fecha_realizacion: "2026-12-01T11:00:00.000Z",
      }),
    ];

    const selected = seleccionarUltimoIntentoPorAlumnoYLeccion(rows);

    expect(selected).toHaveLength(1);
    expect(selected[0].id_leccion_estudiante).toBe(2);
    expect(selected[0].nota_obtenida).toBe(18);
  });

  it("mantiene filas separadas para distintas lecciones o alumnos", () => {
    const rows = [
      crearRaw({ id_leccion_estudiante: 1, id_estudiante: 10, id_leccion: "A" }),
      crearRaw({ id_leccion_estudiante: 2, id_estudiante: 10, id_leccion: "B" }),
      crearRaw({ id_leccion_estudiante: 3, id_estudiante: 11, id_leccion: "A" }),
    ];

    const selected = seleccionarUltimoIntentoPorAlumnoYLeccion(rows);

    expect(selected).toHaveLength(3);
  });
});

describe("fetchResultadosPorDocente con repositorio inyectado (DIP)", () => {
  it("usa el repositorio recibido sin acoplarse a Supabase", async () => {
    const expected = [
      mapResultadoPanelRow(crearRaw({ id_leccion_estudiante: 99 })),
    ];

    const repo: IResultadosRepository = {
      fetchResultadosPorDocente: vi.fn().mockResolvedValue(expected),
    };

    const rows = await fetchResultadosPorDocente(7, repo);

    expect(repo.fetchResultadosPorDocente).toHaveBeenCalledWith(7);
    expect(rows).toEqual(expected);
  });
});
