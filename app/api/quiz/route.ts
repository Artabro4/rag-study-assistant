import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { gemini } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const { documentName } = await request.json();
console.log('Documento recibido en /api/quiz:', JSON.stringify(documentName));

    if (!documentName) {
      return NextResponse.json({ error: 'No se especificó ningún documento' }, { status: 400 });
    }

    // 1. Traemos todos los chunks de ese documento, en orden
    const { data: chunks, error } = await supabase
      .from('chunks')
      .select('chunk_index, content')
      .eq('document_name', documentName)
      .order('chunk_index', { ascending: true });

    if (error || !chunks || chunks.length === 0) {
      return NextResponse.json({ error: 'No se encontraron fragmentos de ese documento' }, { status: 404 });
    }

    // 2. Construimos el material de referencia, etiquetando cada fragmento
    const material = chunks
      .map((c) => `[frag. ${c.chunk_index}] ${c.content}`)
      .join('\n\n');

    // 3. Le pedimos a Gemini que genere el quiz en formato JSON estricto
    const prompt = `Eres un generador de quizzes de estudio. A partir del siguiente material, genera 5 preguntas tipo test (opción múltiple, 4 opciones cada una, solo una correcta).

Material:
${material}

Responde ÚNICAMENTE con un JSON válido, sin texto adicional ni bloques de código, con esta estructura exacta:
[
  {
    "question": "texto de la pregunta",
    "options": ["opción A", "opción B", "opción C", "opción D"],
    "correctIndex": 0,
    "sourceFragment": 0,
    "explanation": "breve explicación de por qué es correcta"
  }
]`;

    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    // 4. Limpiamos la respuesta por si viene envuelta en bloques de código
    const rawText = response.text ?? '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const quiz = JSON.parse(cleaned);

    return NextResponse.json({ quiz });
  } catch (error) {
    console.error('Error generando el quiz:', error);
    return NextResponse.json({ error: 'Error al generar el quiz' }, { status: 500 });
  }
}