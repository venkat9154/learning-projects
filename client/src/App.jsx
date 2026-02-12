import { useMemo, useState } from 'react';

const MODES = [
  { label: '✏️ Correct only', value: 'correct_only' },
  { label: '🎓 Correct + Explain mistakes', value: 'correct_explain' },
  { label: '💼 Professional rewrite', value: 'professional_rewrite' },
  { label: '🪶 Simplify sentence', value: 'simplify' }
];

const MISTAKE_STYLES = {
  spelling: 'decoration-red-400 bg-red-500/15',
  grammar: 'decoration-amber-300 bg-amber-500/15',
  style: 'decoration-sky-300 bg-sky-500/15'
};

function buildSegments(text, mistakes) {
  if (!mistakes.length) {
    return [{ text, mistake: null }];
  }

  const sorted = [...mistakes]
    .filter((m) => m.start >= 0 && m.end > m.start)
    .sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;

  for (const mistake of sorted) {
    if (mistake.start > cursor) {
      segments.push({ text: text.slice(cursor, mistake.start), mistake: null });
    }
    const safeEnd = Math.min(mistake.end, text.length);
    segments.push({ text: text.slice(mistake.start, safeEnd), mistake });
    cursor = safeEnd;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), mistake: null });
  }

  return segments;
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [output, setOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [languageMode, setLanguageMode] = useState('auto');
  const [mode, setMode] = useState('correct_only');
  const [viewMode, setViewMode] = useState('side');
  const [englishVariant, setEnglishVariant] = useState('us');
  const [error, setError] = useState('');

  const characterCount = inputText.length;

  const segments = useMemo(() => {
    if (!output) {
      return [];
    }
    return buildSegments(output.original_text, output.mistakes || []);
  }, [output]);

  const onCheckGrammar = async () => {
    if (!inputText.trim()) {
      setError('Please paste text first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:8787/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          language: languageMode,
          mode,
          englishVariant
        })
      });

      if (!response.ok) {
        throw new Error('Could not process text.');
      }

      const data = await response.json();
      setOutput(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const applyCorrection = (mistake) => {
    const nextText =
      inputText.slice(0, mistake.start) +
      mistake.correction +
      inputText.slice(mistake.end);
    setInputText(nextText);
  };

  const downloadText = () => {
    if (!output?.corrected_text) {
      return;
    }

    const blob = new Blob([output.corrected_text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'corrected-text.txt';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async () => {
    if (!output?.corrected_text) {
      return;
    }
    await navigator.clipboard.writeText(output.corrected_text);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <section className="max-w-6xl mx-auto space-y-4">
        <header>
          <h1 className="text-2xl font-semibold">AI Grammar + Spelling Assistant</h1>
          <p className="text-slate-400 text-sm">English + తెలుగు corrections with explainable suggestions.</p>
        </header>

        <div className="grid md:grid-cols-4 gap-3">
          <select className="bg-slate-900 rounded-lg px-3 py-2 border border-slate-700" value={languageMode} onChange={(e) => setLanguageMode(e.target.value)}>
            <option value="auto">Auto detect language</option>
            <option value="english">English</option>
            <option value="telugu">Telugu</option>
          </select>

          <select className="bg-slate-900 rounded-lg px-3 py-2 border border-slate-700" value={mode} onChange={(e) => setMode(e.target.value)}>
            {MODES.map((entry) => (
              <option key={entry.value} value={entry.value}>{entry.label}</option>
            ))}
          </select>

          <select className="bg-slate-900 rounded-lg px-3 py-2 border border-slate-700" value={englishVariant} onChange={(e) => setEnglishVariant(e.target.value)}>
            <option value="us">English spelling: US</option>
            <option value="uk">English spelling: UK</option>
          </select>

          <button className="bg-violet-500 hover:bg-violet-400 transition rounded-lg px-3 py-2 font-medium disabled:opacity-60" disabled={loading} onClick={onCheckGrammar}>
            {loading ? 'Checking…' : 'Check Grammar'}
          </button>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex justify-between items-center mb-2 text-sm text-slate-400">
            <span>Paste your text ({characterCount}/5000+)</span>
            <div className="flex gap-2">
              <button className={`px-2 py-1 rounded ${viewMode === 'side' ? 'bg-slate-700' : 'bg-slate-800'}`} onClick={() => setViewMode('side')}>Side-by-side</button>
              <button className={`px-2 py-1 rounded ${viewMode === 'inline' ? 'bg-slate-700' : 'bg-slate-800'}`} onClick={() => setViewMode('inline')}>Inline view</button>
            </div>
          </div>
          <textarea
            className="w-full min-h-48 bg-slate-950 border border-slate-800 rounded-lg p-3 focus:outline-none focus:ring focus:ring-violet-700"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type or paste English / తెలుగు text here..."
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        {output && (
          <section className={`grid gap-4 ${viewMode === 'side' ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
            <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="text-lg font-medium mb-3">Original with highlights</h2>
              <p className="whitespace-pre-wrap leading-7">
                {segments.map((segment, idx) => {
                  if (!segment.mistake) {
                    return <span key={idx}>{segment.text}</span>;
                  }

                  const mistakeType = segment.mistake.type || 'grammar';
                  return (
                    <span
                      key={idx}
                      className={`underline decoration-2 cursor-pointer ${MISTAKE_STYLES[mistakeType] || MISTAKE_STYLES.grammar}`}
                      title={`${segment.mistake.explanation} → ${segment.mistake.correction}`}
                      onClick={() => applyCorrection(segment.mistake)}
                    >
                      {segment.text}
                    </span>
                  );
                })}
              </p>

              <ul className="mt-4 space-y-2 text-sm">
                {(output.mistakes || []).map((mistake, idx) => (
                  <li key={idx} className="bg-slate-950 rounded p-2 border border-slate-800">
                    <p className="font-medium">{mistake.original} → {mistake.correction}</p>
                    <p className="text-slate-400">{mistake.explanation}</p>
                    <button className="text-violet-300 mt-1" onClick={() => applyCorrection(mistake)}>Apply suggestion</button>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-lg font-medium">Corrected text</h2>
                <div className="flex gap-2">
                  <button className="text-sm bg-slate-800 px-2 py-1 rounded" onClick={copyText}>Copy to Clipboard</button>
                  <button className="text-sm bg-slate-800 px-2 py-1 rounded" onClick={downloadText}>Download .txt</button>
                </div>
              </div>
              <textarea className="w-full min-h-72 bg-slate-950 border border-slate-800 rounded-lg p-3" readOnly value={output.corrected_text} />
              <p className="text-xs text-slate-400 mt-2">Detected language: {output.detected_language}</p>
            </article>
          </section>
        )}
      </section>
    </main>
  );
}
