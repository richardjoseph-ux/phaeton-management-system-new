import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';

export default function DrEntriesEditor({ entries, onChange, codeOptions = [], disabled = false }) {
  const update = (idx, key, value) =>
    onChange(entries.map((entry, i) => (i === idx ? { ...entry, [key]: value } : entry)));

  const add = () =>
    onChange([...entries, { dr_number: '', delivery_code: codeOptions[0]?.code || '' }]);

  const remove = (idx) => onChange(entries.filter((_, i) => i !== idx));

  return (
    <div className="col-span-2">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">DR Numbers &amp; Delivery Codes</h3>
        <Button type="button" variant="outline" size="sm" onClick={add} disabled={disabled}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add DR
        </Button>
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No DR numbers added yet.</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Input
                className="h-9 font-mono text-sm"
                placeholder={`DR number ${idx + 1}`}
                value={entry.dr_number || ''}
                onChange={e => update(idx, 'dr_number', e.target.value)}
                disabled={disabled}
              />
              <Select
                value={entry.delivery_code || ''}
                onValueChange={v => update(idx, 'delivery_code', v)}
                disabled={disabled || codeOptions.length === 0}
              >
                <SelectTrigger className="h-9 w-44 shrink-0">
                  <SelectValue placeholder="Delivery code" />
                </SelectTrigger>
                <SelectContent>
                  {codeOptions.map((option, i) => (
                    <SelectItem key={`${option.code}-${i}`} value={option.code}>{option.code}</SelectItem>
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
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground mt-1.5">
        Each DR can have its own delivery code. Rate and payroll stay as one amount for the trip.
      </p>
    </div>
  );
}