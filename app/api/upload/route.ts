import { NextRequest, NextResponse } from 'next/server';
import { PDFParse } from 'pdf-parse';
import { chunkText } from '@/lib/chunking';
import { generateEmbedding } from '@/lib/embeddings';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No se recibió ningún archivo' }, { status: 400 });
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
    return NextResponse.json({ error: 'Error al procesar el PDF' }, { status: 500 });
  }
}