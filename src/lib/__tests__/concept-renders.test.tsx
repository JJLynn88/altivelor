import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import { resolveAircraftMedia, resolveConceptRender } from '@/lib/aircraft-media-resolver';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';

const byId = (id: string) => SHOWROOM_AIRCRAFT.find((a) => a.id === id)!;

describe('original concept renderings', () => {
  it.each(SHOWROOM_AIRCRAFT.map((a) => a.id))('%s has a shipped, labelled rendering', (id) => {
    const render = resolveConceptRender(byId(id));
    expect(render?.label).toBe('ai-generated');
    expect(existsSync(resolve(__dirname, '../../../public', render!.url.slice(1)))).toBe(true);
  });

  it('falls back to the rendering for exterior media when no photograph is approved', () => {
    expect(resolveAircraftMedia(byId('falcon-10x'), 'Exterior')?.url).toBe('/media/renders/falcon-10x.jpg');
  });

  it('marketing media shows the labelled rendering, never the technical drawing', () => {
    const html = renderToStaticMarkup(<AircraftExteriorMedia aircraft={byId('g700')} />);
    expect(html).toContain('/media/renders/g700.jpg');
    expect(html).toContain('concept rendering');
    expect(html).not.toContain('<svg');
  });

  it('does not invent renderings for unknown models', () => {
    expect(resolveConceptRender({ id: 'not-a-model' })).toBeNull();
  });
});

describe('manufacturer-verified specification overlay', () => {
  it('applies audited values and cites the manufacturer source', () => {
    const g800 = byId('g800');
    expect(g800.maxRangeNm).toBe(8200);
    expect(g800.cabinLengthIn).toBe(562);
    const ref = g800.sourceRefs.find((r) => r.field === 'cabinLengthIn');
    expect(ref?.verified).toBe(true);
    expect(ref?.url).toMatch(/^https:\/\/www\.gulfstream\.com\//);
  });

  it('leaves unaudited aircraft untouched', () => {
    expect(byId('hawker-900xp').cabinLengthIn).toBe(216);
  });
});
