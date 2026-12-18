import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { calculateTripFees } from '@/lib/feeCalculator';
import DrEntriesEditor from '@/components/trips/DrEntriesEditor';
import SpecialTripEditor from '@/components/trips/SpecialTripEditor';
import { Switch } from '@/components/ui/switch';

export default function TripForm({ open, onClose, onSaved, editData, isDuplicate = false, clients, subcontractors, billingCycles }) {
  const [form, setForm] = useState({
    plate_number: '', subcontractor_id: '', owner_name: '', truck_type: '',
    client_account_id: '', client_name: '', sub_account_id: '', sub_account_name: '',
    pickup_location: '',
    delivery_location: '', delivery_code: '', trip_route_code: '',
    first_cheque_date: '', delivery_date: '', billing_date: '',
    particular: '', waybill_number: '',
    billing_cycle_id: '', billing_cycle_name: '', is_backload: false,
    is_special_trip: false, special_trip_amount: ''
  });
  const [drEntries, setDrEntries] = useState([{ dr_number: '', delivery_location: '', delivery_code: '' }]);
  const [saving, setSaving] = useState(false);
  const [pickupOpen, setPickupOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [pickupSearch, setPickupSearch] = useState('');
  const [deliverySearch, setDeliverySearch] = useState('');
  const [codeSearch, setCodeSearch] = useState('');

  // Derived options
  const selectedClient = clients.find(c => c.id === form.client_account_id);
  const pickupOptions = [...new Set((selectedClient?.routes || []).map(r => r.pickup_location).filter(Boolean))];
  
  // Filter routes by client and pickup location safely matching space/casing anomalies
  const routesForPickup = (selectedClient?.routes || []).filter(r => 
    r.pickup_location?.trim().toUpperCase() === form.pickup_location?.trim().toUpperCase()
  );
  
  // Get unique delivery locations for current client + pickup
  const deliveryLocations = [...new Set(routesForPickup.map(r => r.delivery_location).filter(Boolean))];
  
  // Get delivery codes for selected delivery location safely
  const codesForDelivery = routesForPickup
    .filter(r => r.delivery_location?.trim().toUpperCase() === form.delivery_location?.trim().toUpperCase())
    .map(r => ({ code: r.delivery_code, trip_route_code: r.trip_route_code || '' }));

  // Get unique plate numbers
  const uniquePlates = [...new Set(
  subcontractors
    .filter(s => s.status === 'Active')
    .map(s => s.plate_number)
    .filter(Boolean)
)];
  
  // Get truck types available for the selected plate
  const availableTruckTypes = [...new Set(
    subcontractors
      .filter(s => s.plate_number?.toUpperCase() === form.plate_number.toUpperCase())
      .map(s => s.truck_type)
      .filter(Boolean)
  )];

  // Helper targeting your schema layout explicitly: matchedRoute -> rates -> [truck_type]
  const getDirectRouteRate = (matchedRoute, truckType) => {
    if (!matchedRoute || !matchedRoute.rates || !truckType) return 0;
    
    const targetRates = matchedRoute.rates;
    
    // Direct lookup matching exact key string variations (e.g., 'Sub-4W')
    if (targetRates[truckType] !== undefined && targetRates[truckType] !== null) {
      return Number(targetRates[truckType]);
    }

    // Secondary deep string cleaning sweep to clear hyphen/case mismatches 
    const cleanedType = truckType.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    for (const key of Object.keys(targetRates)) {
      if (key.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanedType) {
        return Number(targetRates[key]);
      }
    }

    return 0;
  };

  useEffect(() => {
    if (editData) {
      setForm({
        plate_number: editData.plate_number || '',
        subcontractor_id: editData.subcontractor_id || '',
        owner_name: editData.owner_name || '',
        truck_type: editData.truck_type || '',
        client_account_id: editData.client_account_id || '',
        client_name: editData.client_name || '',
        sub_account_id: editData.sub_account_id || '',
        sub_account_name: editData.sub_account_name || '',
        pickup_location: editData.pickup_location || '',
        delivery_location: editData.delivery_location || '',
        delivery_code: editData.delivery_code || '',
        trip_route_code: editData.trip_route_code || '',
        first_cheque_date: editData.first_cheque_date || '',
        delivery_date: editData.delivery_date || '',
        billing_date: editData.billing_date || '',
        particular: editData.particular || '',
        waybill_number: editData.waybill_number || '',
        billing_cycle_id: editData.billing_cycle_id || '',
        billing_cycle_name: editData.billing_cycle_name || '',
        is_backload: Boolean(editData.is_backload),
        is_special_trip: Boolean(editData.is_special_trip),
        special_trip_amount: editData.special_trip_amount ?? '',
      });
    } else {
      setForm({
        plate_number: '', subcontractor_id: '', owner_name: '', truck_type: '',
        client_account_id: '', client_name: '', sub_account_id: '', sub_account_name: '',
        pickup_location: '',
        delivery_location: '', delivery_code: '', trip_route_code: '',
        first_cheque_date: '', delivery_date: '', billing_date: '',
        particular: '', waybill_number: '',
        billing_cycle_id: '', billing_cycle_name: '', is_backload: false,
        is_special_trip: false, special_trip_amount: ''
      });
    }

    const savedEntries = editData?.dr_entries?.length
      ? editData.dr_entries.map(e => ({
          dr_number: e.dr_number || '',
          delivery_location: e.delivery_location || editData.delivery_location || '',
          delivery_code: e.delivery_code || '',
        }))
      : (editData?.dr_number || editData?.delivery_code)
        ? [{
            dr_number: editData?.dr_number || '',
            delivery_location: editData?.delivery_location || '',
            delivery_code: editData?.delivery_code || '',
          }]
        : [{ dr_number: '', delivery_location: '', delivery_code: '' }];
    setDrEntries(savedEntries);
  }, [editData, open]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handlePlateChange = (value) => {
    const matchingSubs = subcontractors.filter(s => s.plate_number?.toUpperCase() === value.toUpperCase());
    
    if (matchingSubs.length === 0) {
      setForm(p => ({
        ...p,
        plate_number: value.toUpperCase(),
        subcontractor_id: '',
        owner_name: '',
        truck_type: '',
      }));
    } else if (matchingSubs.length === 1) {
      const sub = matchingSubs[0];
      setForm(p => ({
        ...p,
        plate_number: value.toUpperCase(),
        subcontractor_id: sub?.id || '',
        owner_name: sub?.owner_name || '',
        truck_type: sub?.truck_type || '',
      }));
    } else {
      setForm(p => ({
        ...p,
        plate_number: value.toUpperCase(),
        subcontractor_id: matchingSubs[0]?.id || '',
        owner_name: matchingSubs[0]?.owner_name || '',
        truck_type: '', 
      }));
    }
  };

  const handleClientChange = (clientId) => {
    const client = clients.find(c => c.id === clientId);
    setForm(p => ({
      ...p,
      client_account_id: clientId,
      client_name: client?.client_name || '',
      sub_account_id: '',
      sub_account_name: '',
      pickup_location: '',
      delivery_location: '',
      delivery_code: '',
      trip_route_code: '',
    }));
    setClientSearch('');
  };

  const handlePickupChange = (pickup) => {
    setForm(p => ({
      ...p,
      pickup_location: pickup,
      delivery_location: '',
      delivery_code: '',
      trip_route_code: '',
    }));
    setPickupSearch('');
  };

  // A trip with a single DR has a single route, so that DR's delivery selection
  // and the trip's rate route are kept in step in both directions.
  const syncSingleDr = (location, code) => {
    setDrEntries(prev => prev.length === 1
      ? [{ ...prev[0], delivery_location: location, delivery_code: code }]
      : prev);
  };

  const handleDrEntriesChange = (entries) => {
    setDrEntries(entries);
    if (entries.length !== 1) return;
    const entry = entries[0];
    if (!entry.delivery_location || !entry.delivery_code) return;
    const route = routesForPickup.find(r =>
      r.delivery_location?.trim().toUpperCase() === entry.delivery_location.trim().toUpperCase() &&
      r.delivery_code?.trim().toUpperCase() === entry.delivery_code.trim().toUpperCase()
    );
    setForm(p => (
      p.delivery_location === entry.delivery_location && p.delivery_code === entry.delivery_code
        ? p
        : {
            ...p,
            delivery_location: entry.delivery_location,
            delivery_code: entry.delivery_code,
            trip_route_code: route?.trip_route_code || p.trip_route_code,
          }
    ));
  };

  const handleDeliveryChange = (location) => {
    setForm(p => ({
      ...p,
      delivery_location: location,
      delivery_code: '',
      trip_route_code: '',
    }));
    syncSingleDr(location, '');
    setDeliverySearch('');
  };

  const handleCodeChange = (codeObj) => {
    setForm(p => ({
      ...p,
      delivery_code: codeObj.code,
      trip_route_code: codeObj.trip_route_code,
    }));
    syncSingleDr(form.delivery_location, codeObj.code);
    setCodeSearch('');
  };

  const handleBillingCycleChange = (cycleId) => {
    const cycle = billingCycles.find(c => c.id === cycleId);
    setForm(p => ({
      ...p,
      billing_cycle_id: cycleId,
      billing_cycle_name: cycle?.cycle_name || '',
    }));
  };

  const handleSubAccountChange = (subAccountId, client) => {
    const subAccount = client.sub_accounts?.find(s => s.sub_account_id === subAccountId || s.sub_account_name === subAccountId);
    setForm(p => ({
      ...p,
      sub_account_id: subAccount?.sub_account_id || subAccountId,
      sub_account_name: subAccount?.sub_account_name || subAccountId,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    const cleanedDrEntries = drEntries
      .map(e => ({
        dr_number: (e.dr_number || '').trim(),
        delivery_location: (e.delivery_location || '').trim(),
        delivery_code: (e.delivery_code || '').trim(),
      }))
      .filter(e => e.dr_number);

    if (!editData || isDuplicate) {
      const enteredDrs = cleanedDrEntries.map(e => e.dr_number);
      const existingTrips = await base44.entities.TripRecord.list();
      const duplicate = existingTrips.find(t =>
        t.plate_number?.toUpperCase() === form.plate_number?.toUpperCase() &&
        t.delivery_date === form.delivery_date &&
        (
          (enteredDrs.length === 0 && !t.dr_number) ||
          enteredDrs.includes(t.dr_number) ||
          (t.dr_entries || []).some(e => enteredDrs.includes(e.dr_number))
        )
      );
      if (duplicate) {
        alert('A trip with the same Plate Number, DR Number, and Delivery Date already exists. Please check your entry.');
        setSaving(false);
        return;
      }
    }

    // Context map to handle state asynchronous primitives
    const currentClientId = form.client_account_id || editData?.client_account_id;
    const currentPickup = form.pickup_location || editData?.pickup_location;
    const currentDelivery = form.delivery_location || editData?.delivery_location;
    const currentCode = form.delivery_code || editData?.delivery_code;
    const currentTruckType = form.truck_type || editData?.truck_type;

    const client = clients.find(c => c.id === currentClientId);
    
    // Alphanumeric deep matching validation sweep used on save
    const cleanSaveCode = currentCode?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const cleanSavePickup = currentPickup?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const cleanSaveDelivery = currentDelivery?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

    const matchedRoute = (client?.routes || []).find(r =>
      r.pickup_location?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanSavePickup &&
      r.delivery_location?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanSaveDelivery &&
      r.delivery_code?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanSaveCode
    );
    
    // Backload adds 20% on top of the configured route rate before deductions
    const baseGrossRate = getDirectRouteRate(matchedRoute, currentTruckType);
    const backloadAmount = form.is_backload ? baseGrossRate * 0.2 : 0;
    // Special trip charges the entered amount for every DR after the first
    const extraDrCount = Math.max(cleanedDrEntries.length - 1, 0);
    const specialTripTotal = form.is_special_trip
      ? (Number(form.special_trip_amount) || 0) * extraDrCount
      : 0;
    const grossRate = baseGrossRate + backloadAmount + specialTripTotal;

    // Calculate all fees using the new fee calculator
    // This will lookup the hidden fee percentage from ClientAccount.pickup_location_fees
    const feeBreakdown = calculateTripFees({
      grossRate,
      clientData: client,
      pickupLocation: currentPickup,
      truckType: currentTruckType,
      insuranceCharge: form.insurance_charge || 0,
      otherCharges: form.other_charges || 0,
      fuelSubsidy: 0,
      deliveryDate: form.delivery_date,
    });

    const calculatedFinancials = {
      gross_rate: feeBreakdown.gross_rate,
      backload_amount: backloadAmount,
      special_trip_total: specialTripTotal,
      tax_deduction: feeBreakdown.tax_deduction,
      hidden_fee: feeBreakdown.hidden_fee,
      admin_fee: feeBreakdown.admin_fee,
      net_payroll: feeBreakdown.net_payroll
    };
    const existingFinancials = {
      gross_rate: editData?.gross_rate,
      backload_amount: editData?.backload_amount,
      special_trip_total: editData?.special_trip_total,
      tax_deduction: editData?.tax_deduction,
      hidden_fee: editData?.hidden_fee,
      admin_fee: editData?.admin_fee,
      net_payroll: editData?.net_payroll
    };
    const savedDrCount = editData?.dr_entries?.length || (editData?.dr_number ? 1 : 0);
    const rateInputsChanged = editData && (
      ['client_account_id', 'pickup_location', 'delivery_location', 'delivery_code', 'truck_type', 'delivery_date']
        .some(field => form[field] !== editData[field]) ||
      Boolean(form.is_backload) !== Boolean(editData.is_backload) ||
      Boolean(form.is_special_trip) !== Boolean(editData.is_special_trip) ||
      Number(form.special_trip_amount || 0) !== Number(editData.special_trip_amount || 0) ||
      cleanedDrEntries.length !== savedDrCount
    );
    // Saved financials are kept unless a rate input changed, but a trip that was
    // saved without a rate must pick up the rate configured on its route.
    const keepSavedFinancials = Boolean(
      editData && !isDuplicate && !rateInputsChanged && Number(editData.gross_rate || 0) > 0
    );
    const data = {
      ...form,
      special_trip_amount: Number(form.special_trip_amount) || 0,
      dr_number: cleanedDrEntries[0]?.dr_number || '',
      dr_entries: cleanedDrEntries,
      ...(keepSavedFinancials ? existingFinancials : calculatedFinancials)
    };

    if (editData && !isDuplicate) {
      await base44.entities.TripRecord.update(editData.id, data);
    } else {
      await base44.entities.TripRecord.create(data);
    }
    setSaving(false);
    onSaved();
    onClose();
  };

  const filteredClients = clients.filter(c => 
    c.status === 'Active' && 
    c.client_name.toLowerCase().includes(clientSearch.toLowerCase())
  );

  const filteredPickups = pickupOptions.filter(p => 
    p.toLowerCase().includes(pickupSearch.toLowerCase())
  );

  const filteredDeliveries = deliveryLocations.filter(loc => 
    loc.toLowerCase().includes(deliverySearch.toLowerCase())
  );

  const filteredCodes = codesForDelivery.filter(obj => 
    obj.code.toLowerCase().includes(codeSearch.toLowerCase())
  );

 const activeBillingCycles = billingCycles
  .filter(bc => !bc.is_archived)
  .sort((a, b) => {
    // Extracts the last numeric part (e.g., "0053") to sort mathematically
    const getNumber = (name) => parseInt(name.split('-').pop(), 10) || 0;
    
    // Sorts from latest (highest number) to oldest (lowest number)
    return getNumber(b.cycle_name) - getNumber(a.cycle_name);
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isDuplicate ? 'Duplicate Trip (Modify Before Saving)' : editData ? 'Edit Trip Record' : 'Encode New Trip'}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 py-2">
          {/* Vehicle Info */}
          <div className="col-span-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Vehicle Information</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Plate Number *</Label>
                <Input
                  value={form.plate_number}
                  onChange={e => handlePlateChange(e.target.value)}
                  placeholder="ABC 1234"
                  list="plate-suggestions"
                />
                <datalist id="plate-suggestions">
                  {uniquePlates.map(plate => <option key={plate} value={plate} />)}
                </datalist>
              </div>
              <div className="space-y-1.5">
                <Label>Owner / Driver</Label>
                <Input value={form.owner_name} readOnly className="bg-muted" placeholder="Auto-filled" />
              </div>
              <div className="space-y-1.5">
                <Label>Truck Type *</Label>
                <Select value={form.truck_type} onValueChange={v => set('truck_type', v)} disabled={!form.plate_number || availableTruckTypes.length === 0}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {availableTruckTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Route */}
          <div className="col-span-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Route Information</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Client Account *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="w-full justify-between h-9">
                      {form.client_account_id ? clients.find(c => c.id === form.client_account_id)?.client_name : 'Select client...'}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput 
                        placeholder="Search client..." 
                        value={clientSearch}
                        onValueChange={setClientSearch}
                        className="h-9"
                      />
                      <CommandList>
                        <CommandEmpty>No client found.</CommandEmpty>
                        <CommandGroup>
                          {filteredClients.map(c => (
                            <CommandItem
                              key={c.id}
                              value={c.client_name}
                              onSelect={() => handleClientChange(c.id)}
                            >
                              {c.client_name}
                              <Check className={cn("ml-auto h-4 w-4", form.client_account_id === c.id ? "opacity-100" : "opacity-0")} />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              
              <div className="space-y-1.5">
                <Label>Pickup Location *</Label>
                <Popover open={pickupOpen} onOpenChange={setPickupOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={pickupOpen} className="w-full justify-between h-9" disabled={!form.client_account_id}>
                      {form.pickup_location || 'Select pickup...'}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search pickup..." value={pickupSearch} onValueChange={setPickupSearch} className="h-9" />
                      <CommandList>
                        <CommandEmpty>No pickup found.</CommandEmpty>
                        <CommandGroup>
                          {filteredPickups.map(p => (
                            <CommandItem
                              key={p}
                              value={p}
                              onSelect={() => {
                                handlePickupChange(p);
                                setPickupOpen(false);
                              }}
                            >
                              {p}
                              <Check className={cn("ml-auto h-4 w-4", form.pickup_location === p ? "opacity-100" : "opacity-0")} />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-1.5">
                <Label>Delivery Location *</Label>
                <Popover open={deliveryOpen} onOpenChange={setDeliveryOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={deliveryOpen}
                      className="w-full min-w-0 justify-between h-9"
                      disabled={!form.pickup_location}
                      title={form.delivery_location || 'Select delivery...'}
                    >
                      <span className="min-w-0 flex-1 truncate text-left">{form.delivery_location || 'Select delivery...'}</span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search delivery location..." value={deliverySearch} onValueChange={setDeliverySearch} className="h-9" />
                      <CommandList>
                        <CommandEmpty>No delivery location found.</CommandEmpty>
                        <CommandGroup>
                          {filteredDeliveries.map((loc) => (
                            <CommandItem
                              key={loc}
                              value={loc}
                              onSelect={() => {
                                handleDeliveryChange(loc);
                                setDeliveryOpen(false);
                              }}
                            >
                              {loc}
                              <Check className={cn("ml-auto h-4 w-4", form.delivery_location === loc ? "opacity-100" : "opacity-0")} />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              {/* FIX 1: Delivery Code Dropdown Tracking Update */}
              <div className="space-y-1.5">
                <Label>Delivery Code *</Label>
                <Popover open={codeOpen} onOpenChange={setCodeOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={codeOpen}
                      className="w-full min-w-0 justify-between h-9"
                      disabled={!form.delivery_location}
                      title={form.delivery_code || 'Select code...'}
                    >
                      <span className="min-w-0 flex-1 truncate text-left">{form.delivery_code || 'Select code...'}</span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search delivery code..." value={codeSearch} onValueChange={setCodeSearch} className="h-9" />
                      <CommandList>
                        <CommandEmpty>No code found.</CommandEmpty>
                        <CommandGroup>
                          {filteredCodes.map((obj, idx) => {
                            const searchToken = `${obj.code}-${idx}`;
                            return (
                              <CommandItem
                                key={idx}
                                value={searchToken}
                                onSelect={() => {
                                  handleCodeChange(obj);
                                  setCodeOpen(false);
                                }}
                              >
                                {obj.code}
                                <Check className={cn("ml-auto h-4 w-4", form.delivery_code === obj.code ? "opacity-100" : "opacity-0")} />
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1.5">
                <Label>Trip Route Code</Label>
                <Input value={form.trip_route_code} onChange={e => set('trip_route_code', e.target.value)} placeholder="Auto-filled or manual" />
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="col-span-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Dates</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>First Cheque Date</Label>
                <Input type="date" value={form.first_cheque_date} onChange={e => set('first_cheque_date', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Delivery Date *</Label>
                <Input type="date" value={form.delivery_date} onChange={e => set('delivery_date', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Billing Date</Label>
                <Input type="date" value={form.billing_date} onChange={e => set('billing_date', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="col-span-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Trip Details</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Particular (Drop-off name)</Label>
                <Input value={form.particular} onChange={e => set('particular', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Waybill Number</Label>
                <Input value={form.waybill_number} onChange={e => set('waybill_number', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Sub-Account (Optional)</Label>
                <Select 
                  value={form.sub_account_id} 
                  onValueChange={(val) => {
                    const client = clients.find(c => c.id === form.client_account_id);
                    handleSubAccountChange(val, client);
                  }}
                  disabled={!form.client_account_id}
                >
                  <SelectTrigger><SelectValue placeholder="Select sub-account" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>No sub-account</SelectItem>
                    {(clients.find(c => c.id === form.client_account_id)?.sub_accounts || []).map(sub => (
                      <SelectItem key={sub.sub_account_name} value={sub.sub_account_name}>
                        {sub.sub_account_name} {sub.sub_account_code && `(${sub.sub_account_code})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Billing Statement</Label>
                <Select value={form.billing_cycle_id} onValueChange={handleBillingCycleChange}>
                  <SelectTrigger><SelectValue placeholder="Select billing statement" /></SelectTrigger>
                  <SelectContent>
                    {activeBillingCycles.map(bc => (
                      <SelectItem key={bc.id} value={bc.id}>{bc.cycle_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* DR Numbers — one trip, many DRs */}
          <DrEntriesEditor
            entries={drEntries}
            onChange={handleDrEntriesChange}
            routeOptions={routesForPickup}
            disabled={!form.pickup_location}
          />

          {/* Backload */}
          <div className="col-span-2 flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2.5">
            <div>
              <Label htmlFor="backload" className="text-sm">Backload</Label>
              <p className="text-xs text-muted-foreground">Adds 20% to the gross rate, then deducts tax, hidden fee, and admin fee as usual</p>
            </div>
            <Switch
              id="backload"
              checked={Boolean(form.is_backload)}
              onCheckedChange={v => set('is_backload', v)}
            />
          </div>

          {/* Special Trip — amount charged for each DR after the first */}
          <SpecialTripEditor
            enabled={form.is_special_trip}
            amount={form.special_trip_amount}
            drCount={drEntries.filter(e => (e.dr_number || '').trim()).length}
            onChange={patch => setForm(p => ({ ...p, ...patch }))}
          />

          {/* FIX 2: Rate Preview UI Panel String-Cleaning Match Implementation */}
          {form.truck_type && form.client_account_id && form.pickup_location && form.delivery_location && form.delivery_code && (() => {
            const client = clients.find(c => c.id === form.client_account_id);
            
            const cleanFormCode = form.delivery_code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            const cleanFormPickup = form.pickup_location.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            const cleanFormDelivery = form.delivery_location.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

            const matchedRoute = (client?.routes || []).find(r =>
              r.pickup_location?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanFormPickup &&
              r.delivery_location?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanFormDelivery &&
              r.delivery_code?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanFormCode
            );
            
            const routeBase = getDirectRouteRate(matchedRoute, form.truck_type);
            const routeBackload = form.is_backload ? routeBase * 0.2 : 0;
            const formDrCount = drEntries.filter(e => (e.dr_number || '').trim()).length;
            const savedDrCount = editData?.dr_entries?.length || (editData?.dr_number ? 1 : 0);
            const routeSpecialTrip = form.is_special_trip
              ? (Number(form.special_trip_amount) || 0) * Math.max(formDrCount - 1, 0)
              : 0;
            const rateInputsChanged = editData && (
              ['client_account_id', 'pickup_location', 'delivery_location', 'delivery_code', 'truck_type', 'delivery_date']
                .some(field => form[field] !== editData[field]) ||
              Boolean(form.is_backload) !== Boolean(editData.is_backload) ||
              Boolean(form.is_special_trip) !== Boolean(editData.is_special_trip) ||
              Number(form.special_trip_amount || 0) !== Number(editData.special_trip_amount || 0) ||
              formDrCount !== savedDrCount
            );
            const savedGross = Number(editData?.gross_rate || 0);
            const keepSavedFinancials = Boolean(
              editData && !isDuplicate && !rateInputsChanged && savedGross > 0
            );
            const gross = keepSavedFinancials ? savedGross : routeBase + routeBackload + routeSpecialTrip;
            const backloadAmount = keepSavedFinancials
              ? Number(editData?.backload_amount || 0)
              : routeBackload;
            const specialTripTotal = keepSavedFinancials
              ? Number(editData?.special_trip_total || 0)
              : routeSpecialTrip;
            const extraDrCount = keepSavedFinancials ? Math.max(savedDrCount - 1, 0) : Math.max(formDrCount - 1, 0);
            if (!gross) return null;

            const breakdownFees = keepSavedFinancials
              ? {
                  tax_deduction: Number(editData.tax_deduction || 0),
                  hidden_fee: Number(editData.hidden_fee || 0),
                  admin_fee: Number(editData.admin_fee || 0),
                  net_payroll: Number(editData.net_payroll || 0),
                }
              : calculateTripFees({
                  grossRate: gross,
                  clientData: client,
                  pickupLocation: form.pickup_location,
                  truckType: form.truck_type,
                  insuranceCharge: 0,
                  otherCharges: 0,
                  fuelSubsidy: 0,
                  deliveryDate: form.delivery_date,
                });

            const taxPercent = 2;
            const afterTax = gross - breakdownFees.tax_deduction;
            const hiddenPercent = Number((afterTax ? (breakdownFees.hidden_fee / afterTax) * 100 : 0).toFixed(2));
            const netPercent = Number((100 - taxPercent - hiddenPercent - 6).toFixed(2));
            
            return (
              <div className="col-span-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs font-semibold text-blue-800 mb-2">Rate Breakdown</p>
                <div className="grid grid-cols-5 gap-2 text-xs text-blue-700">
                  <div><span className="text-blue-500">Gross Rate</span><br />₱{gross.toFixed(2)}</div>
                  <div><span className="text-blue-500">Tax ({taxPercent}%)</span><br />-₱{breakdownFees.tax_deduction.toFixed(2)}</div>
                  <div><span className="text-blue-500">Hidden Fee ({hiddenPercent}%)</span><br />-₱{breakdownFees.hidden_fee.toFixed(2)}</div>
                  <div><span className="text-blue-500">Admin Fee (6%)</span><br />-₱{breakdownFees.admin_fee.toFixed(2)}</div>
                  <div><span className="text-blue-800 font-semibold">Net Payroll ({netPercent.toFixed(0)}%)</span><br /><span className="font-bold">₱{breakdownFees.net_payroll.toFixed(2)}</span></div>
                </div>
                {backloadAmount > 0 && (
                  <p className="text-xs text-blue-600 mt-2">
                    Backloading 20%: +₱{backloadAmount.toFixed(2)} added to a base gross of ₱{(gross - backloadAmount - specialTripTotal).toFixed(2)}
                  </p>
                )}
                {specialTripTotal > 0 && (
                  <p className="text-xs text-blue-600 mt-1">
                    Special Trip: +₱{specialTripTotal.toFixed(2)} ({extraDrCount} extra DR{extraDrCount === 1 ? '' : 's'} × ₱{(Number(form.special_trip_amount) || 0).toFixed(2)})
                  </p>
                )}
              </div>
            );
          })()}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || !form.plate_number || !form.client_account_id || !form.delivery_location || !form.delivery_code || !form.delivery_date}>
            {saving ? 'Saving...' : isDuplicate ? 'Save as New Trip' : editData ? 'Update Trip' : 'Save Trip'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}