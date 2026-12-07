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

export const DEMO_DATA_NOTICE = import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true'
  ? 'Private staging with synthetic listings. Viewing requests and seller or broker listing submissions are saved for the authorized reviewer. Use fictional contact details.'
  :   'Academic demonstration: synthetic listings and illustrative content. No real aircraft are offered, no transactions occur, and nothing entered is stored or sent.';

/**
 * When VITE_REQUIRE_PUBLICATION_APPROVAL=true, only renderings with a recorded human publication sign-off may appear.
 * No rendering has that sign-off yet, so enabling this hides all concept renderings. Off by default for staging.
 */
export function requirePublicationApproval(): boolean {
  return import.meta.env.VITE_REQUIRE_PUBLICATION_APPROVAL === 'true';
}
