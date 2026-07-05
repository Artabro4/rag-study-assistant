import { NextRequest, NextResponse } from 'next/server';
import { generateEmbedding } from '@/lib/embeddings';
import { supabase } from '@/lib/supabase';
import { gemini } from '@/lib/gemini';

interface HistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(request: NextRequest) {
  try {
    const { question, history, scopeToDocument } = await request.json();

    if (!question) {
      return NextResponse.json({ error: 'No se recibio ninguna pregunta' }, { status: 400 });
    }

    const questionEmbedding = await generateEmbedding(question, 'RETRIEVAL_QUERY');

    const { data: matches, error } = await supabase.rpc('match_chunks', {
      query_embedding: questionEmbedding,
      match_threshold: 0.5,
      match_count: 5,
      filter_document: scopeToDocument || null,
    });

    if (error) {
      return NextResponse.json({ error: 'Error al buscar informacion relevante' }, { status: 500 });
    }

    if (!matches || matches.length === 0) {
      return NextResponse.json({
        answer: 'No encontre informacion relevante en tus documentos para responder esto.',
        sources: [],
      });
    }

    const context = matches
      .map((chunk: any, i: number) => `[Fuente ${i + 1}] ${chunk.content}`)
      .join('\n\n');

    // Construimos el historial en el formato que espera Gemini:
    // una lista alternada de turnos "user" y "model"
    const previousTurns = ((history as HistoryTurn[]) || []).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    }));

    const systemInstruction = `Eres un asistente de estudio. Responde basandote UNICAMENTE en el contexto proporcionado en cada pregunta. Si el contexto no contiene la respuesta, dilo claramente en vez de inventar. Ten en cuenta el historial de la conversacion para entender preguntas de seguimiento.`;

    const currentTurn = {
      role: 'user',
      parts: [{ text: `Contexto:\n${context}\n\nPregunta: ${question}` }],
    };

    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [...previousTurns, currentTurn],
      config: {
        systemInstruction: systemInstruction,
      },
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
    return NextResponse.json(
      { error: 'No se pudo generar una respuesta ahora. Espera unos segundos e inténtalo de nuevo.' },
      { status: 500 }
    );
  }
}