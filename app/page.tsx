'use client';

import { useState } from 'react';

interface Source {
  document: string;
  chunkIndex: number;
  similarity: number;
  preview: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  sourceFragment: number;
  explanation: string;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [lastDocument, setLastDocument] = useState<string>('');

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [askingLoading, setAskingLoading] = useState(false);

  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  async function handleUpload() {
    if (!file) {
      setStatus('Selecciona un archivo PDF primero.');
      return;
    }
    setLoading(true);
    setStatus('Subiendo y procesando...');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await response.json();
      if (response.ok) {
        setStatus(`Archivado: ${data.totalChunks} fragmentos indexados.`);
        setLastDocument(data.documentName);
      } else {
        setStatus(`Error: ${data.error}`);
      }
    } catch (error) {
      setStatus('Error de conexion con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAsk() {
    if (!question.trim()) return;
    setAskingLoading(true);
    setAnswer('');
    setSources([]);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const data = await response.json();
      if (response.ok) {
        setAnswer(data.answer);
        setSources(data.sources || []);
      } else {
        setAnswer(`Error: ${data.error}`);
      }
    } catch (error) {
      setAnswer('Error de conexion con el servidor.');
    } finally {
      setAskingLoading(false);
    }
  }

  async function handleGenerateQuiz() {
    if (!lastDocument) {
      setStatus('Primero archiva un documento para poder generar un quiz.');
      return;
    }
    setQuizLoading(true);
    setQuiz([]);
    setCurrentQ(0);
    setSelected(null);
    setScore(0);
    try {
      const response = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentName: lastDocument }),
      });
      const data = await response.json();
      if (response.ok) {
        setQuiz(data.quiz);
      } else {
        setStatus(`Error generando quiz: ${data.error}`);
      }
    } catch (error) {
      setStatus('Error de conexion al generar el quiz.');
    } finally {
      setQuizLoading(false);
    }
  }

  function handleSelectOption(index: number) {
    if (selected !== null) return;
    setSelected(index);
    if (index === quiz[currentQ].correctIndex) {
      setScore((s) => s + 1);
    }
  }

  function handleNextQuestion() {
    setSelected(null);
    setCurrentQ((q) => q + 1);
  }

  return (
    <main className="min-h-screen px-6 py-16">
      <div className="mx-auto max-w-2xl">
        <div className="mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-muted">
            Ficha de estudio · Ref. 2026-RAG
          </p>
          <h1 className="font-display text-4xl font-medium text-ink mt-2">
            Study Assistant
          </h1>
          <p className="font-mono text-xs text-muted mt-2">
            Cada respuesta se rastrea hasta su fragmento de origen.
          </p>
        </div>

        {/* Tarjeta: subir apuntes */}
        <div className="relative mb-10">
          <div className="absolute -top-3 left-6 bg-line text-paper font-mono text-xs px-3 py-1 rounded-t-sm">
            apuntes
          </div>
          <div className="bg-card border border-border rounded-sm p-6 pt-8 shadow-[3px_3px_0_var(--border)]">
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-sm font-mono text-ink mb-4
                file:mr-4 file:py-2 file:px-4 file:rounded-sm file:border-0
                file:bg-paper file:text-ink file:font-mono file:text-xs
                file:cursor-pointer hover:file:bg-border"
            />
            <div className="flex gap-3">
              <button
                onClick={handleUpload}
                disabled={loading}
                className="bg-ink text-paper font-mono text-xs uppercase tracking-wide
                  px-4 py-2 rounded-sm hover:bg-line transition-colors disabled:opacity-50"
              >
                {loading ? 'Procesando...' : 'Archivar documento'}
              </button>
              <button
                onClick={handleGenerateQuiz}
                disabled={quizLoading || !lastDocument}
                className="bg-highlight text-ink font-mono text-xs uppercase tracking-wide
                  px-4 py-2 rounded-sm hover:brightness-95 transition disabled:opacity-40"
              >
                {quizLoading ? 'Generando...' : 'Generar quiz'}
              </button>
            </div>
            {status && (
              <p className="font-mono text-xs text-muted mt-4 border-t border-border pt-3">
                {status}
              </p>
            )}
          </div>
        </div>

        {/* Tarjeta: quiz */}
        {quiz.length > 0 && (
          <div className="relative mb-10">
            <div className="absolute -top-3 left-6 bg-wrong text-paper font-mono text-xs px-3 py-1 rounded-t-sm">
              autoevaluación
            </div>
            <div className="bg-card border border-border rounded-sm p-6 pt-8 shadow-[3px_3px_0_var(--border)]">
              {currentQ < quiz.length ? (
                <>
                  <p className="font-mono text-[11px] text-muted mb-3">
                    Pregunta {currentQ + 1} de {quiz.length}
                  </p>
                  <p className="text-sm font-medium text-ink mb-4">
                    {quiz[currentQ].question}
                  </p>
                  <div className="space-y-2 mb-4">
                    {quiz[currentQ].options.map((opt, i) => {
                      const isCorrect = i === quiz[currentQ].correctIndex;
                      const isSelected = i === selected;
                      let cls = 'w-full text-left text-sm px-3 py-2 rounded-sm border transition-colors ';
                      if (selected === null) {
                        cls += 'border-border hover:border-line bg-paper';
                      } else if (isCorrect) {
                        cls += 'border-highlight bg-highlight/30 text-ink';
                      } else if (isSelected) {
                        cls += 'border-wrong bg-wrong/10 text-wrong';
                      } else {
                        cls += 'border-border bg-paper text-muted';
                      }
                      return (
                        <button key={i} onClick={() => handleSelectOption(i)} className={cls}>
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selected !== null && (
                    <div className="border-l-2 border-highlight pl-4 mb-4">
                      <p className="font-mono text-[11px] text-muted mb-1">
                        frag. {quiz[currentQ].sourceFragment}
                      </p>
                      <p className="text-sm text-ink/80 leading-snug">
                        {quiz[currentQ].explanation}
                      </p>
                    </div>
                  )}

                  {selected !== null && (
                    <button
                      onClick={handleNextQuestion}
                      className="bg-ink text-paper font-mono text-xs uppercase tracking-wide
                        px-4 py-2 rounded-sm hover:bg-line transition-colors"
                    >
                      {currentQ + 1 < quiz.length ? 'Siguiente' : 'Ver resultado'}
                    </button>
                  )}
                </>
              ) : (
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-muted mb-2">
                    Resultado
                  </p>
                  <p className="font-display text-3xl text-ink">
                    {score} / {quiz.length}
                  </p>
                  <p className="text-sm text-muted mt-2">
                    {score === quiz.length
                      ? 'Puntuacion perfecta.'
                      : 'Repasa los fragmentos citados arriba para reforzar lo que fallaste.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tarjeta: preguntas */}
        <div className="relative mb-10">
          <div className="absolute -top-3 left-6 bg-highlight text-ink font-mono text-xs px-3 py-1 rounded-t-sm">
            consulta
          </div>
          <div className="bg-card border border-border rounded-sm p-6 pt-8 shadow-[3px_3px_0_var(--border)]">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
              placeholder="¿Que es el modelo OSI?"
              className="w-full bg-paper border border-border rounded-sm px-3 py-2 mb-4
                text-sm text-ink placeholder:text-muted focus:outline-none focus:border-line"
            />
            <button
              onClick={handleAsk}
              disabled={askingLoading}
              className="bg-ink text-paper font-mono text-xs uppercase tracking-wide
                px-4 py-2 rounded-sm hover:bg-line transition-colors disabled:opacity-50"
            >
              {askingLoading ? 'Buscando...' : 'Preguntar'}
            </button>

            {answer && (
              <div className="mt-6 border-l-2 border-highlight pl-4">
                <p className="font-mono text-xs uppercase tracking-widest text-muted mb-2">
                  Respuesta
                </p>
                <p className="text-sm text-ink leading-relaxed">{answer}</p>
              </div>
            )}
          </div>
        </div>

        {sources.length > 0 && (
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted mb-4">
              Resguardos citados
            </p>
            <div className="space-y-4">
              {sources.map((source, i) => (
                <div key={i} className="relative bg-card border border-border rounded-sm pl-6 pr-4 py-4">
                  <div className="absolute left-0 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper border border-border" />
                  <div className="absolute left-0 bottom-0 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-paper border border-border" />
                  <div className="absolute -right-2 -top-2 rotate-6 bg-card border-2 border-ink rounded-sm px-2 py-0.5">
                    <span className="font-mono text-[10px] font-medium text-ink">
                      {(source.similarity * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-muted mb-1">
                    N.º {String(i + 1).padStart(2, '0')} · {source.document} · frag. {source.chunkIndex}
                  </p>
                  <p className="text-sm text-ink/80 leading-snug">{source.preview}...</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
