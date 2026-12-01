import { request } from './request';
import { API_ENDPOINTS } from './endpoints';

export const DEFAULT_FEATURE_FLAGS = {
  sales: {
    attendance: true,
    routes: true,
    customers: true,
    orders: true,
    van_stock: true,
    promos: true,
    allowances: true,
    targets: true,
  },
  supervisor: {
    dashboard: true,
    targets: true,
    tracking: true,
    routes: true,
    orders: true,
    reports: true,
    customers: true,
    promotions: true,
    attendance: true,
    users: true,
  },
  admin: {
    dashboard: true,
    deposits: true,
    targets: true,
    tracking: true,
    routes: true,
    orders: true,
    allowances: true,
    reports: true,
    accounting: true,
    customers: true,
    products: true,
    van_stocks: true,
    promotions: true,
    attendance: true,
    users: true,
  },
};

export const SUPERVISOR_BLOCKED_KEYS = new Set([
  'accounting',
  'deposits',
  'products',
  'allowances',
]);

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('alsyifa_user') || '{}');
  } catch {
    return {};
  }
}

export function getStoredFeatureFlags() {
  try {
    const raw = localStorage.getItem('alsyifa_feature_flags');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        sales: { ...DEFAULT_FEATURE_FLAGS.sales, ...(parsed.sales || {}) },
        supervisor: { ...DEFAULT_FEATURE_FLAGS.supervisor, ...(parsed.supervisor || {}) },
        admin: { ...DEFAULT_FEATURE_FLAGS.admin, ...(parsed.admin || {}) },
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_FEATURE_FLAGS;
}

export function saveFeatureFlagsToStorage(flags) {
  if (!flags) return;
  localStorage.setItem('alsyifa_feature_flags', JSON.stringify(flags));
}

export function isFeatureEnabled(role, featureKey) {
  if (role === 'owner') return true;
  if (role === 'supervisor' && SUPERVISOR_BLOCKED_KEYS.has(featureKey)) {
    return false;
  }
  const storedUser = getStoredUser();
  if (storedUser?.role === role && storedUser?.feature_flags && featureKey in storedUser.feature_flags) {
    return storedUser.feature_flags[featureKey] !== false;
  }
  const allFlags = getStoredFeatureFlags();
  const roleFlags = allFlags[role];
  if (!roleFlags) return true;
  if (featureKey in roleFlags) {
    return roleFlags[featureKey] !== false;
  }
  return true;
}

export async function syncFeatureFlagsFromServer() {
  try {
    const res = await request.get(API_ENDPOINTS.SETTINGS.FEATURE_FLAGS);
    if (res?.data?.flags) {
      saveFeatureFlagsToStorage(res.data.flags);
      const user = getStoredUser();
      if (user?.role && res.data.flags[user.role]) {
        localStorage.setItem(
          'alsyifa_user',
          JSON.stringify({ ...user, feature_flags: res.data.flags[user.role] })
        );
      }
      return res.data.flags;
    }
  } catch {
    // ignore network errors
  }
  return getStoredFeatureFlags();
}
