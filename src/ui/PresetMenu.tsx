// Loads concept presets as a dropdown menu
import { useStore } from 'zustand';
import { pipelinesEqual } from '../core/pipeline/compare';
import { otherVariant, PRESET_IDS, PRESETS, type VariantIndex } from '../core/presets';
import { pipelineStore, toPipeline } from '../store/pipelineStore';
import { presetStore, type ActivePreset } from '../store/presetStore';

const VARIANTS: readonly VariantIndex[] = [0, 1];

export function PresetMenu() {
  const active = useStore(presetStore, (s) => s.active);
  const { load, close } = presetStore.getState();

  return (
    <section className="presets" data-tour="presets" aria-label="Concept presets">
      <label className="presets-picker">
        <span>Concept</span>
        <select
          value={active?.id ?? ''}
          onChange={(event) => {
            const id = PRESET_IDS.find((p) => p === event.target.value);
            if (id) load(id, 0);
            else close();
          }}
        >
          <option value="">Choose a concept…</option>
          {PRESET_IDS.map((id) => (
            <option key={id} value={id}>
              {PRESETS[id].title}
            </option>
          ))}
        </select>
      </label>
      {active && <PresetCard active={active} />}
    </section>
  );
}

function PresetCard({ active }: { active: ActivePreset }) {
  const showGhost = useStore(presetStore, (s) => s.showGhost);
  const blocks = useStore(pipelineStore, (s) => s.blocks);
  const { load, setShowGhost, close } = presetStore.getState();

  const preset = PRESETS[active.id];
  const variant = preset.variants[active.variant];
  const other = preset.variants[otherVariant(active.variant)];
  const edited = !pipelinesEqual(toPipeline(blocks), variant.pipeline);

  return (
    <div className="preset-card">
      <div className="preset-card-header">
        <h3>{preset.title}</h3>
        <button type="button" className="icon-button" onClick={close} aria-label="Close this concept">
          ✕
        </button>
      </div>
      <p className="hint">{preset.summary}</p>
      <div className="segmented" role="group" aria-label="Version">
        {VARIANTS.map((index) => (
          <button
            key={index}
            type="button"
            aria-pressed={active.variant === index && !edited}
            onClick={() => load(active.id, index)}
          >
            {preset.variants[index].label}
          </button>
        ))}
      </div>
      <p className="preset-formula">{variant.formula}</p>
      <p className="preset-note">{variant.note}</p>
      {edited && <p className="preset-edited">You’ve changed the steps. Pick a version above to load it again.</p>}
      <label className="preset-ghost">
        <input type="checkbox" checked={showGhost} onChange={(event) => setShowGhost(event.target.checked)} />
        Show “{other.label}” as a ghost
      </label>
    </div>
  );
}