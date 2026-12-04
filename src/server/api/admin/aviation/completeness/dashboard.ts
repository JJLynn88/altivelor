export type SpecificationStatus = 'verified' | 'pending' | 'disputed' | 'rejected' | 'missing';

export interface CompletenessRow {
  manufacturer: string;
  model: string;
  variant: string;
  fieldKey: string;
  status: SpecificationStatus;
  count: number | string;
}

export interface CompletenessDashboard {
  summary: Record<SpecificationStatus, number> & {
    totalRequiredFields: number;
    completionRate: number;
  };
  variants: Array<{
    manufacturer: string;
    model: string;
    variant: string;
    fields: Array<{ fieldKey: string; status: SpecificationStatus }>;
  }>;
}

const STATUSES: SpecificationStatus[] = ['verified', 'pending', 'disputed', 'rejected', 'missing'];

export function buildCompletenessDashboard(rows: CompletenessRow[]): CompletenessDashboard {
  const summary: CompletenessDashboard['summary'] = {
    verified: 0,
    pending: 0,
    disputed: 0,
    rejected: 0,
    missing: 0,
    totalRequiredFields: 0,
    completionRate: 0,
  };
  const variants = new Map<string, CompletenessDashboard['variants'][number]>();

  for (const row of rows) {
    const count = Number(row.count);
    if (!Number.isFinite(count) || count < 0 || !STATUSES.includes(row.status)) {
      throw new Error('Invalid completeness aggregation row.');
    }

    summary[row.status] += count;
    summary.totalRequiredFields += count;

    const key = `${row.manufacturer}\u0000${row.model}\u0000${row.variant}`;
    let variant = variants.get(key);
    if (!variant) {
      variant = {
        manufacturer: row.manufacturer,
        model: row.model,
        variant: row.variant,
        fields: [],
      };
      variants.set(key, variant);
    }
    variant.fields.push({ fieldKey: row.fieldKey, status: row.status });
  }

  summary.completionRate = summary.totalRequiredFields === 0
    ? 0
    : Math.round((summary.verified / summary.totalRequiredFields) * 100);

  return { summary, variants: [...variants.values()] };
}
