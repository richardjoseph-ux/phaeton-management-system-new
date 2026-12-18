import { formatAmount } from '@/lib/dateUtils';
import { specialTripExtraDrops } from '@/lib/tripAdjustments';

/**
 * Shows the Backload and Special Trip additions under a trip's amount
 * on the Accounting top sheets. Renders nothing when both are zero.
 */
export default function TripAdjustments({ trip, className = '' }) {
  const backload = Number(trip?.backload_amount) || 0;
  const specialTrip = Number(trip?.special_trip_total) || 0;
  const perDrop = Number(trip?.special_trip_amount) || 0;

  if (backload <= 0 && specialTrip <= 0) return null;

  const extras = specialTripExtraDrops(trip)
    || (perDrop > 0 ? Math.round(specialTrip / perDrop) : 0);
  const each = perDrop || (extras > 0 ? specialTrip / extras : specialTrip);

  return (
    <div className={`space-y-0.5 ${className}`}>
      {backload > 0 && (
        <div className="text-[10px] font-normal text-emerald-600 whitespace-nowrap">
          Backload +₱{formatAmount(backload)}
        </div>
      )}
      {specialTrip > 0 && (
        <div className="text-[10px] font-normal text-blue-600 leading-snug">
          <div>Special Trip — {extras} extra drop{extras === 1 ? '' : 's'}</div>
          {Array.from({ length: extras }).map((_, i) => (
            <div key={i} className="pl-1.5">Drop {i + 2} +₱{formatAmount(each)}</div>
          ))}
          <div className="pl-1.5 font-medium">Total +₱{formatAmount(specialTrip)}</div>
        </div>
      )}
    </div>
  );
}