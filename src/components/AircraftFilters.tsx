import { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from 'lucide-react';
import { type AircraftFilters, MANUFACTURERS, CABIN_CLASSES, REGIONS } from '@/lib/aircraft-types';

interface Props {
  filters: AircraftFilters;
  onChange: (filters: AircraftFilters) => void;
  totalCount: number;
}

export default function AircraftFiltersPanel({ filters, onChange, totalCount }: Props) {
  const [open, setOpen] = useState(false);

  const set = (key: keyof AircraftFilters, value: string) => {
    onChange({ ...filters, [key]: value || undefined, page: '1' });
  };

  const clear = () => onChange({ page: '1' });

  const activeCount = Object.entries(filters).filter(([k, v]) => k !== 'page' && k !== 'limit' && v).length;

  return (
    <div className="bg-[hsl(var(--ivory))] border border-[hsl(var(--gold)/0.4)]" style={{ borderRadius: '2px' }}>
      {/* Header */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="w-4 h-4 text-[hsl(var(--navy))]" />
          <span className="text-xs tracking-[0.2em] uppercase font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>
            Filter Aircraft
          </span>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 text-[9px] bg-[hsl(var(--gold))] text-[hsl(var(--navy))] font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
              {activeCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
            {totalCount} aircraft
          </span>
          {open ? <ChevronUp className="w-4 h-4 text-[hsl(var(--navy)/0.5)]" /> : <ChevronDown className="w-4 h-4 text-[hsl(var(--navy)/0.5)]" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-[hsl(var(--gold)/0.3)] px-5 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {/* Manufacturer */}
            <FilterSelect
              label="Manufacturer"
              value={filters.manufacturer || ''}
              onChange={v => set('manufacturer', v)}
              options={MANUFACTURERS}
            />

            {/* Cabin Class */}
            <FilterSelect
              label="Cabin Class"
              value={filters.cabin_class || ''}
              onChange={v => set('cabin_class', v)}
              options={CABIN_CLASSES}
            />

            {/* Region */}
            <FilterSelect
              label="Region"
              value={filters.location_region || ''}
              onChange={v => set('location_region', v)}
              options={REGIONS}
            />

            {/* Year range */}
            <div>
              <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Year
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="From"
                  value={filters.min_year || ''}
                  onChange={e => set('min_year', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
                <span className="text-xs text-[hsl(var(--navy)/0.4)]">–</span>
                <input
                  type="number"
                  placeholder="To"
                  value={filters.max_year || ''}
                  onChange={e => set('max_year', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
              </div>
            </div>

            {/* Price range */}
            <div>
              <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Price (USD)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.min_price || ''}
                  onChange={e => set('min_price', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
                <span className="text-xs text-[hsl(var(--navy)/0.4)]">–</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.max_price || ''}
                  onChange={e => set('max_price', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
              </div>
            </div>

            {/* Range */}
            <div>
              <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Range (nm)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.min_range || ''}
                  onChange={e => set('min_range', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
                <span className="text-xs text-[hsl(var(--navy)/0.4)]">–</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.max_range || ''}
                  onChange={e => set('max_range', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
              </div>
            </div>

            {/* Passengers */}
            <div>
              <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Min Passengers
              </label>
              <input
                type="number"
                placeholder="e.g. 8"
                value={filters.min_passengers || ''}
                onChange={e => set('min_passengers', e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              />
            </div>

            {/* Airframe hours */}
            <div>
              <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Airframe Hours
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.min_hours || ''}
                  onChange={e => set('min_hours', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
                <span className="text-xs text-[hsl(var(--navy)/0.4)]">–</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.max_hours || ''}
                  onChange={e => set('max_hours', e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                />
              </div>
            </div>
          </div>

          {/* Checkboxes */}
          <div className="flex flex-wrap gap-4 pt-3 border-t border-[hsl(var(--gold)/0.2)]">
            <FilterCheckbox
              label="No Damage History"
              checked={filters.damage_history === 'false'}
              onChange={v => set('damage_history', v ? 'false' : '')}
            />
            <FilterCheckbox
              label="Altivelor Verified Only"
              checked={filters.altivelor_verified === 'true'}
              onChange={v => set('altivelor_verified', v ? 'true' : '')}
            />
            <FilterCheckbox
              label="Include Off-Market"
              checked={filters.off_market === 'true'}
              onChange={v => set('off_market', v ? 'true' : '')}
            />
          </div>

          {activeCount > 0 && (
            <button
              onClick={clear}
              className="mt-4 flex items-center gap-1.5 text-xs text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] transition-colors"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <X className="w-3 h-3" />
              Clear all filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full px-2.5 py-2 text-xs border border-[hsl(var(--gold)/0.4)] bg-white text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))] appearance-none"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
      >
        <option value="">All</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function FilterCheckbox({ label, checked, onChange }: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        className="w-3.5 h-3.5 accent-[hsl(var(--navy))]"
      />
      <span className="text-xs text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}
      </span>
    </label>
  );
}
