/**
 * Academic demonstration mode.
 *
 * Off by default. When VITE_ACADEMIC_DEMO=true the site may show openly licensed
 * photographs, original illustrations and clearly labelled synthetic listings so a
 * private presentation does not depend on manufacturer photography agreements.
 * The flag carries no secret and must stay unset for public production builds, where
 * the verified-media and listing-approval safeguards remain the only path to publication.
 */
export function isAcademicDemo(): boolean {
  return import.meta.env.VITE_ACADEMIC_DEMO === 'true';
}

export const DEMO_DATA_NOTICE =
  'Academic demonstration: synthetic listings and illustrative content. No real aircraft are offered, no transactions occur, and nothing entered is stored or sent.';
