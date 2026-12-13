import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { glmSnippet } from '../core/codegen/glm';
import { tokenize } from '../core/codegen/highlight';
import { threeSnippet } from '../core/codegen/three';
import { pipelineStore, toPipeline } from '../store/pipelineStore';
import { playbackStore } from '../store/playbackStore';
import { Splitter } from './Splitter';

type Language = 'three' | 'glm';

const LANGUAGES: { id: Language; label: string }[] = [
  { id: 'three', label: 'Three.js' },
  { id: 'glm', label: 'OpenGL / GLM' },
];

export function CodeDrawer() {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<Language>('three');
  const [copied, setCopied] = useState(false);
  const blocks = useStore(pipelineStore, (s) => s.blocks);
  const mode = useStore(playbackStore, (s) => s.mode);
  const closeButton = useRef<HTMLButtonElement>(null);

  const code = useMemo(() => {
    const pipeline = toPipeline(blocks);
    return language === 'three' ? threeSnippet(pipeline, mode) : glmSnippet(pipeline);
  }, [blocks, mode, language]);

  const tokens = useMemo(() => tokenize(code, language === 'three' ? 'javascript' : 'cpp'), [code, language]);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const note =
    language === 'glm'
      ? 'GLM multiplies on the right, so calls are written last step first: the local reading’s order, whichever reading is selected.'
      : `Written for the ${mode} reading. Switch the reading to see the other way to write the same matrix.`;

  return (
    <>
      <button
        type="button"
        className="header-button"
        data-tour="code"
        aria-expanded={open}
        aria-controls="code-drawer"
        onClick={() => setOpen((value) => !value)}
      >
        Code
      </button>

      {open && (
        <aside id="code-drawer" className="code-drawer" aria-label="Generated code">
          <Splitter
            sizeKey="codeWidth"
            orientation="vertical"
            growth={-1}
            label="Resize the code drawer"
            className="splitter-code"
          />
          <div className="code-drawer-bar">
            <div className="code-languages">
              {LANGUAGES.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={language === id} onClick={() => setLanguage(id)}>
                  {label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => void copy()}>
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
            <button ref={closeButton} type="button" aria-label="Close code drawer" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <p className="code-note">{note}</p>
          <pre className="code-block" tabIndex={0}>
            <code>
              {tokens.map((token, index) =>
                token.kind === 'plain' ? (
                  token.text
                ) : (
                  <span key={index} className={`tok-${token.kind}`}>
                    {token.text}
                  </span>
                ),
              )}
            </code>
          </pre>
        </aside>
      )}
    </>
  );
}