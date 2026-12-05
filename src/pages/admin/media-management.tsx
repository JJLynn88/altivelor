/**
 * Altivelor — Administrator Media Management
 * Directive 012A: Photography verification, classification and replacement
 * without modifying source code.
 *
 * Access: requires ADMIN_API_KEY header on all write operations.
 * This page is not linked from public navigation.
 */

import { useState, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import {
  CheckCircle, Clock, AlertTriangle, Upload, ExternalLink,
  ChevronDown, ChevronUp, Filter, Search, Camera,
  FileCheck, XCircle, FileClock, FileEdit, Building2, Mail,
} from 'lucide-react';
import {
  SHOWROOM_AIRCRAFT,
  type ShowroomAircraft,
  type PhotoTier,
  type PhotoClassification,
} from '@/lib/showroom-data';
import { admin_media_management } from 'virtual:content';

// ─── Types ────────────────────────────────────────────────────────────────────

type ApprovalStatus = 'draft' | 'pending-review' | 'approved' | 'rejected';

interface MediaRecord {
  aircraftId: string;
  aircraftName: string;
  zone: string;
  description: string;
  slot: string;
  available: boolean;
  classification: PhotoClassification;
  /** Approval workflow status — stored in localStorage for admin session */
  approvalStatus?: ApprovalStatus;
}

// ─── Manufacturer outreach register ───────────────────────────────────────────

interface ManufacturerContact {
  manufacturer: string;
  website: string;
  mediaContactPath: string;
  aircraft: string[];
  missingAssets: string[];
  notes: string;
}

const MANUFACTURER_REGISTER: ManufacturerContact[] = [
  {
    manufacturer: 'Gulfstream Aerospace',
    website: 'https://www.gulfstream.com',
    mediaContactPath: '/en/media/',
    aircraft: ['G280', 'G500', 'G600', 'G650ER', 'G700', 'G800'],
    missingAssets: [
      'G700 — Dining and Conference (model-specific)',
      'G700 — Private Suite (model-specific)',
      'G700 — Galley (model-specific)',
      'G700 — Lavatory/Shower (model-specific)',
      'G700 — Master Suite floor plan artwork',
      'G700 — Ultragalley floor plan artwork',
      'G700 — Forward Galley floor plan artwork',
      'G280 — All 8 media zones (model-specific)',
      'G280 — Floor plan artwork (2 configurations)',
      'G500 — Aft Cabin, Galley (model-specific)',
      'G600 — All 4 media zones (model-specific)',
      'G650ER — All 4 media zones (model-specific)',
      'G800 — All media zones (model-specific)',
    ],
    notes: 'Gulfstream media library at gulfstream.com/en/media/. Virtual tour for G700 confirmed at gulfstream.com — embedding requires authorization. G280 spec sheet PDF available at assets.gulfstream.aero.',
  },
  {
    manufacturer: 'Textron Aviation (Cessna)',
    website: 'https://cessna.txtav.com',
    mediaContactPath: '/en/media/',
    aircraft: ['Citation Latitude', 'Citation CJ4 Gen2', 'Citation XLS Gen2'],
    missingAssets: [
      'Citation Latitude — Galley (model-specific)',
      'Citation Latitude — Baggage (model-specific)',
      'Citation Latitude — Floor plan artwork',
      'Citation CJ4 Gen2 — All media zones',
      'Citation XLS Gen2 — All media zones',
    ],
    notes: 'Textron Aviation media resources at cessna.txtav.com. Contact media@txtav.com for photography licensing.',
  },
  {
    manufacturer: 'Bombardier',
    website: 'https://businessaircraft.bombardier.com',
    mediaContactPath: '/en/media/',
    aircraft: ['Challenger 3500', 'Global 7500', 'Global 8000'],
    missingAssets: [
      'Challenger 3500 — Aft Cabin, Galley, Lavatory (model-specific)',
      'Challenger 3500 — Floor plan artwork (2 configurations)',
      'Global 7500 — All media zones (model-specific)',
      'Global 7500 — Floor plan artwork',
      'Global 8000 — All media zones (model-specific)',
    ],
    notes: 'Bombardier media center at businessaircraft.bombardier.com. Challenger 3500 Nuage seating photography available in press releases.',
  },
  {
    manufacturer: 'Embraer Executive Jets',
    website: 'https://executive.embraer.com',
    mediaContactPath: '/global/en/media',
    aircraft: ['Phenom 300E'],
    missingAssets: [
      'Phenom 300E — Galley, Baggage (model-specific)',
      'Phenom 300E — Floor plan artwork',
    ],
    notes: 'Embraer executive aviation media at executive.embraer.com. Phenom 300E brochure PDF available.',
  },
  {
    manufacturer: 'Dassault Aviation',
    website: 'https://www.dassaultfalcon.com',
    mediaContactPath: '/en/media/',
    aircraft: ['Falcon 8X', 'Falcon 10X'],
    missingAssets: [
      'Falcon 8X — All media zones (model-specific)',
      'Falcon 8X — Floor plan artwork',
      'Falcon 10X — All media zones (concept imagery)',
      'Falcon 10X — Floor plan artwork',
    ],
    notes: 'Dassault Falcon media at dassaultfalcon.com. Falcon 10X imagery is concept/pre-production — confirm production status before publication.',
  },
  {
    manufacturer: 'Pilatus Aircraft',
    website: 'https://www.pilatus-aircraft.com',
    mediaContactPath: '/en/media/',
    aircraft: ['PC-12 NGX'],
    missingAssets: [
      'PC-12 NGX — Galley, Baggage (model-specific)',
      'PC-12 NGX — Floor plan artwork (3 configurations)',
    ],
    notes: 'Pilatus media at pilatus-aircraft.com. PC-12 NGX factsheet available. Contact media@pilatus.ch.',
  },
  {
    manufacturer: 'Honda Aircraft Company',
    website: 'https://www.hondajet.com',
    mediaContactPath: '/en/media/',
    aircraft: ['HondaJet Elite II'],
    missingAssets: [
      'HondaJet Elite II — Galley, Baggage (model-specific)',
      'HondaJet Elite II — Floor plan artwork',
    ],
    notes: 'Honda Aircraft media at hondajet.com.',
  },
  {
    manufacturer: 'Beechcraft (Textron)',
    website: 'https://beechcraft.txtav.com',
    mediaContactPath: '/en/media/',
    aircraft: ['King Air 360'],
    missingAssets: [
      'King Air 360 — Galley, Baggage (model-specific)',
      'King Air 360 — Floor plan artwork',
    ],
    notes: 'Beechcraft media at beechcraft.txtav.com.',
  },
  {
    manufacturer: 'Daher',
    website: 'https://www.daher.com',
    mediaContactPath: '/en/media/',
    aircraft: ['TBM 960'],
    missingAssets: [
      'TBM 960 — Galley, Baggage (model-specific)',
      'TBM 960 — Floor plan artwork',
    ],
    notes: 'Daher TBM media at daher.com.',
  },
  {
    manufacturer: 'Cirrus Aircraft',
    website: 'https://www.cirrusaircraft.com',
    mediaContactPath: '/en/media/',
    aircraft: ['Vision Jet G2+'],
    missingAssets: [
      'Vision Jet G2+ — All media zones (model-specific)',
      'Vision Jet G2+ — Floor plan artwork',
    ],
    notes: 'Cirrus media at cirrusaircraft.com.',
  },
  {
    manufacturer: 'Piper Aircraft',
    website: 'https://www.piper.com',
    mediaContactPath: '/media/',
    aircraft: ['Piper M600/SLS'],
    missingAssets: [
      'Piper M600/SLS — Galley, Baggage (model-specific)',
      'Piper M600/SLS — Floor plan artwork',
    ],
    notes: 'Piper media at piper.com. M600/SLS spec sheet PDF available.',
  },
];

const APPROVAL_STATUS_CONFIG: Record<ApprovalStatus, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Draft', color: 'text-[hsl(var(--ivory)/0.4)]', icon: <FileEdit className="w-3 h-3" /> },
  'pending-review': { label: 'Pending Review', color: 'text-[hsl(var(--warning))]', icon: <FileClock className="w-3 h-3" /> },
  approved: { label: 'Approved', color: 'text-[hsl(var(--success))]', icon: <FileCheck className="w-3 h-3" /> },
  rejected: { label: 'Rejected', color: 'text-[hsl(var(--destructive))]', icon: <XCircle className="w-3 h-3" /> },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildMediaRecords(aircraft: ShowroomAircraft[]): MediaRecord[] {
  const records: MediaRecord[] = [];
  for (const ac of aircraft) {
    for (const zone of ac.mediaZones) {
      records.push({
        aircraftId: ac.id,
        aircraftName: ac.fullName,
        zone: zone.zone,
        description: zone.description,
        slot: zone.slot,
        available: zone.available,
        classification: zone.photoClassification ?? {
          tier: 'generic' as PhotoTier,
          confirmedModel: null,
          source: 'Unknown',
          sourceUrl: null,
          copyrightHolder: null,
          usagePermission: 'not-confirmed',
          verificationNote: zone.sourceNote,
          verifiedAt: null,
        },
      });
    }
  }
  return records;
}

const TIER_CONFIG: Record<PhotoTier, { label: string; color: string; bg: string; icon: React.ReactNode; description: string }> = {
  verified: {
    label: 'Tier 1 — Verified',
    color: 'text-[hsl(var(--success))]',
    bg: 'bg-[hsl(var(--success)/0.08)] border-[hsl(var(--success)/0.3)]',
    icon: <CheckCircle className="w-3.5 h-3.5" />,
    description: 'Manufacturer-authorized, model-specific photography with documented usage rights. May be published.',
  },
  reference: {
    label: 'Tier 2 — Reference',
    color: 'text-[hsl(var(--warning))]',
    bg: 'bg-[hsl(var(--warning)/0.08)] border-[hsl(var(--warning)/0.3)]',
    icon: <Clock className="w-3.5 h-3.5" />,
    description: 'Model-specific photography awaiting formal usage authorization. Must not be published as authenticated imagery.',
  },
  generic: {
    label: 'Tier 3 — Generic',
    color: 'text-[hsl(var(--destructive))]',
    bg: 'bg-[hsl(var(--destructive)/0.08)] border-[hsl(var(--destructive)/0.3)]',
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
    description: 'Unverified or generic aviation photography. May not represent this specific aircraft model.',
  },
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function MediaManagementPage() {
  const [filterTier, setFilterTier] = useState<PhotoTier | 'all'>('all');
  const [filterAircraft, setFilterAircraft] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<Record<string, string>>({});
  const [approvalStatuses, setApprovalStatuses] = useState<Record<string, ApprovalStatus>>({});
  const [activeSection, setActiveSection] = useState<'media' | 'approval' | 'outreach'>('media');

  const allRecords = buildMediaRecords(SHOWROOM_AIRCRAFT);

  const filtered = allRecords.filter((r) => {
    if (filterTier !== 'all' && r.classification.tier !== filterTier) return false;
    if (filterAircraft !== 'all' && r.aircraftId !== filterAircraft) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!r.aircraftName.toLowerCase().includes(q) && !r.zone.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const tierCounts = {
    verified: allRecords.filter((r) => r.classification.tier === 'verified').length,
    reference: allRecords.filter((r) => r.classification.tier === 'reference').length,
    generic: allRecords.filter((r) => r.classification.tier === 'generic').length,
  };

  const handleFileUpload = useCallback(async (slot: string, file: File) => {
    setUploadingSlot(slot);
    setUploadStatus((prev) => ({ ...prev, [slot]: 'uploading' }));

    try {
      const adminKey = (document.getElementById('admin-key-input') as HTMLInputElement)?.value ?? '';
      if (!adminKey) {
        setUploadStatus((prev) => ({ ...prev, [slot]: 'error: Admin API key required' }));
        return;
      }

      // Convert file to base64
      const arrayBuffer = await file.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: {
          'X-Admin-Key': adminKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ slot, mimeType: file.type, dataBase64: base64 }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Upload failed' })) as { error?: string };
        setUploadStatus((prev) => ({ ...prev, [slot]: `error: ${err.error ?? res.statusText}` }));
      } else {
        setUploadStatus((prev) => ({ ...prev, [slot]: 'success' }));
      }
    } catch (err) {
      setUploadStatus((prev) => ({ ...prev, [slot]: `error: ${String(err)}` }));
    } finally {
      setUploadingSlot(null);
    }
  }, []);

  const uniqueAircraft = Array.from(new Map(allRecords.map((r) => [r.aircraftId, r.aircraftName])).entries());

  return (
    <>
      <Helmet>
        <title>Media Management — Altivelor Admin</title>
        <meta name="description" content="Internal administrator tool for photography verification, classification and replacement. Not for public access." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <main className="min-h-screen bg-[hsl(var(--navy))] text-[hsl(var(--ivory))]">
        {/* Header */}
        <div className="border-b border-[hsl(var(--gold)/0.2)] px-6 lg:px-12 py-6">
          <div className="max-w-[1440px] mx-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[9px] tracking-[0.25em] uppercase text-[hsl(var(--gold)/0.6)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                  {admin_media_management.adminLabel}
                </p>
                <h1 className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
                  Media Management
                </h1>
                <p className="text-sm text-[hsl(var(--ivory)/0.5)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>
                  {admin_media_management.pageSubtitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-[hsl(var(--gold)/0.5)]" />
                <span className="text-sm text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  {allRecords.length} media zones across {SHOWROOM_AIRCRAFT.length} aircraft
                </span>
              </div>
            </div>

            {/* Admin key input */}
            <div className="mt-4 flex items-center gap-3">
              <label className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                {admin_media_management.adminKeyLabel}
              </label>
              <input
                id="admin-key-input"
                type="password"
                placeholder={admin_media_management.adminKeyPlaceholder}
                className="border border-[hsl(var(--gold)/0.2)] bg-white/5 px-3 py-1.5 text-xs text-[hsl(var(--ivory))] placeholder:text-[hsl(var(--ivory)/0.3)] focus:outline-none focus:border-[hsl(var(--gold)/0.5)] w-64"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              />
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-8">

          {/* Section navigation */}
          <div className="flex gap-1 mb-8 border-b border-[hsl(var(--gold)/0.15)]">
            {([
              { id: 'media', label: 'Media Library' },
              { id: 'approval', label: 'Approval Workflow' },
              { id: 'outreach', label: 'Manufacturer Outreach' },
            ] as { id: typeof activeSection; label: string }[]).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={[
                  'px-5 py-3 text-[9px] tracking-[0.15em] uppercase border-b-2 -mb-px transition-colors',
                  activeSection === tab.id
                    ? 'border-[hsl(var(--gold))] text-[hsl(var(--gold))]'
                    : 'border-transparent text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
                ].join(' ')}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {(Object.entries(TIER_CONFIG) as [PhotoTier, typeof TIER_CONFIG[PhotoTier]][]).map(([tier, cfg]) => (
              <div key={tier} className={`border p-4 ${cfg.bg}`} style={{ borderRadius: '2px' }}>
                <div className={`flex items-center gap-2 mb-2 ${cfg.color}`}>
                  {cfg.icon}
                  <span className="text-xs font-medium" style={{ fontFamily: 'var(--font-sans)' }}>{cfg.label}</span>
                  <span className="ml-auto text-lg font-light" style={{ fontFamily: 'var(--font-heading)' }}>{tierCounts[tier]}</span>
                </div>
                <p className="text-[10px] text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                  {cfg.description}
                </p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3 mb-6 items-center">
            <Filter className="w-4 h-4 text-[hsl(var(--gold)/0.5)]" />

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[hsl(var(--ivory)/0.3)]" />
              <input
                type="text"
                placeholder="Search aircraft, zone…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border border-[hsl(var(--gold)/0.2)] bg-white/5 pl-8 pr-3 py-1.5 text-xs text-[hsl(var(--ivory))] placeholder:text-[hsl(var(--ivory)/0.3)] focus:outline-none focus:border-[hsl(var(--gold)/0.4)] w-48"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              />
            </div>

            {/* Tier filter */}
            <select
              value={filterTier}
              onChange={(e) => setFilterTier(e.target.value as PhotoTier | 'all')}
              className="border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy))] px-3 py-1.5 text-xs text-[hsl(var(--ivory))] focus:outline-none focus:border-[hsl(var(--gold)/0.4)]"
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              <option value="all">{admin_media_management.allTiers}</option>
              <option value="verified">{admin_media_management.tier1Label}</option>
              <option value="reference">{admin_media_management.tier2Label}</option>
              <option value="generic">{admin_media_management.tier3Label}</option>
            </select>

            {/* Aircraft filter */}
            <select
              value={filterAircraft}
              onChange={(e) => setFilterAircraft(e.target.value)}
              className="border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy))] px-3 py-1.5 text-xs text-[hsl(var(--ivory))] focus:outline-none focus:border-[hsl(var(--gold)/0.4)]"
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              <option value="all">{admin_media_management.allAircraft}</option>
              {uniqueAircraft.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>

            <span className="text-[10px] text-[hsl(var(--ivory)/0.3)] ml-auto" style={{ fontFamily: 'var(--font-sans)' }}>
              {filtered.length} of {allRecords.length} zones
            </span>
          </div>

          {/* Media records table */}
          <div className="border border-[hsl(var(--gold)/0.15)]" style={{ borderRadius: '2px' }}>
            {/* Table header */}
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-0 border-b border-[hsl(var(--gold)/0.15)] px-4 py-2 bg-white/3">
              {['Aircraft / Zone', 'Tier', 'Model confirmed', 'Usage rights', 'Actions'].map((h) => (
                <div key={h} className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  {h}
                </div>
              ))}
            </div>

            {filtered.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
                No media zones match the current filters.
              </div>
            )}

            {filtered.map((record) => {
              const key = `${record.aircraftId}-${record.slot}`;
              const isExpanded = expandedRecord === key;
              const cfg = TIER_CONFIG[record.classification.tier];
              const status = uploadStatus[record.slot];

              return (
                <div key={key} className="border-b border-[hsl(var(--gold)/0.08)] last:border-b-0">
                  {/* Row */}
                  <div
                    className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-0 px-4 py-3 hover:bg-white/3 cursor-pointer transition-colors items-center"
                    onClick={() => setExpandedRecord(isExpanded ? null : key)}
                  >
                    {/* Aircraft / Zone */}
                    <div>
                      <p className="text-xs font-medium text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {record.aircraftName}
                      </p>
                      <p className="text-[10px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {record.zone} — {record.description}
                      </p>
                    </div>

                    {/* Tier */}
                    <div className={`flex items-center gap-1.5 text-[10px] ${cfg.color}`} style={{ fontFamily: 'var(--font-sans)' }}>
                      {cfg.icon}
                      <span>{record.classification.tier}</span>
                    </div>

                    {/* Model confirmed */}
                    <div className="text-[10px] text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                      {record.classification.confirmedModel ?? <span className="text-[hsl(var(--destructive)/0.7)]">Not confirmed</span>}
                    </div>

                    {/* Usage rights */}
                    <div className="text-[10px]" style={{ fontFamily: 'var(--font-sans)' }}>
                      {record.classification.usagePermission === 'confirmed' && (
                        <span className="text-[hsl(var(--success))]">Confirmed</span>
                      )}
                      {record.classification.usagePermission === 'pending' && (
                        <span className="text-[hsl(var(--warning))]">Pending</span>
                      )}
                      {record.classification.usagePermission === 'not-confirmed' && (
                        <span className="text-[hsl(var(--destructive)/0.7)]">Not confirmed</span>
                      )}
                    </div>

                    {/* Expand toggle */}
                    <div className="text-[hsl(var(--ivory)/0.3)]">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div className="px-4 pb-4 bg-white/2 border-t border-[hsl(var(--gold)/0.08)]">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                        {/* Classification details */}
                        <div>
                          <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.5)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                            Classification details
                          </p>
                          <dl className="space-y-2">
                            {[
                              { label: 'Slot', value: record.slot },
                              { label: 'Source', value: record.classification.source },
                              { label: 'Copyright', value: record.classification.copyrightHolder ?? 'Unknown' },
                              { label: 'Verified at', value: record.classification.verifiedAt ?? 'Not verified' },
                            ].map(({ label, value }) => (
                              <div key={label} className="flex gap-3">
                                <dt className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.3)] w-20 flex-shrink-0 pt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {label}
                                </dt>
                                <dd className="text-[10px] text-[hsl(var(--ivory)/0.7)] break-all" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {value}
                                </dd>
                              </div>
                            ))}
                            {record.classification.sourceUrl && (
                              <div className="flex gap-3">
                                <dt className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.3)] w-20 flex-shrink-0 pt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                                  Source URL
                                </dt>
                                <dd>
                                  <a
                                    href={record.classification.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-[hsl(var(--gold))] hover:underline flex items-center gap-1"
                                    style={{ fontFamily: 'var(--font-sans)' }}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {record.classification.sourceUrl}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </dd>
                              </div>
                            )}
                          </dl>
                          <div className="mt-3 p-3 bg-white/3 border border-[hsl(var(--gold)/0.1)]" style={{ borderRadius: '1px' }}>
                            <p className="text-[9px] text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                              {record.classification.verificationNote}
                            </p>
                          </div>
                        </div>

                        {/* Upload replacement */}
                        <div>
                          <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.5)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                            Replace photography
                          </p>
                          <p className="text-[10px] text-[hsl(var(--ivory)/0.4)] mb-3 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                            Upload a replacement image for this zone. The image will be placed in the
                            media slot <code className="text-[hsl(var(--gold)/0.7)] text-[9px]">{record.slot}</code>.
                            Requires Admin API Key.
                          </p>

                          <label
                            className={`flex items-center gap-3 border border-dashed px-4 py-3 cursor-pointer transition-colors ${
                              uploadingSlot === record.slot
                                ? 'border-[hsl(var(--gold)/0.3)] opacity-50 cursor-not-allowed'
                                : 'border-[hsl(var(--gold)/0.2)] hover:border-[hsl(var(--gold)/0.5)]'
                            }`}
                            style={{ borderRadius: '1px' }}
                          >
                            <Upload className="w-4 h-4 text-[hsl(var(--gold)/0.5)]" />
                            <span className="text-[10px] text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                              {uploadingSlot === record.slot ? 'Uploading…' : 'Choose image file (JPG, PNG, WebP)'}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="sr-only"
                              disabled={uploadingSlot !== null}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleFileUpload(record.slot, file);
                              }}
                            />
                          </label>

                          {status && (
                            <div className={`mt-2 px-3 py-2 text-[10px] ${status === 'success' ? 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))]' : 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))]'}`} style={{ borderRadius: '1px', fontFamily: 'var(--font-sans)' }}>
                              {status === 'success' ? '✓ Image uploaded successfully. Refresh the showroom to see the update.' : status}
                            </div>
                          )}

                          <div className="mt-3 p-3 bg-[hsl(var(--warning)/0.05)] border border-[hsl(var(--warning)/0.15)]" style={{ borderRadius: '1px' }}>
                            <p className="text-[9px] text-[hsl(var(--warning)/0.7)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                              Before uploading: confirm the photograph depicts this specific aircraft model
                              ({record.aircraftName}), that you hold or have confirmed usage rights, and that
                              the copyright holder is documented. Update the source classification in
                              showroom-data.ts after upload.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Summary footer */}
          <div className="mt-8 p-4 border border-[hsl(var(--gold)/0.15)] bg-white/2" style={{ borderRadius: '2px' }}>
            <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
              {admin_media_management.acquisitionStatus}
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-2xl font-light text-[hsl(var(--success))]" style={{ fontFamily: 'var(--font-heading)' }}>{tierCounts.verified}</p>
                <p className="text-[9px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>{admin_media_management.tier1Publishable}</p>
              </div>
              <div>
                <p className="text-2xl font-light text-[hsl(var(--warning))]" style={{ fontFamily: 'var(--font-heading)' }}>{tierCounts.reference}</p>
                <p className="text-[9px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>{admin_media_management.tier2Awaiting}</p>
              </div>
              <div>
                <p className="text-2xl font-light text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-heading)' }}>{tierCounts.generic}</p>
                <p className="text-[9px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>{admin_media_management.tier3Generic}</p>
              </div>
            </div>
          </div>

          {/* ── APPROVAL WORKFLOW ── */}
          {activeSection === 'approval' && (
            <div>
              <h2 className="text-lg font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Asset Approval Workflow</h2>
              <p className="text-xs text-[hsl(var(--ivory)/0.5)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                Track approval status for each media asset. Only assets marked Approved may appear in production. Update status after rights confirmation.
              </p>

              {/* Status legend */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                {(Object.entries(APPROVAL_STATUS_CONFIG) as [ApprovalStatus, typeof APPROVAL_STATUS_CONFIG[ApprovalStatus]][]).map(([status, cfg]) => (
                  <div key={status} className="border border-[hsl(var(--gold)/0.15)] p-3" style={{ borderRadius: '2px' }}>
                    <div className={`flex items-center gap-2 ${cfg.color}`}>
                      {cfg.icon}
                      <span className="text-[10px] font-medium" style={{ fontFamily: 'var(--font-sans)' }}>{cfg.label}</span>
                    </div>
                    <p className="text-[9px] text-[hsl(var(--ivory)/0.35)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>
                      {status === 'draft' && 'Asset identified, not yet submitted for review.'}
                      {status === 'pending-review' && 'Submitted for rights/usage review.'}
                      {status === 'approved' && 'Rights confirmed. May appear in production.'}
                      {status === 'rejected' && 'Rights not confirmed. Must not be published.'}
                    </p>
                  </div>
                ))}
              </div>

              {/* Per-asset approval table */}
              <div className="space-y-1">
                {allRecords.map((record) => {
                  const key = record.slot;
                  const status = approvalStatuses[key] ?? (record.classification.tier === 'verified' ? 'approved' : 'draft');
                  const cfg = APPROVAL_STATUS_CONFIG[status];
                  return (
                    <div key={key} className="flex items-center gap-4 px-4 py-3 bg-white/3 border border-[hsl(var(--gold)/0.08)]" style={{ borderRadius: '1px' }}>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-[hsl(var(--ivory)/0.8)] truncate" style={{ fontFamily: 'var(--font-sans)' }}>
                          {record.aircraftName} — {record.zone}
                        </p>
                        <p className="text-[9px] text-[hsl(var(--ivory)/0.35)] truncate" style={{ fontFamily: 'var(--font-sans)' }}>
                          {record.slot}
                        </p>
                      </div>
                      <div className={`flex items-center gap-1.5 flex-shrink-0 ${cfg.color}`}>
                        {cfg.icon}
                        <span className="text-[9px]" style={{ fontFamily: 'var(--font-sans)' }}>{cfg.label}</span>
                      </div>
                      <select
                        value={status}
                        onChange={(e) => setApprovalStatuses((prev) => ({ ...prev, [key]: e.target.value as ApprovalStatus }))}
                        className="border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy))] px-2 py-1 text-[9px] text-[hsl(var(--ivory))] focus:outline-none flex-shrink-0"
                        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                      >
                        <option value="draft">Draft</option>
                        <option value="pending-review">Pending Review</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 text-[9px] italic text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
                Approval status is session-only. Persist approvals by updating photoClassification.usagePermission in showroom-data.ts after rights are confirmed.
              </p>
            </div>
          )}

          {/* ── MANUFACTURER OUTREACH ── */}
          {activeSection === 'outreach' && (
            <div>
              <h2 className="text-lg font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Manufacturer Outreach Register</h2>
              <p className="text-xs text-[hsl(var(--ivory)/0.5)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                Missing asset register and manufacturer contact list. Do not send communications or purchase media without founder authorization.
              </p>

              <div className="space-y-4">
                {MANUFACTURER_REGISTER.map((mfr) => (
                  <div key={mfr.manufacturer} className="border border-[hsl(var(--gold)/0.15)] bg-white/2" style={{ borderRadius: '2px' }}>
                    <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[hsl(var(--gold)/0.1)]">
                      <div className="flex items-center gap-3">
                        <Building2 className="w-4 h-4 text-[hsl(var(--gold)/0.5)] flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-sans)' }}>
                            {mfr.manufacturer}
                          </p>
                          <p className="text-[9px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                            {mfr.aircraft.join(' · ')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <a
                          href={mfr.website + mfr.mediaContactPath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--gold)/0.6)] hover:text-[hsl(var(--gold))] transition-colors"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          Media contact <ExternalLink className="w-3 h-3" />
                        </a>
                        <span className="text-[9px] text-[hsl(var(--ivory)/0.3)] border border-[hsl(var(--gold)/0.15)] px-2 py-0.5" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
                          {mfr.missingAssets.length} missing
                        </span>
                      </div>
                    </div>
                    <div className="px-5 py-4">
                      <p className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--gold)/0.4)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                        Missing assets
                      </p>
                      <ul className="space-y-1 mb-3">
                        {mfr.missingAssets.map((asset) => (
                          <li key={asset} className="flex items-start gap-2">
                            <span className="text-[hsl(var(--destructive)/0.6)] mt-0.5 flex-shrink-0">—</span>
                            <span className="text-[10px] text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>{asset}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-[9px] italic text-[hsl(var(--ivory)/0.35)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                        {mfr.notes}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 border border-[hsl(var(--warning)/0.2)] bg-[hsl(var(--warning)/0.04)]" style={{ borderRadius: '2px' }}>
                <div className="flex items-start gap-2">
                  <Mail className="w-4 h-4 text-[hsl(var(--warning)/0.6)] flex-shrink-0 mt-0.5" />
                  <p className="text-[10px] text-[hsl(var(--warning)/0.7)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    This register is for internal planning only. Do not contact manufacturers, purchase media, or make commitments without explicit founder authorization. All outreach must be coordinated through the Altivelor legal and commercial team.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
