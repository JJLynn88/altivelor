import { createElement, useState } from 'react';

const folder = '/media/cabins/hondajet-elite-ii';

export default function HondaJetGroundDisplay() {
  const [mode, setMode] = useState<'club-cabin' | 'seat-detail' | 'model'>('club-cabin');
  const [error, setError] = useState(false);

  return (
    <section aria-label="HondaJet Elite II ground-display model" className="bg-[hsl(var(--navy))]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <h3 className="font-serif text-xl">Ground-display cabin</h3>
        <div className="flex flex-wrap gap-4 text-sm text-[hsl(var(--gold))]">
          <button type="button" aria-pressed={mode === 'club-cabin'} onClick={() => setMode('club-cabin')}>Club cabin</button>
          <button type="button" aria-pressed={mode === 'seat-detail'} onClick={() => setMode('seat-detail')}>Seat &amp; table</button>
          <button type="button" aria-pressed={mode === 'model'} onClick={async () => {
            try {
              await import('@google/model-viewer');
              setError(false);
              setMode('model');
            } catch { setError(true); }
          }}>Explore in 3D</button>
        </div>
      </div>
      {mode === 'model' ? createElement('model-viewer', {
        src: folder + '/ground-display.glb', poster: folder + '/ground-display.webp',
        alt: 'Wingless ground demonstrator cutaway with club seating and a forward flight deck',
        'camera-controls': true, 'camera-orbit': '58deg 62deg auto', 'shadow-intensity': '0.7',
        style: { width: '100%', height: 'clamp(320px, 52vw, 650px)' },
      }) : (
        <img className="w-full" src={folder + (mode === 'club-cabin' ? '/club-cabin-revised.jpg' : '/seat-detail-revised.jpg')} alt={mode === 'club-cabin' ? 'Reconstructed executive club cabin looking forward along the aisle to the cockpit' : 'Reconstructed two-tone club seat and sidewall folding table'} />
      )}
      {error && <p role="status" className="px-5">The interactive viewer could not load. You can download the model below.</p>}
      <p className="px-5 pt-3 text-xs">Altivelor AI reconstruction of the HondaJet Elite II ground-display cabin. Interior details are illustrative.</p>
      <div className="flex flex-wrap gap-5 px-5 py-4 text-sm text-[hsl(var(--gold))]">
        <a href={folder + '/ground-display.glb'} download>Download 3D model</a>
      </div>
    </section>
  );
}
