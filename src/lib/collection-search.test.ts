import { describe, expect, it } from 'vitest';
import { collectionParams, readCollectionFilters } from './collection-search';
import { queryDemoListings } from './demo-listings';

describe('Collection search', () => {
  it('round trips shareable filters without accepting internal filters', () => {
    const filters = readCollectionFilters(new URLSearchParams(
      'q=Gulfstream+G700&min_cabin_height=73.5&sort=range&page=2&ids=2&limit=200'
    ));
    expect(filters).toEqual({
      search: 'Gulfstream G700', min_cabin_height: '73.5', sort: 'range', page: '2', limit: '12',
    });
    expect(collectionParams(filters).toString()).toBe('q=Gulfstream+G700&min_cabin_height=73.5&page=2&sort=range');
  });

  it('finds a full manufacturer and model and retrieves a saved selection', () => {
    const [g700] = queryDemoListings({ search: 'Gulfstream G700' }).data;
    expect(g700.model).toBe('G700');
    expect(queryDemoListings({ ids: String(g700.id) }).data).toEqual([g700]);
    expect(queryDemoListings({ ids: String(g700.id), min_cabin_height: '1000' }).data).toEqual([]);
  });

  it('counts regions across all filtered pages', () => {
    const { data, pagination, regions } = queryDemoListings({ limit: '1' });
    expect(data).toHaveLength(1);
    expect(regions?.reduce((total, region) => total + region.count, 0)).toBe(pagination.total);
  });

  it('places undisclosed prices after public asking prices', () => {
    const { data } = queryDemoListings({ sort: 'price', limit: '100' });
    const index = data.findIndex(item => item.priceOnRequest || item.askingPrice === null);
    expect(index).toBeGreaterThan(0);
    expect(data.slice(index).every(item => item.priceOnRequest || item.askingPrice === null)).toBe(true);
    const prices = data.slice(0, index).map(item => Number(item.askingPrice));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});
