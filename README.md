# Refuerzo de Inglés — Plataforma Interactiva de Aprendizaje

## Descripción del proyecto

Plataforma web interactiva para el refuerzo de inglés dirigida a estudiantes de la I.E. Manuel Vivanco Altamirano. Permite a los docentes crear y gestionar lecciones, y a los estudiantes realizar un recorrido guiado por etapas con vocabulario, gramática, construcción de oraciones, pronunciación y evaluación.

## Roles del sistema

### Docente
- Crear, editar y eliminar lecciones.
- Gestionar contenido por lección: vocabulario, gramática, oraciones, pronunciación y preguntas de evaluación.
- Usar plantillas rápidas para completar la estructura de una lección.
- Revisar resultados de evaluación por estudiante y lección (HU10).

### Estudiante
- Iniciar sesión con su nombre de usuario.
- Visualizar las lecciones disponibles y su progreso.
- Realizar las 5 etapas de cada lección:
  1. **Vocabulario** — escucha y reconocimiento de palabras clave.
  2. **Gramática** — guía visual, fórmula y ejemplo interactivo.
  3. **Construcción de oraciones** — armado de frases en modo burbujas o teclado.
  4. **Pronunciación** — práctica oral con reconocimiento de voz y TTS.
  5. **Evaluación** — preguntas de opción múltiple con calificación automática.
- Recibir nota, aciertos y estado de aprobación al finalizar la evaluación.

## Arquitectura

| Capa | Tecnología |
|------|------------|
| Frontend | React 19 + TypeScript + Vite |
| Estilos | Tailwind CSS v4 |
| Ruteo | React Router DOM 7 |
| Backend local | Express + Vite middleware (TTS) |
| API en despliegue | Vercel Serverless Function (`api/tts.ts`) |
| Base de datos | Supabase (PostgreSQL) |
| Autenticación | Supabase Auth + RPC `get_email_by_username` |

## Modelo de datos

Entidades principales en Supabase:

- **usuario** — datos base de acceso y perfil.
- **docente** — perfil docente vinculado a usuario.
- **estudiante** — perfil estudiante vinculado a usuario.
- **leccion** — lecciones creadas por docentes.
- **vocabulario** — palabras y traducciones por lección.
- **gramatica** — tema gramatical, fórmula, columnas y ejemplo.
- **construccion_oracion** — oraciones para armar por lección.
- **pronunciacion** — frases para práctica de pronunciación.
- **evaluacion** / **pregunta** — evaluación final con alternativas A/B/C/D.
- **resultado** — nota, aciertos, estado e intentos por estudiante y lección.

## Tecnologías clave

- **Reconocimiento de voz**: Web Speech API para la práctica de pronunciación.
- **Text-to-Speech**: `/api/tts` con Google TTS y fallback a `speechSynthesis` del navegador.
- **Autenticación por usuario**: el login usa nombre de usuario en la UI; internamente se resuelve el correo con RPC y se autentica con Supabase Auth.
- **Pruebas**: Vitest para pruebas unitarias.

## Variables de entorno

Crea un archivo `.env` en la raíz de `app-ingles/` con:

```env
VITE_SUPABASE_URL=tu_url_de_supabase
VITE_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
```

> No subas `.env` al repositorio.

## Scripts disponibles

```bash
pnpm install      # Instala dependencias
pnpm dev          # Servidor local (Express + Vite + TTS)
pnpm dev:vite     # Solo frontend Vite
pnpm lint         # Ejecuta ESLint
pnpm test         # Ejecuta pruebas con Vitest
pnpm build        # Compila TypeScript, frontend y servidor local
pnpm start        # Ejecuta el servidor compilado
pnpm preview      # Previsualiza el build de Vite
```

## Desarrollo local

1. Instala dependencias:

   ```bash
   pnpm install
   ```

2. Configura las variables de entorno en `.env`.

3. Inicia la aplicación:

   ```bash
   pnpm dev
   ```

4. Abre la URL que muestre la terminal (por defecto Vite/Express local).

## Despliegue en Vercel

El proyecto incluye configuración para Vercel:

- `vercel.json`: build con Vite y rewrite SPA a `index.html`.
- `api/tts.ts`: función serverless para TTS en producción.

Variables requeridas en Vercel:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Después de configurar las variables, realiza un redeploy para que queden disponibles en el build.
