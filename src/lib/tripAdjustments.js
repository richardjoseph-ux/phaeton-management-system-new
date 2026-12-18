import { formatAmount } from '@/lib/dateUtils';

/**
 * Amount lines printed under a trip's rate in billing exports:
 * the Backload and Special Trip additions already included in the gross rate.
 */
export const tripAdjustmentLines = (trip) => {
  const lines = [];
  const backload = Number(trip?.backload_amount) || 0;
  const specialTrip = Number(trip?.special_trip_total) || 0;
  if (backload > 0) lines.push(`Backload +P${formatAmount(backload)}`);
  if (specialTrip > 0) lines.push(`Special Trip +P${formatAmount(specialTrip)}`);
  return lines;
};