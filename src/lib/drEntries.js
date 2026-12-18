// One display row per DR entry, each carrying the delivery location its own
// delivery code maps to (through the client's route configuration).
// Trips saved before multi-DR support fall back to their single DR fields.
export function getDrRows(trip, routes = []) {
  const entries = (trip?.dr_entries || []).filter(e => e?.dr_number || e?.delivery_code);
  const list = entries.length
    ? entries
    : [{ dr_number: trip?.dr_number || '', delivery_code: trip?.delivery_code || '' }];

  return list.map(entry => {
    const code = (entry.delivery_code || '').trim();
    const savedLocation = (entry.delivery_location || '').trim();
    const match = code
      ? (routes || []).find(r => (r?.delivery_code || '').trim().toLowerCase() === code.toLowerCase())
      : null;
    return {
      dr_number: (entry.dr_number || '').trim(),
      delivery_code: code,
      delivery_location: (savedLocation || match?.delivery_location || trip?.delivery_location || '').trim(),
    };
  });
}

// "Delivery location (Delivery code)"
export function deliveryWithCode(location, code) {
  const loc = (location || '').trim();
  const cd = (code || '').trim();
  if (loc && cd) return `${loc} (${cd})`;
  return loc || cd || '—';
}

// "Pickup → Delivery location (Delivery code)"
export function drRouteLabel(dr, pickupLocation = '') {
  if (!dr) return '—';
  const location = (dr.delivery_location || '').trim();
  const code = (dr.delivery_code || '').trim();
  const destination = location && code ? `${location} (${code})` : location || code || '—';
  const pickup = (pickupLocation || '').trim();
  return pickup ? `${pickup} → ${destination}` : destination;
}