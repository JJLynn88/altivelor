import { SlidersHorizontal } from 'lucide-react';
import { type AircraftFilters, MANUFACTURERS, CABIN_CLASSES, REGIONS } from '@/lib/aircraft-types';
import { collectionFilterKeys, collectionFilterLabels } from '@/lib/collection-search';

const options: Partial<Record<keyof AircraftFilters, string[]>> = {
  manufacturer: MANUFACTURERS, cabin_class: CABIN_CLASSES, location_region: REGIONS,
};
const fieldClass = 'block w-full min-w-0 border border-[hsl(var(--gold))] bg-white px-3 py-2 text-sm';

export default function AircraftFiltersPanel({ filters, onChange }: {
  filters: AircraftFilters;
  onChange: (filters: AircraftFilters) => void;
}) {
  return (
    <details className="border-y border-[hsl(var(--gold))]">
      <summary className="cursor-pointer py-4 text-sm font-bold">
        <SlidersHorizontal className="mr-2 inline" size={16} aria-hidden="true" /> Refine search
      </summary>
      <form key={JSON.stringify(filters)} onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const next = { ...filters, page: '1' };
        for (const key of collectionFilterKeys) {
          if (key !== 'search') next[key] = String(form.get(key) ?? '').trim() || undefined;
        }
        onChange(next);
      }} className="pb-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {collectionFilterKeys.filter(key => key !== 'search').map(key => {
            const choices = options[key];
            const current = filters[key];
            const listedChoices = choices && current && !choices.includes(current) ? [...choices, current] : choices;
            const numeric = key.startsWith('min_') || key.startsWith('max_');
            return (
              <label key={key} className="space-y-1 text-xs">
                <span>{collectionFilterLabels[key]}</span>
                {key === 'altivelor_verified' ? (
                  <select className={fieldClass} name={key} defaultValue={filters[key] ?? ''}>
                    <option value="">Any status</option>
                    <option value="true">Verified only</option>
                  </select>
                ) : listedChoices ? (
                  <select className={fieldClass} name={key} defaultValue={filters[key] ?? ''}>
                    <option value="">Any</option>
                    {listedChoices.map(value => <option key={value}>{value}</option>)}
                  </select>
                ) : (
                  <input className={fieldClass} name={key} defaultValue={filters[key] ?? ''}
                    type={numeric ? 'number' : 'text'} min={numeric ? 0 : undefined}
                    max={numeric ? 999999999999 : undefined} maxLength={numeric ? undefined : 120}
                    step={key.includes('cabin') || key.includes('price') ? '0.01' : undefined} />
                )}
              </label>
            );
          })}
        </div>
        <button type="submit" className="mt-4 bg-[hsl(var(--navy))] px-5 py-3 text-sm text-white">Apply filters</button>
      </form>
    </details>
  );
}
