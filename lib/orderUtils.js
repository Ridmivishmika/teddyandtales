/**
 * Format a shippingAddress object or string into a readable single-line string.
 */
export function formatShippingAddress(addr) {
  if (!addr) return '';
  if (typeof addr === 'string') return addr;
  if (typeof addr === 'object') {
    return [addr.address, addr.apartment, addr.city, addr.state, addr.postalCode, addr.country]
      .filter((part) => typeof part === 'string' && part.trim() !== '')
      .join(', ');
  }
  return String(addr);
}

/**
 * Normalize an Order document for client JSON responses.
 */
export function serializeOrder(order) {
  return {
    ...order,
    id: order._id ? order._id.toString() : order.id,
    shippingAddress: formatShippingAddress(order.shippingAddress),
  };
}
