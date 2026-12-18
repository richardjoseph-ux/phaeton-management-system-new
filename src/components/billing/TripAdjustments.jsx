import { formatAmount } from '@/lib/dateUtils';

/**
 * Shows the Backload and Special Trip additions under a trip's amount
 * on the Accounting top sheets. Renders nothing when both are zero.
 */
export default function TripAdjustments({ trip, className = '' }) {
  const backload = Number(trip?.backload_amount) || 0;
  const specialTrip = Number(trip?.special_trip_total) || 0;

  if (backload <= 0 && specialTrip <= 0) return null;

  return (
    <div className={`space-y-0.5 ${className}`}>
      {backload > 0 && (
        <div className="text-[10px] font-normal text-emerald-600 whitespace-nowrap">
          Backload +₱{formatAmount(backload)}
        </div>
      )}
      {specialTrip > 0 && (
        <div className="text-[10px] font-normal text-blue-600 whitespace-nowrap">
          Special Trip +₱{formatAmount(specialTrip)}
        </div>
      )}
    </div>
  );
}