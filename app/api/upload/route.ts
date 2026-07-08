import { NextRequest, NextResponse } from 'next/server';
import { PDFParse } from 'pdf-parse';
import { chunkText } from '@/lib/chunking';
import { generateEmbedding } from '@/lib/embeddings';
import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No se recibió ningún archivo' }, { status: 400 });
    }
if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'El archivo debe ser un PDF.' }, { status: 400 });
    }

    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: 'El PDF es demasiado grande (máximo 20 MB).' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();

    const chunks = chunkText(result.text, file.name);

    console.log(`--- Documento: ${file.name} ---`);
    console.log(`Total de chunks generados: ${chunks.length}`);
    console.log('Generando embeddings y guardando en Supabase...');

    // Procesamos cada chunk: generamos su embedding y lo guardamos
    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk.text, 'RETRIEVAL_DOCUMENT');

      const { error } = await supabase.from('chunks').insert({
        document_name: chunk.documentName,
        chunk_index: chunk.chunkIndex,
        content: chunk.text,
        embedding: embedding,
      });

      if (error) {
        console.error(`Error guardando chunk ${chunk.chunkIndex}:`, error);
      } else {
        console.log(`✅ Chunk ${chunk.chunkIndex} guardado con embedding (${embedding.length} dimensiones)`);
      }
    }

    return NextResponse.json({
      success: true,
      textLength: result.text.length,
      totalChunks: chunks.length,
documentName: file.name,
      message: 'Chunks guardados con embeddings en Supabase',
    });
  } catch (error) {
    console.error('Error procesando el PDF:', error);

    const message = error instanceof Error ? error.message : '';

    if (message.includes('Invalid PDF') || message.includes('bad XRef')) {
      return NextResponse.json(
        { error: 'El archivo parece estar dañado o no es un PDF válido. Prueba con otro archivo.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'No se pudo procesar el documento. Inténtalo de nuevo en unos segundos.' },
      { status: 500 }
    );
  }
}