import {
  BarChart3,
  Building2,
  Calculator,
  LayoutDashboard,
  Lightbulb,
  PencilLine,
  ShieldCheck,
  Shuffle,
  Sliders,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

/** Top-level navigation groups shown in the app shell sidebar and drawer. */
export type NavGroup = 'Reports' | 'Workspace' | 'Operations';

/** Canonical identifiers for every route in the dashboard. */
export type NavId =
  | 'guidance'
  | 'price-review'
  | 'seasonal'
  | 'cost-impact'
  | 'spreads'
  | 'companies'
  | 'commodities'
  | 'manual'
  | 'admin'
  | 'monitor';

/** Entitlement flags controlling route visibility and access. */
export interface NavEntitlements {
  premium: boolean;
  isDataEditor: boolean;
  isAdmin: boolean;
}

/** Single navigation entry rendered in the sidebar, drawer, and top bar. */
export interface NavItem {
  id: NavId;
  label: string;
  group: NavGroup;
  hash: string;
  description: string;
  icon: LucideIcon;
  requiresPremium?: boolean;
  requiresDataEditor?: boolean;
  requiresAdmin?: boolean;
}

/** Visible navigation group paired with its authorized items. */
export interface NavGroupSection {
  group: NavGroup;
  items: NavItem[];
}

/** Ordered list of navigation groups in the sidebar and drawer. */
export const NAV_GROUPS: readonly NavGroup[] = [
  'Reports',
  'Workspace',
  'Operations',
] as const;

/** Default route ID for empty, root, or unrecognized hashes. */
export const DEFAULT_NAV_ID: NavId = 'guidance';

const DEFAULT_SETTINGS_ID: NavId = 'companies';

/** Complete ordered list of all 10 dashboard routes. */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'guidance',
    label: 'Guidance',
    group: 'Reports',
    hash: 'reports/guidance',
    description:
      'Blended cost trends, seasonal buy-timing, substitutions, and forecast',
    icon: Lightbulb,
  },
  {
    id: 'price-review',
    label: 'Price Review',
    group: 'Reports',
    hash: 'reports/price-review',
    description:
      'Weekly-into-monthly scan of commodity prices and month-over-month moves',
    icon: BarChart3,
  },
  {
    id: 'seasonal',
    label: 'Seasonal',
    group: 'Reports',
    hash: 'reports/seasonal',
    description:
      'Calendar-year seasonal patterns and year-over-year price comparisons',
    icon: TrendingUp,
  },
  {
    id: 'cost-impact',
    label: 'Cost Impact',
    group: 'Reports',
    hash: 'reports/cost-impact',
    description:
      'Quarterly commodity moves translated into per-kg product cost impact',
    icon: Calculator,
  },
  {
    id: 'spreads',
    label: 'Spreads',
    group: 'Reports',
    hash: 'reports/spreads',
    description:
      'Price spreads between commodities vs historical mean and ±1σ bands',
    icon: Shuffle,
  },
  {
    id: 'companies',
    label: 'Companies & Materials',
    group: 'Workspace',
    hash: 'settings/companies',
    description:
      'Manage companies, material BOM recipes, and read-only sharing',
    icon: Building2,
  },
  {
    id: 'commodities',
    label: 'Commodities & Alerts',
    group: 'Workspace',
    hash: 'settings/commodities',
    description:
      'Weekly email guidance alerts and per-report commodity visibility',
    icon: Sliders,
    requiresPremium: true,
  },
  {
    id: 'manual',
    label: 'Manual Entry',
    group: 'Workspace',
    hash: 'settings/manual',
    description: 'Inspect and apply manual price overrides for specific dates',
    icon: PencilLine,
    requiresDataEditor: true,
  },
  {
    id: 'admin',
    label: 'Admin',
    group: 'Workspace',
    hash: 'settings/admin',
    description: 'Manage user plans and run extraction probes',
    icon: ShieldCheck,
    requiresAdmin: true,
  },
  {
    id: 'monitor',
    label: 'Pipeline Monitor',
    group: 'Operations',
    hash: 'monitor',
    description:
      'Track PDF ingestion runs, stage timelines, and extraction metrics',
    icon: LayoutDashboard,
    requiresAdmin: true,
  },
] as const;

