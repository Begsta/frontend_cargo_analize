import { expect, test, vi } from 'vitest';
import { store, loadCargos, loadCargoFeed, massChanged, filterApplied } from './store/store';
import * as api from './api/generated/cargoApi';
vi.mock('./mode', () => ({ pages: true, allowFallback: false }));

test('Pages: переход из плитки в ленту и обратно сохраняет отбор без API', async () => {
  const list = vi.spyOn(api, 'getCargos');
  const feed = vi.spyOn(api, 'getCargoFeed');
  store.dispatch(massChanged(2));
  store.dispatch(filterApplied());
  await store.dispatch(loadCargos()).unwrap();
  const before = store.getState().cargo.catalog;
  expect(before.length).toBeGreaterThan(0);
  expect(before.every(item => Number(item.mass) >= 2)).toBe(true);
  await store.dispatch(loadCargoFeed(before[0].id)).unwrap();
  expect(store.getState().cargo.feed?.id).toBe(before[0].id);
  await store.dispatch(loadCargos()).unwrap();
  expect(store.getState().cargo.catalog).toEqual(before);
  expect(store.getState().cargo.filters.appliedMass).toBe(2);
  expect(list).not.toHaveBeenCalled();
  expect(feed).not.toHaveBeenCalled();
});
