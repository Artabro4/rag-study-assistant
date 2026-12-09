# RAG Study Assistant

🔗 **Demo:** [rag-study-assistant-eight.vercel.app](https://rag-study-assistant-eight.vercel.app)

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

**1. Preparación del documento**

```
PDF ──► pdf-parse ──► chunks (500 palabras, overlap 50)
                          │
                          ▼
            gemini-embedding-001 (768 dim)
                          │
                          ▼
              Supabase · tabla chunks (pgvector)
```

**2. Respuesta a preguntas**

```
Pregunta ──► embedding ──► match_chunks (top 5, similitud ≥ 0.5)
                                   │
                                   ▼
           gemini-2.5-flash responde SOLO con ese contexto
                                   │
                                   ▼
          Respuesta + fuentes (documento, chunk, % similitud)
```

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
```bash
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SECRET_KEY=tu_clave_secreta_de_supabase
   GEMINI_API_KEY=tu_api_key_de_gemini
```

3. En Supabase (SQL Editor), activa `pgvector` y crea la tabla y la función de búsqueda:
```sql
   create extension if not exists vector;

   create table chunks (
     id bigserial primary key,
     document_name text not null,
     chunk_index int not null,
     content text not null,
     embedding vector(768)
   );

   create or replace function match_chunks (
     query_embedding vector(768),
     match_threshold float,
     match_count int,
     filter_document text default null
   )
   returns table (document_name text, chunk_index int, content text, similarity float)
   language sql stable as $$
     select document_name, chunk_index, content,
            1 - (embedding <=> query_embedding) as similarity
     from chunks
     where 1 - (embedding <=> query_embedding) > match_threshold
       and (filter_document is null or document_name = filter_document)
     order by embedding <=> query_embedding
     limit match_count;
   $$;
```

4. Arranca el servidor:
```bash
   npm run dev
```

## Estado del proyecto

Proyecto personal en desarrollo activo, construido como primer paso de un roadmap de portfolio técnico orientado a IA aplicada.