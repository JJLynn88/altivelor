import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import { resolveAircraftMedia, resolveConceptRender } from '@/lib/aircraft-media-resolver';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';

const byId = (id: string) => SHOWROOM_AIRCRAFT.find((a) => a.id === id)!;

describe('original concept renderings', () => {
  it.each(['g700', 'global-7500', 'falcon-10x'])('%s has a shipped, labelled rendering', (id) => {
    const render = resolveConceptRender(byId(id));
    expect(render?.label).toBe('ai-generated');
    expect(existsSync(resolve(__dirname, '../../../public', render!.url.slice(1)))).toBe(true);
  });

  it('falls back to the rendering for exterior media when no photograph is approved', () => {
    expect(resolveAircraftMedia(byId('falcon-10x'), 'Exterior')?.url).toBe('/media/renders/falcon-10x.jpg');
  });

  it('marketing media shows the labelled rendering, never the technical drawing', () => {
    const html = renderToStaticMarkup(<AircraftExteriorMedia aircraft={byId('g700')} preferRender />);
    expect(html).toContain('/media/renders/g700.jpg');
    expect(html).toContain('concept rendering');
    expect(html).not.toContain('<svg');
  });

  it('does not invent renderings for other models', () => {
    expect(resolveConceptRender(byId('g500'))).toBeNull();
  });
});