const ITEM_BY_ID = new Map<NavId, NavItem>(
  NAV_ITEMS.map((item) => [item.id, item])
);
const ITEM_BY_HASH = new Map<string, NavItem>(
  NAV_ITEMS.map((item) => [item.hash, item])
);

/**
 * Looks up a navigation item by its route ID, falling back to Guidance.
 * @param {NavId} id Route identifier.
 * @returns {NavItem} Matching navigation item.
 */
function getNavItem(id: NavId): NavItem {
  return ITEM_BY_ID.get(id) ?? NAV_ITEMS[0];
}

/**
 * Parses a URL hash string into a canonical {@link NavId}.
 * @param {string} rawHash Window location hash (with or without leading `#`).
 * @returns {NavId} Resolved route ID (`guidance` default, `companies` for bare `#settings`).
 */
export function parseNavHash(rawHash: string): NavId {
  const clean = (rawHash || '')
    .replace(/^#\/?/, '')
    .split('?')[0]
    .trim()
    .toLowerCase();
  if (!clean) return DEFAULT_NAV_ID;

  const [base = '', sub = ''] = clean.split('/');
  if (base === 'monitor') return 'monitor';

  if (base === 'settings') {
    const match = ITEM_BY_HASH.get(`settings/${sub}`);
    return match ? match.id : DEFAULT_SETTINGS_ID;
  }

  if (base === 'reports') {
    const match = ITEM_BY_HASH.get(`reports/${sub}`);
    return match ? match.id : DEFAULT_NAV_ID;
  }

  return DEFAULT_NAV_ID;
}

/**
 * Checks whether a user with the given entitlements may see and access an item.
 * @param {NavItem} item Navigation item definition.
 * @param {NavEntitlements} entitlements Current user entitlement flags.
 * @returns {boolean} True when the route is accessible to the user.
 */
export function isNavItemVisible(
  item: NavItem,
  entitlements: NavEntitlements
): boolean {
  if (item.requiresAdmin && !entitlements.isAdmin) return false;
  if (item.requiresDataEditor && !entitlements.isDataEditor) return false;
  if (item.requiresPremium && !entitlements.premium) return false;
  return true;
}

/**
 * Returns ordered navigation groups containing only visible items, omitting empty groups.
 * @param {NavEntitlements} entitlements Current user entitlement flags.
 * @returns {NavGroupSection[]} Non-empty navigation groups in display order.
 */
export function getVisibleNavGroups(
  entitlements: NavEntitlements
): NavGroupSection[] {
  const sections: NavGroupSection[] = [];
  for (const group of NAV_GROUPS) {
    const items = NAV_ITEMS.filter(
      (item) => item.group === group && isNavItemVisible(item, entitlements)
    );
    if (items.length > 0) {
      sections.push({ group, items });
    }
  }
  return sections;
}

/**
 * Resolves a raw URL hash to an authorized {@link NavItem} for the user.
 * Redirects unauthorized `#monitor` requests to `guidance`, and unauthorized
 * `#settings/*` requests to `companies`.
 * @param {string} rawHash Window location hash.
 * @param {NavEntitlements} entitlements Current user entitlement flags.
 * @returns {NavItem} Authorized navigation item.
 */
export function resolveAuthorizedNavItem(
  rawHash: string,
  entitlements: NavEntitlements
): NavItem {
  const item = getNavItem(parseNavHash(rawHash));
  if (isNavItemVisible(item, entitlements)) return item;
  return item.group === 'Workspace'
    ? getNavItem(DEFAULT_SETTINGS_ID)
    : getNavItem(DEFAULT_NAV_ID);
}

/**
 * Converts a {@link NavId} to its canonical hash string without a leading `#`.
 * @param {NavId} id Route identifier.
 * @returns {string} Canonical hash path (e.g. `reports/guidance`, `monitor`).
 */
export function navItemToHash(id: NavId): string {
  return getNavItem(id).hash;
}
