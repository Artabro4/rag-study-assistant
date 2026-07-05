export interface Chunk {
  text: string;
  chunkIndex: number;
  documentName: string;
}

export function chunkText(
  text: string,
  documentName: string,
  chunkSize: number = 500,
  overlap: number = 50
): Chunk[] {
  // 1. Dividimos el texto en palabras individuales
  const words = text.split(/\s+/).filter((w) => w.length > 0);

  const chunks: Chunk[] = [];
  let startIndex = 0;
  let chunkIndex = 0;

  while (startIndex < words.length) {
    // 2. Tomamos un "trozo" de palabras del tamaño que definimos (chunkSize)
    const endIndex = Math.min(startIndex + chunkSize, words.length);
    const chunkWords = words.slice(startIndex, endIndex);
    const chunkContent = chunkWords.join(' ');

    chunks.push({
      text: chunkContent,
      chunkIndex: chunkIndex,
      documentName: documentName,
    });

    // 3. Avanzamos el punto de inicio, pero restando el overlap
    //    para que el siguiente chunk repita un poco del anterior
    startIndex += chunkSize - overlap;
    chunkIndex++;
  }

  return chunks;
}