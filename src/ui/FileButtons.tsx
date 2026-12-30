import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { MAX_FILE_BYTES, parsePipelineFile, saveFileName, serializePipeline } from '../core/pipeline/saveFile';
import { currentSave, openSave } from '../store/savedPipeline';

const MESSAGE_MS = 6000;

type Message = { text: string; tone: 'ok' | 'error' };

export function FileButtons() {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => window.clearTimeout(timer);
  }, [message]);

  const save = () => {
    const name = saveFileName(new Date());
    const blob = new Blob([serializePipeline(currentSave())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setMessage({ text: `Saved ${name}`, tone: 'ok' });
  };

  const open = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setMessage({ text: `Couldn’t open ${file.name}: it’s too big to be a FrameTrace pipeline.`, tone: 'error' });
      return;
    }
    const result = parsePipelineFile(await file.text());
    if (!result.ok) {
      setMessage({ text: `Couldn’t open ${file.name}: ${result.error}`, tone: 'error' });
      return;
    }
    openSave(result.saved);
    setMessage({ text: `Opened ${file.name}. Undo brings back your previous steps.`, tone: 'ok' });
  };

  return (
    <div className="file-buttons" data-tour="file">
      <span className={`file-message is-${message?.tone ?? 'ok'}`} role="status" aria-live="polite">
        {message?.text}
      </span>
      <button type="button" onClick={save} title="Download this pipeline, object and reading as a .json file">
        Save
      </button>
      <button type="button" onClick={() => input.current?.click()} title="Open a saved .json pipeline">
        Open
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => void open(event)}
      />
    </div>
  );
}