import { formatAmount } from '@/lib/dateUtils';
import { getDrRows } from '@/lib/drEntries';

/** Special trip charges every DR beyond the first one. */
export const specialTripExtraDrops = (trip) => Math.max(getDrRows(trip).length - 1, 0);

/** Short payroll remarks for a trip: backload flag and how many extra drops it carried. */
export const tripRemarkLines = (trip) => {
  const lines = [];
  if (trip?.is_backload || Number(trip?.backload_amount) > 0) lines.push('Backload');
  const extras = specialTripExtraDrops(trip);
  if (extras > 0) lines.push(`${extras} extra drop${extras === 1 ? '' : 's'}`);
  return lines;
};

/**
 * Amount lines printed under a trip's rate in billing exports: the Backload
 * addition and the Special Trip breakdown (extra drop count, each drop amount,
 * then the total) already included in the gross rate.
 */
export const tripAdjustmentLines = (trip) => {
  const lines = [];
  const backload = Number(trip?.backload_amount) || 0;
  const specialTrip = Number(trip?.special_trip_total) || 0;
  const perDrop = Number(trip?.special_trip_amount) || 0;

  if (backload > 0) lines.push(`Backload +P${formatAmount(backload)}`);

  if (specialTrip > 0) {
    const extras = specialTripExtraDrops(trip)
      || (perDrop > 0 ? Math.round(specialTrip / perDrop) : 0);
    const each = perDrop || (extras > 0 ? specialTrip / extras : specialTrip);
    lines.push(`Special Trip: ${extras} extra drop${extras === 1 ? '' : 's'}`);
    lines.push(`  ${extras} x P${formatAmount(each)} = P${formatAmount(specialTrip)}`);
  }

  return lines;
};