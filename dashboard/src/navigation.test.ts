import { describe, it, expect } from 'vitest';
import {
  DEFAULT_NAV_ID,
  NAV_GROUPS,
  NAV_ITEMS,
  getVisibleNavGroups,
  isNavItemVisible,
  navItemToHash,
  parseNavHash,
  resolveAuthorizedNavItem,
  type NavEntitlements,
} from './navigation';

const ALL_FALSE: NavEntitlements = {
  premium: false,
  isDataEditor: false,
  isAdmin: false,
};

const ALL_TRUE: NavEntitlements = {
  premium: true,
  isDataEditor: true,
  isAdmin: true,
};

describe('navigation.ts', () => {
  describe('NAV_ITEMS and NAV_GROUPS', () => {
    it('defines the three ordered navigation groups', () => {
      expect(NAV_GROUPS).toEqual(['Reports', 'Workspace', 'Operations']);
    });

    it('contains all 10 expected routes with unique ids, hashes, and descriptions', () => {
      expect(NAV_ITEMS).toHaveLength(10);
      expect(DEFAULT_NAV_ID).toBe('guidance');

      const ids = NAV_ITEMS.map((item) => item.id);
      const hashes = NAV_ITEMS.map((item) => item.hash);
      expect(new Set(ids).size).toBe(10);
      expect(new Set(hashes).size).toBe(10);

      for (const item of NAV_ITEMS) {
        expect(item.description.trim().length).toBeGreaterThan(0);
        expect(item.hash.startsWith('#')).toBe(false);
        expect(NAV_GROUPS).toContain(item.group);
        expect(item.icon).toBeDefined();
      }

      const byId = new Map(NAV_ITEMS.map((i) => [i.id, i]));
      expect(byId.get('guidance')).toMatchObject({
        label: 'Guidance',
        group: 'Reports',
        hash: 'reports/guidance',
      });
      expect(byId.get('price-review')).toMatchObject({
        label: 'Price Review',
        group: 'Reports',
        hash: 'reports/price-review',
      });
      expect(byId.get('seasonal')).toMatchObject({
        label: 'Seasonal',
        group: 'Reports',
        hash: 'reports/seasonal',
      });
      expect(byId.get('cost-impact')).toMatchObject({
        label: 'Cost Impact',
        group: 'Reports',
        hash: 'reports/cost-impact',
      });
      expect(byId.get('spreads')).toMatchObject({
        label: 'Spreads',
        group: 'Reports',
        hash: 'reports/spreads',
      });
      expect(byId.get('companies')).toMatchObject({
        label: 'Companies & Materials',
        group: 'Workspace',
        hash: 'settings/companies',
      });
      expect(byId.get('commodities')).toMatchObject({
        label: 'Commodities & Alerts',
        group: 'Workspace',
        hash: 'settings/commodities',
        requiresPremium: true,
      });
      expect(byId.get('manual')).toMatchObject({
        label: 'Manual Entry',
        group: 'Workspace',
        hash: 'settings/manual',
        requiresDataEditor: true,
      });
      expect(byId.get('admin')).toMatchObject({
        label: 'Admin',
        group: 'Workspace',
        hash: 'settings/admin',
        requiresAdmin: true,
      });
      expect(byId.get('monitor')).toMatchObject({
        label: 'Pipeline Monitor',
        group: 'Operations',
        hash: 'monitor',
        requiresAdmin: true,
      });
    });
  });

  describe('parseNavHash', () => {
    it('defaults empty, root, bare reports, and unknown hashes to guidance', () => {
      expect(parseNavHash('')).toBe('guidance');
      expect(parseNavHash('#')).toBe('guidance');
      expect(parseNavHash('#/')).toBe('guidance');
      expect(parseNavHash('#reports')).toBe('guidance');
      expect(parseNavHash('#reports/guidance')).toBe('guidance');
      expect(parseNavHash('#reports/unknown')).toBe('guidance');
      expect(parseNavHash('#unknown')).toBe('guidance');
      expect(parseNavHash('#foo/bar')).toBe('guidance');
    });

    it('parses all report routes with or without leading slash', () => {
      expect(parseNavHash('#reports/price-review')).toBe('price-review');
      expect(parseNavHash('#reports/seasonal')).toBe('seasonal');
      expect(parseNavHash('#/reports/seasonal')).toBe('seasonal');
      expect(parseNavHash('#reports/cost-impact')).toBe('cost-impact');
      expect(parseNavHash('#reports/spreads')).toBe('spreads');
    });

    it('parses settings routes and defaults bare or unknown settings to companies', () => {
      expect(parseNavHash('#settings')).toBe('companies');
      expect(parseNavHash('#/settings')).toBe('companies');
      expect(parseNavHash('#settings/unknown')).toBe('companies');
      expect(parseNavHash('#settings/companies')).toBe('companies');
      expect(parseNavHash('#settings/commodities')).toBe('commodities');
      expect(parseNavHash('#settings/manual')).toBe('manual');
      expect(parseNavHash('#settings/admin')).toBe('admin');
    });

    it('parses monitor route', () => {
      expect(parseNavHash('#monitor')).toBe('monitor');
      expect(parseNavHash('#/monitor')).toBe('monitor');
    });
  });

  describe('isNavItemVisible and getVisibleNavGroups', () => {
    it('hides gated items and omits empty Operations group for basic users', () => {
      const byId = new Map(NAV_ITEMS.map((i) => [i.id, i]));
      expect(isNavItemVisible(byId.get('guidance')!, ALL_FALSE)).toBe(true);
      expect(isNavItemVisible(byId.get('companies')!, ALL_FALSE)).toBe(true);
      expect(isNavItemVisible(byId.get('commodities')!, ALL_FALSE)).toBe(false);
      expect(isNavItemVisible(byId.get('manual')!, ALL_FALSE)).toBe(false);
      expect(isNavItemVisible(byId.get('admin')!, ALL_FALSE)).toBe(false);
      expect(isNavItemVisible(byId.get('monitor')!, ALL_FALSE)).toBe(false);

      const groups = getVisibleNavGroups(ALL_FALSE);
      expect(groups.map((g) => g.group)).toEqual(['Reports', 'Workspace']);
      expect(groups[0].items.map((i) => i.id)).toEqual([
        'guidance',
        'price-review',
        'seasonal',
        'cost-impact',
        'spreads',
      ]);
      expect(groups[1].items.map((i) => i.id)).toEqual(['companies']);
    });

    it('reveals commodities for premium, manual for data editor, and admin + monitor for admin', () => {
      const premiumGroups = getVisibleNavGroups({
        ...ALL_FALSE,
        premium: true,
      });
      expect(premiumGroups.map((g) => g.group)).toEqual(['Reports', 'Workspace']);
      expect(premiumGroups[1].items.map((i) => i.id)).toEqual([
        'companies',
        'commodities',
      ]);

      const editorGroups = getVisibleNavGroups({
        ...ALL_FALSE,
        isDataEditor: true,
      });
      expect(editorGroups[1].items.map((i) => i.id)).toEqual([
        'companies',
        'manual',
      ]);

      const adminGroups = getVisibleNavGroups({
        ...ALL_FALSE,
        isAdmin: true,
      });
      expect(adminGroups.map((g) => g.group)).toEqual([
        'Reports',
        'Workspace',
        'Operations',
      ]);
      expect(adminGroups[1].items.map((i) => i.id)).toEqual([
        'companies',
        'admin',
      ]);
      expect(adminGroups[2].items.map((i) => i.id)).toEqual(['monitor']);

      const allGroups = getVisibleNavGroups(ALL_TRUE);
      expect(allGroups.flatMap((g) => g.items)).toHaveLength(10);
    });
  });

  describe('resolveAuthorizedNavItem', () => {
    it('redirects unauthorized #monitor to guidance', () => {
      expect(resolveAuthorizedNavItem('#monitor', ALL_FALSE).id).toBe('guidance');
      expect(
        resolveAuthorizedNavItem('#monitor', {
          ...ALL_FALSE,
          premium: true,
          isDataEditor: true,
        }).id
      ).toBe('guidance');
      expect(resolveAuthorizedNavItem('#monitor', ALL_TRUE).id).toBe('monitor');
    });

    it('redirects unauthorized #settings sub-routes to companies', () => {
      expect(
        resolveAuthorizedNavItem('#settings/commodities', ALL_FALSE).id
      ).toBe('companies');
      expect(resolveAuthorizedNavItem('#settings/manual', ALL_FALSE).id).toBe(
        'companies'
      );
      expect(resolveAuthorizedNavItem('#settings/admin', ALL_FALSE).id).toBe(
        'companies'
      );
    });

    it('allows gated routes when entitled', () => {
      expect(
        resolveAuthorizedNavItem('#settings/commodities', {
          ...ALL_FALSE,
          premium: true,
        }).id
      ).toBe('commodities');
      expect(
        resolveAuthorizedNavItem('#settings/manual', {
          ...ALL_FALSE,
          isDataEditor: true,
        }).id
      ).toBe('manual');
      expect(
        resolveAuthorizedNavItem('#settings/admin', {
          ...ALL_FALSE,
          isAdmin: true,
        }).id
      ).toBe('admin');
    });
  });

  describe('navItemToHash', () => {
    it('returns canonical hash without leading #', () => {
      expect(navItemToHash('guidance')).toBe('reports/guidance');
      expect(navItemToHash('price-review')).toBe('reports/price-review');
      expect(navItemToHash('seasonal')).toBe('reports/seasonal');
      expect(navItemToHash('cost-impact')).toBe('reports/cost-impact');
      expect(navItemToHash('spreads')).toBe('reports/spreads');
      expect(navItemToHash('companies')).toBe('settings/companies');
      expect(navItemToHash('commodities')).toBe('settings/commodities');
      expect(navItemToHash('manual')).toBe('settings/manual');
      expect(navItemToHash('admin')).toBe('settings/admin');
      expect(navItemToHash('monitor')).toBe('monitor');
    });
  });
});
