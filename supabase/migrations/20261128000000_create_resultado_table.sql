-- ==============================================================================
-- MIGRACIÓN HU09: Resultados de evaluación
-- Autor: Yunior
-- Descripción: guarda la nota (0-20), aciertos, estado y fecha por estudiante.
-- Depende de: 20261012000000_create_users_students_lessons.sql (estudiante/leccion)
--             20261112000000_create_lesson_content_tables.sql (evaluación/preguntas)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS resultado (
    id_leccion_estudiante SERIAL PRIMARY KEY,
    id_estudiante          INT NOT NULL,
    id_leccion             TEXT NOT NULL,
    fecha_realizacion      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    nota_obtenida          NUMERIC(5,2) NOT NULL
        CHECK (nota_obtenida BETWEEN 0 AND 20),
    aciertos               SMALLINT NOT NULL
        CHECK (aciertos >= 0),
    total_preguntas        SMALLINT NOT NULL
        CHECK (total_preguntas > 0),
    estado                 VARCHAR(15) NOT NULL
        CHECK (estado IN ('aprobado', 'desaprobado')),
    intentos               SMALLINT NOT NULL DEFAULT 1
        CHECK (intentos > 0),
    completada             BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_resultado_estudiante FOREIGN KEY (id_estudiante)
        REFERENCES estudiante(id_estudiante) ON DELETE CASCADE,
    CONSTRAINT fk_resultado_leccion FOREIGN KEY (id_leccion)
        REFERENCES leccion(id_leccion) ON DELETE CASCADE
);

-- ==============================================================================
-- Índices para el panel del docente y consultas por estudiante/lección
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_resultado_estudiante ON resultado(id_estudiante);
CREATE INDEX IF NOT EXISTS idx_resultado_leccion ON resultado(id_leccion);
CREATE INDEX IF NOT EXISTS idx_resultado_estudiante_leccion
    ON resultado(id_estudiante, id_leccion);
CREATE INDEX IF NOT EXISTS idx_resultado_fecha ON resultado(fecha_realizacion DESC);

-- ==============================================================================
-- RLS desactivado (mismo flujo acordado para el resto del proyecto)
-- ==============================================================================
ALTER TABLE resultado DISABLE ROW LEVEL SECURITY;
