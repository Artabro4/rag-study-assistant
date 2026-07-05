# RAG Study Assistant

Asistente de estudio que responde preguntas sobre tus propios apuntes (PDF), citando siempre el fragmento exacto de donde salió cada respuesta. Genera además quizzes de autoevaluación a partir del mismo contenido.

Construido como proyecto de aprendizaje para entender de forma práctica cómo funciona un sistema RAG (Retrieval-Augmented Generation) de principio a fin, sin frameworks intermedios que oculten la lógica.

## Qué hace

- **Sube un PDF** y lo divide en fragmentos (chunks) con overlap para no perder contexto entre ellos.
- **Genera embeddings** de cada fragmento y los guarda en una base de datos vectorial.
- **Responde preguntas** buscando primero los fragmentos más relevantes por similitud semántica, y generando la respuesta únicamente a partir de ese contexto — citando la fuente exacta y el porcentaje de similitud de cada una.
- **Genera quizzes** de opción múltiple a partir de un documento archivado, con explicaciones que citan el fragmento de origen.
- **Filtra la búsqueda** a un solo documento cuando se necesita evitar que se mezcle contenido de distintas asignaturas.
- **Mantiene historial de conversación**, permitiendo preguntas de seguimiento.

## Arquitectura

El sistema opera en dos fases, como cualquier RAG:

**Preparación del documento**
**Respuesta a preguntas**
## Stack

- **Frontend/Backend**: Next.js 16 (App Router) + TypeScript
- **Base de datos**: Supabase (Postgres) con la extensión `pgvector`
- **Embeddings y generación**: API de Gemini (`gemini-embedding-001` y `gemini-2.5-flash`)
- **Extracción de PDF**: `pdf-parse`
- **Estilos**: Tailwind CSS v4

Todo el proyecto corre en los tiers gratuitos de cada servicio — coste total: $0.

## Correrlo en local

1. Clona el repositorio e instala las dependencias:
```bash
   npm install
```

2. Crea un archivo `.env.local` en la raíz con estas variables:
3. En Supabase, activa la extensión `pgvector` y crea la tabla `chunks` junto con la función `match_chunks` (ver `/lib` para la estructura de datos esperada).

4. Arranca el servidor:
```bash
   npm run dev
```

## Estado del proyecto

Proyecto personal en desarrollo activo, construido como primer paso de un roadmap de portfolio técnico orientado a IA aplicada.