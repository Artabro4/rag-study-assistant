'use client';

import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';

interface Source {
  document: string;
  chunkIndex: number;
  similarity: number;
  preview: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  sourceFragment: number;
  explanation: string;
}

interface DocumentInfo {
  name: string;
  chunkCount: number;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<string>('');

  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
const [askingLoading, setAskingLoading] = useState(false);
  const [scopeSearch, setScopeSearch] = useState(false);

  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  async function fetchDocuments() {
    try {
      const response = await fetch('/api/documents');
      const data = await response.json();
      if (response.ok) {
        setDocuments(data.documents);
        if (data.documents.length > 0 && !selectedDocument) {
          setSelectedDocument(data.documents[0].name);
        }
      }
    } catch (error) {
      console.error('Error cargando documentos:', error);
    }
  }

async function handleDeleteDocument(documentName: string) {
    const confirmed = window.confirm(`Borrar "${documentName}" y todos sus fragmentos?`);
    if (!confirmed) return;

    try {
      const response = await fetch('/api/documents', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentName }),
      });
      if (response.ok) {
        if (selectedDocument === documentName) {
          setSelectedDocument('');
        }
        await fetchDocuments();
      }
    } catch (error) {
      console.error('Error borrando documento:', error);
    }
  }

  useEffect(() => {
    fetchDocuments();
  }, []);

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
        setSelectedDocument(data.documentName);
        await fetchDocuments();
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

    const userMessage: Message = { role: 'user', content: question };
    const historyForApi = messages.map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMessage]);
    setQuestion('');
    setAskingLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: userMessage.content,
          history: historyForApi,
          scopeToDocument: scopeSearch ? selectedDocument : null,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.answer, sources: data.sources || [] },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `Error: ${data.error}` },
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Error de conexion con el servidor.' },
      ]);
    } finally {
      setAskingLoading(false);
    }
  }

  async function handleGenerateQuiz() {
    if (!selectedDocument) {
      setStatus('Selecciona un documento de la lista para generar un quiz.');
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
        body: JSON.stringify({ documentName: selectedDocument }),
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
            <button
              onClick={handleUpload}
              disabled={loading}
              className="bg-ink text-paper font-mono text-xs uppercase tracking-wide
                px-4 py-2 rounded-sm hover:bg-line transition-colors disabled:opacity-50"
            >
              {loading ? 'Procesando...' : 'Archivar documento'}
            </button>
           {status && (
              <p
                className={`font-mono text-xs mt-4 border-t border-border pt-3 ${
                  status.startsWith('Error') ? 'text-wrong' : 'text-muted'
                }`}
              >
                {status}
              </p>
            )}
          </div>
        </div>

        {/* Tarjeta: catalogo */}
        <div className="relative mb-10">
          <div className="absolute -top-3 left-6 bg-ink text-paper font-mono text-xs px-3 py-1 rounded-t-sm">
            catálogo
          </div>
          <div className="bg-card border border-border rounded-sm p-6 pt-8 shadow-[3px_3px_0_var(--border)]">
            {documents.length === 0 ? (
              <p className="font-mono text-xs text-muted">
                Aun no hay documentos archivados.
              </p>
            ) : (
              <div className="space-y-2 mb-4">
                {documents.map((doc) => (
                  <div
                    key={doc.name}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-sm border transition-colors
                      ${selectedDocument === doc.name
                        ? 'border-line bg-paper'
                        : 'border-border bg-card hover:border-line'}`}
                  >
                    <button
                      onClick={() => setSelectedDocument(doc.name)}
                      className="flex-1 text-left flex items-center justify-between min-w-0"
                    >
                      <span className="text-sm text-ink truncate pr-2">{doc.name}</span>
                      <span className="font-mono text-[11px] text-muted whitespace-nowrap">
                        {doc.chunkCount} frag.
                      </span>
                    </button>
                    <button
                      onClick={() => handleDeleteDocument(doc.name)}
                      className="font-mono text-xs text-muted hover:text-wrong px-2 shrink-0"
                      title="Borrar documento"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={handleGenerateQuiz}
              disabled={quizLoading || !selectedDocument}
              className="bg-highlight text-ink font-mono text-xs uppercase tracking-wide
                px-4 py-2 rounded-sm hover:brightness-95 transition disabled:opacity-40"
            >
              {quizLoading ? 'Generando...' : 'Generar quiz del seleccionado'}
            </button>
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
                      <div className="text-sm text-ink/80 leading-snug prose-sm [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-semibold">
                        <ReactMarkdown>{quiz[currentQ].explanation}</ReactMarkdown>
                      </div>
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

        {/* Tarjeta: conversacion */}
        <div className="relative mb-10">
          <div className="absolute -top-3 left-6 bg-highlight text-ink font-mono text-xs px-3 py-1 rounded-t-sm">
            consulta
          </div>
          <div className="bg-card border border-border rounded-sm p-6 pt-8 shadow-[3px_3px_0_var(--border)]">
            {messages.length > 0 && (
              <div className="space-y-5 mb-6">
                {messages.map((msg, i) => (
                  <div key={i}>
                    {msg.role === 'user' ? (
                      <p className="font-mono text-[11px] text-muted mb-1">tu preguntaste</p>
                    ) : (
                      <p className="font-mono text-[11px] text-muted mb-1">respuesta</p>
                    )}
                    <div
                      className={
                        msg.role === 'user'
                          ? 'text-sm text-ink font-medium'
                          : 'text-sm text-ink leading-relaxed border-l-2 border-highlight pl-4 prose-sm [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-semibold [&_p]:mb-2'
                      }
                    >
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 space-y-2 pl-4">
                        {msg.sources.map((source, j) => (
                          <div key={j} className="relative bg-paper border border-border rounded-sm pl-5 pr-3 py-2">
                            <div className="absolute left-0 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-card border border-border" />
                            <div className="absolute left-0 bottom-0 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-card border border-border" />
                            <div className="absolute -right-2 -top-2 rotate-6 bg-card border-2 border-ink rounded-sm px-1.5 py-0.5">
                              <span className="font-mono text-[9px] font-medium text-ink">
                                {(source.similarity * 100).toFixed(0)}%
                              </span>
                            </div>
                            <p className="font-mono text-[10px] text-muted">
                              {source.document} · frag. {source.chunkIndex}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
{selectedDocument && (
              <label className="flex items-center gap-2 mb-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scopeSearch}
                  onChange={(e) => setScopeSearch(e.target.checked)}
                  className="accent-line"
                />
                <span className="font-mono text-[11px] text-muted">
                  Buscar solo en &quot;{selectedDocument}&quot;
                </span>
              </label>
            )}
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
          </div>
        </div>
      </div>
    </main>
  );
}
