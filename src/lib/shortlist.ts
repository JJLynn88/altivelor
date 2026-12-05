/** Showroom shortlist (browser-local sandbox storage; nothing is sent anywhere). One key shared by every surface. */
export const SHORTLIST_KEY = 'altivelor_showroom_shortlist';

export function getShortlist(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SHORTLIST_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Toggle an aircraft; returns true when it is now saved. */
export function toggleShortlist(id: string): boolean {
  const list = getShortlist();
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
  else list.push(id);
  localStorage.setItem(SHORTLIST_KEY, JSON.stringify(list));
  return index < 0;
}
