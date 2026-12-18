import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';

export default function DrEntriesEditor({ entries, onChange, routeOptions = [], disabled = false }) {
  // Delivery locations come from the selected client's routes for the trip's pickup.
  const locations = [...new Set(routeOptions.map(r => r.delivery_location).filter(Boolean))];

  const codesFor = (location) => [...new Set(
    routeOptions
      .filter(r => r.delivery_location?.trim().toUpperCase() === (location || '').trim().toUpperCase())
      .map(r => r.delivery_code)
      .filter(Boolean)
  )];

  const update = (idx, patch) =>
    onChange(entries.map((entry, i) => (i === idx ? { ...entry, ...patch } : entry)));

  const add = () =>
    onChange([...entries, { dr_number: '', delivery_location: '', delivery_code: '' }]);

  const remove = (idx) => onChange(entries.filter((_, i) => i !== idx));

  // Choosing the location fills that DR's delivery code from the matching route.
  const changeLocation = (idx, location) => {
    const codes = codesFor(location);
    update(idx, { delivery_location: location, delivery_code: codes[0] || '' });
  };

  return (
    <div className="col-span-2">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">DR Numbers, Locations &amp; Codes</h3>
        <Button type="button" variant="outline" size="sm" onClick={add} disabled={disabled}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add DR
        </Button>
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No DR numbers added yet.</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry, idx) => {
            const codeOptions = codesFor(entry.delivery_location);
            return (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  className="h-9 font-mono text-sm"
                  placeholder={`DR number ${idx + 1}`}
                  value={entry.dr_number || ''}
                  onChange={e => update(idx, { dr_number: e.target.value })}
                  disabled={disabled}
                />
                <Select
                  value={entry.delivery_location || ''}
                  onValueChange={v => changeLocation(idx, v)}
                  disabled={disabled || locations.length === 0}
                >
                  <SelectTrigger className="h-9 w-56 shrink-0" title={entry.delivery_location || 'Delivery location'}>
                    <SelectValue placeholder="Delivery location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((location, i) => (
                      <SelectItem key={`${location}-${i}`} value={location}>{location}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={entry.delivery_code || ''}
                  onValueChange={v => update(idx, { delivery_code: v })}
                  disabled={disabled || codeOptions.length === 0}
                >
                  <SelectTrigger className="h-9 w-36 shrink-0">
                    <SelectValue placeholder="Code" />
                  </SelectTrigger>
                  <SelectContent>
                    {codeOptions.map((code, i) => (
                      <SelectItem key={`${code}-${i}`} value={code}>{code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="p-1.5 text-red-400 hover:text-red-600 shrink-0"
                  title="Remove DR"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground mt-1.5">
        Each DR can have its own delivery location and code. Rate and payroll stay as one amount for the trip.
      </p>
    </div>
  );
}