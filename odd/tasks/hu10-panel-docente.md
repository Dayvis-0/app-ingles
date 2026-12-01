# HU10 — Panel del docente con resultados de evaluación

## Objective

Give teachers a clear panel with each student's evaluation result: student, lesson, score, correct answers, status (aprobado/desaprobado), date, and attempt.

## Problem

HU09 already calculates and stores evaluation results in `resultado`, but teachers have no way to see them. Sprint 4 requires the docente panel to show score, hits, status, and date per student.

## Scope

- In scope: query/mapping layer for docente results, result panel UI in DocenteView, status strategy, repository abstraction for testability, lint/build verification.
- Out of scope: RLS changes (project decision keeps RLS disabled), auth/password changes, Vercel deploy, Vitest setup/PR flow (section 3), editing/deleting results, CSV export.

## Constraints

- No new dependencies.
- Spanish UI copy; English identifiers/comments.
- Reuse `NOTA_APROBATORIA` / evaluation domain rules; do not duplicate business rules.
- `src/lib/resultados.ts` already exists for HU09 save flow; extend it, do not replace it.
- `resultado` table already executed in Supabase by Dayvis.

## Decisions

- Show the **latest attempt per student per lesson** (`fecha_realizacion DESC`, tie-breaker by `intentos DESC`). The save flow now keeps attempt history; the panel shows the current outcome without hiding that history exists.
- Include lesson title because a teacher can own multiple lessons.
- Use a simple Strategy map for status label/style (OCP) and an `IResultadosRepository` contract (DIP) so mapping can be tested without Supabase.

## Tasks

- [x] T1 — Extend `src/lib/resultados.ts` with HU10 types, status strategies, pure row mapping, and Supabase-backed repository query.
- [x] T2 — Create `src/components/docente/ResultadosEvaluacionPanel.tsx` to render loading/empty/table states.
- [x] T3 — Wire panel into `DocenteView.tsx` and export from `src/components/docente/index.ts`.
- [x] T4 — Verify with `pnpm lint` and `pnpm build`; update progress notes.

## Acceptance criteria

- Teacher can see student name, lesson, score (0-20), aciertos/total, estado aprobado/desaprobado, fecha, and intento.
- Status is visually clear and derived through the status strategy mapping.
- Empty/loading/error states are handled.
- Lint and build pass.

## Verification

- `pnpm lint`
- `pnpm build`
- Manual: docente login → panel shows results for lessons owned by docente.

## Progress

- 2026-05-30: Task created. SQL migration already executed in Supabase by user. Implementation started.
- 2026-05-30: Implemented HU10. `resultados.ts` extended with `EstadoEvaluacionStrategy` registry (OCP), pure `mapResultadoPanelRow`/`seleccionarUltimoIntentoPorAlumnoYLeccion` (SRP/testable), and `IResultadosRepository` + Supabase implementation (DIP). Added `ResultadosEvaluacionPanel` and wired it into `DocenteView`. `pnpm lint` and `pnpm build` green.
- 2026-05-30: Added student-side results visibility in `EstudianteView` (badge por lección + sección “Tu Progreso Académico de Calificaciones”) and `fetchResultadosPorEstudiante` in `resultados.ts`, following the reference project pattern.
- Engram mirror pending: Engram tools not available in this runtime.