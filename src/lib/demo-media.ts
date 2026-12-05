import manifest from './demo-media-manifest.json';
import { isAcademicDemo } from './demo-mode';

export interface DemoMediaEntry {
  file: string;
  depicts: string;
  matchLevel: 'exact' | 'variant';
  title: string;
  sourceUrl: string;
  creator: string;
  license: string;
  licenseUrl: string | null;
  attributionRequired: boolean;
  modified: string;
  retrievedAt: string;
}

const ENTRIES = manifest.entries as Record<string, DemoMediaEntry>;

export function listDemoMedia(): { aircraftId: string; entry: DemoMediaEntry }[] {
  return Object.entries(ENTRIES).map(([aircraftId, entry]) => ({ aircraftId, entry }));
}

/** Openly licensed exterior photograph for a catalog aircraft; null outside demo mode. */
export function resolveDemoExterior(aircraftId: string): DemoMediaEntry | null {
  return isAcademicDemo() ? ENTRIES[aircraftId] ?? null : null;
}

export function getDemoCreditByUrl(url: string | null | undefined): DemoMediaEntry | null {
  if (!url || !isAcademicDemo()) return null;
  return Object.values(ENTRIES).find((entry) => entry.file === url) ?? null;
}

export function formatDemoCredit(entry: DemoMediaEntry): string {
  const variant = entry.matchLevel === 'variant' ? ` (${entry.depicts})` : '';
  return `Photo: ${entry.creator} · ${entry.license} · Wikimedia Commons${variant}`;
}
