import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const peso = (n) => `₱${(Number(n) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function SpecialTripEditor({ enabled, amount, drCount = 0, onChange }) {
  // The first DR is covered by the route rate; every DR after it carries the amount.
  const extraDrs = Math.max(drCount - 1, 0);
  const total = enabled ? (Number(amount) || 0) * extraDrs : 0;

  return (
    <div className="col-span-2 rounded-lg border bg-muted/30 px-3 py-2.5 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label htmlFor="special-trip" className="text-sm">Special Trip</Label>
          <p className="text-xs text-muted-foreground">The amount is added to the gross rate once for every DR after the first</p>
        </div>
        <Switch
          id="special-trip"
          checked={Boolean(enabled)}
          onCheckedChange={v => onChange({ is_special_trip: v })}
        />
      </div>

      {enabled && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5 w-40">
            <Label className="text-xs text-muted-foreground">Amount per extra DR</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={amount ?? ''}
              onChange={e => onChange({ special_trip_amount: e.target.value })}
              placeholder="0.00"
            />
          </div>
          <p className="text-xs text-muted-foreground pb-2">
            {extraDrs > 0
              ? `${extraDrs} extra DR × ${peso(amount)} = ${peso(total)} added to gross`
              : 'Add another DR number to apply this amount'}
          </p>
        </div>
      )}
    </div>
  );
}