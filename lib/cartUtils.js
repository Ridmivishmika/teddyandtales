/**
 * Per-user cart persistence helpers.
 * Carts are only persisted when a buyer is logged in, keyed by user ID or email.
 */

export function getCartStorageKey(user) {
  if (!user) return null;
  const identifier = user.id || user._id || user.userId || (user.email ? user.email.toLowerCase().trim() : null);
  return identifier ? `teddy_cart_${identifier}` : null;
}

export function loadUserCart(user) {
  if (typeof window === 'undefined' || !user) return [];
  const key = getCartStorageKey(user);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserCart(user, items) {
  if (typeof window === 'undefined' || !user) return;
  const key = getCartStorageKey(user);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(Array.isArray(items) ? items : []));
  } catch (e) {
    console.warn('Could not save user cart:', e);
  }
}

export function clearUserCart(user) {
  if (typeof window === 'undefined' || !user) return;
  const key = getCartStorageKey(user);
  if (!key) return;
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
