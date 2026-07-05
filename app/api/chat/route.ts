import { NextRequest, NextResponse } from 'next/server';
import { generateEmbedding } from '@/lib/embeddings';
import { supabase } from '@/lib/supabase';
import { gemini } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question) {
      return NextResponse.json({ error: 'No se recibió ninguna pregunta' }, { status: 400 });
    }

    // 1. Convertimos la pregunta en un embedding
    const questionEmbedding = await generateEmbedding(question, 'RETRIEVAL_QUERY');

    // 2. Buscamos los chunks más parecidos usando la función que creamos en Supabase
    const { data: matches, error } = await supabase.rpc('match_chunks', {
      query_embedding: questionEmbedding,
      match_threshold: 0.5,
      match_count: 5,
    });

    if (error) {
      console.error('Error en la búsqueda:', error);
      return NextResponse.json({ error: 'Error al buscar información relevante' }, { status: 500 });
    }

    if (!matches || matches.length === 0) {
      return NextResponse.json({
        answer: 'No encontré información relevante en tus documentos para responder esto.',
        sources: [],
      });
    }

    // 3. Construimos el contexto con los chunks encontrados
    const context = matches
      .map((chunk: any, i: number) => `[Fuente ${i + 1}] ${chunk.content}`)
      .join('\n\n');

    // 4. Le pedimos a Gemini que responda usando SOLO ese contexto
    const prompt = `Eres un asistente de estudio. Responde la pregunta del usuario basándote ÚNICAMENTE en el siguiente contexto extraído de sus apuntes. Si el contexto no contiene la respuesta, dilo claramente en vez de inventar información.

Contexto:
${context}

Pregunta: ${question}

Respuesta:`;

    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return NextResponse.json({
      answer: response.text,
      sources: matches.map((chunk: any) => ({
        document: chunk.document_name,
        chunkIndex: chunk.chunk_index,
        similarity: chunk.similarity,
        preview: chunk.content.substring(0, 150),
      })),
    });
  } catch (error) {
    console.error('Error procesando la pregunta:', error);
    return NextResponse.json({ error: 'Error al procesar la pregunta' }, { status: 500 });
  }
}