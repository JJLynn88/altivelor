export type MediaCandidate = {
  aircraftId: string;
  aircraftModel: string;
  zone: string;
  mediaCategory: string;
  approvedPath: string | null;
  approvalStatus: 'draft' | 'pending-review' | 'approved' | 'rejected' | 'withdrawn';
  publicationRightsStatus: 'unknown' | 'review-required' | 'approved' | 'restricted' | 'expired' | 'revoked';
  publicationScope: string | null;
  rightsValidUntil: Date | string | null;
  modelVerified: boolean | null;
  confirmedModel: string | null;
  originalSourceUrl: string | null;
  copyrightHolder: string | null;
};

export type ResolvedDatabaseMedia = {
  url: string;
  category: string;
  zone: string;
  sourceUrl: string;
  copyrightHolder: string;
};

const CATEGORY_ALIASES: Record<string, readonly string[]> = {
  exterior: ['exterior'],
  cabin: ['cabin', 'interior', 'main-cabin', 'forward-cabin', 'aft-cabin'],
  'flight-deck': ['flight-deck', 'cockpit'],
  galley: ['galley'],
  lavatory: ['lavatory'],
  baggage: ['baggage'],
  'floor-plan': ['floor-plan'],
};

function publicMediaUrl(approvedPath: string): string | null {
  if (approvedPath.startsWith('/assets/media-approved/')) return approvedPath;
  if (approvedPath.startsWith('/shared-storage/public/assets/media-approved/')) {
    return approvedPath.replace('/shared-storage/public', '');
  }
  return null;
}

function scopeAllows(scope: string | null, territory: string): boolean {
  if (!scope) return false;
  const tokens = scope.toLowerCase().split(/[,:;/|\s]+/).filter(Boolean);
  if (!tokens.includes('showroom') && !tokens.includes('public')) return false;
  return tokens.includes(territory.toLowerCase()) || tokens.includes('global') || tokens.includes('worldwide');
}

export function resolveDatabaseMedia(
  candidates: readonly MediaCandidate[],
  aircraftId: string,
  confirmedModel: string,
  category: string,
  territory = 'global',
  now = new Date(),
): ResolvedDatabaseMedia[] {
  const aliases = CATEGORY_ALIASES[category.toLowerCase()] ?? [category.toLowerCase()];

  return candidates.flatMap((candidate) => {
    if (!aliases.includes(candidate.mediaCategory.toLowerCase())) return [];
    if (candidate.aircraftId !== aircraftId) return [];
    if (!candidate.modelVerified || candidate.confirmedModel !== confirmedModel) return [];
    if (candidate.approvalStatus !== 'approved') return [];
    if (candidate.publicationRightsStatus !== 'approved') return [];
    if (!scopeAllows(candidate.publicationScope, territory)) return [];

    if (candidate.rightsValidUntil !== null) {
      const expiresAt = candidate.rightsValidUntil instanceof Date
        ? candidate.rightsValidUntil
        : new Date(candidate.rightsValidUntil);
      if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() < now.getTime()) return [];
    }

    if (!candidate.originalSourceUrl || !candidate.copyrightHolder) return [];
    const url = publicMediaUrl(candidate.approvedPath ?? '');
    if (!url) return [];

    return [{
      url,
      category: candidate.mediaCategory,
      zone: candidate.zone,
      sourceUrl: candidate.originalSourceUrl,
      copyrightHolder: candidate.copyrightHolder,
    }];
  });
}
