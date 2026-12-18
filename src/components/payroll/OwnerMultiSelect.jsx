import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronsUpDown } from 'lucide-react';

export default function OwnerMultiSelect({ owners, counts, selected, onChange, disabled }) {
  const [open, setOpen] = useState(false);

  const totalTrips = owners.reduce((sum, o) => sum + (counts[o.plate_number] || 0), 0);
  const label = selected.length === 0
    ? `All Owners (${totalTrips})`
    : selected.length === 1
      ? `${selected[0]} — ${owners.find(o => o.plate_number === selected[0])?.owner_name || ''}`
      : `${selected.length} owners selected`;

  const toggle = (plate) => {
    onChange(selected.includes(plate) ? selected.filter(p => p !== plate) : [...selected, plate]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" className="w-72 justify-between font-normal" disabled={disabled}>
          <span className="truncate">{label}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Owners / Drivers</span>
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onChange([])}>Select all</Button>
        </div>
        <div className="max-h-64 overflow-y-auto py-1">
          {owners.length === 0 && (
            <p className="px-3 py-3 text-xs text-muted-foreground">No owners found.</p>
          )}
          {owners.map(o => (
            <label
              key={o.plate_number}
              className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted/50 cursor-pointer"
            >
              <Checkbox
                checked={selected.includes(o.plate_number)}
                onCheckedChange={() => toggle(o.plate_number)}
              />
              <span className="font-mono font-medium">{o.plate_number}</span>
              <span className="text-muted-foreground truncate">{o.owner_name}</span>
              <span className="ml-auto text-xs text-muted-foreground">{counts[o.plate_number] || 0}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}