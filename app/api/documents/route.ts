import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { NextRequest } from 'next/server';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('chunks')
      .select('document_name');

    if (error) {
      return NextResponse.json({ error: 'Error al listar documentos' }, { status: 500 });
    }

    // Contamos cuantos chunks tiene cada documento, sin duplicados
    const counts = new Map<string, number>();
    for (const row of data) {
      counts.set(row.document_name, (counts.get(row.document_name) || 0) + 1);
    }

    const documents = Array.from(counts.entries()).map(([name, chunkCount]) => ({
      name,
      chunkCount,
    }));

    return NextResponse.json({ documents });
  } catch (error) {
    return NextResponse.json({ error: 'Error al listar documentos' }, { status: 500 });
  }
}



export async function DELETE(request: NextRequest) {
  try {
    const { documentName } = await request.json();

    if (!documentName) {
      return NextResponse.json({ error: 'No se especifico ningun documento' }, { status: 400 });
    }

    const { error } = await supabase
      .from('chunks')
      .delete()
      .eq('document_name', documentName);

    if (error) {
      return NextResponse.json({ error: 'Error al borrar el documento' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Error al borrar el documento' }, { status: 500 });
  }
}