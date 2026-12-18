import * as XLSX from 'xlsx';
import { formatDateDisplay } from '@/lib/dateUtils';
import { getDrRows, drRouteLabel } from '@/lib/drEntries';

const COMPANY = [
  'PHAETON TRUCKING SERVICES',
  'Block 3 Lot 1, Pacita 2-B, Cyan St., Brgy. San Lazaro, City of San Pedro, Laguna, Philippines',
  '0931-974-6058 | operations@phaetontrucking.com',
  'BIR Registration: NON-VAT',
  'TIN: 274-546-612-00000',
];

const safeName = (value) => String(value || 'Export').replace(/[\\/:*?"<>|]/g, '-');
const money = (value) => Number(value || 0);

function makeSheet(rows, columns, widths, merges, filename) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = widths.map(wch => ({ wch }));
  sheet['!merges'] = merges;
  sheet['!rows'] = rows.map((_, index) => ({ hpt: [18, 16, 16, 16, 10].includes(index) ? 21 : 16 }));
  Object.keys(sheet).forEach(address => {
    if (address[0] !== '!' && sheet[address].t === 'n') sheet[address].z = '#,##0.00';
  });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Statement');
  XLSX.writeFile(workbook, filename);
}

function companyHeader(columns, documentTitle) {
  return [
    [COMPANY[0]], [COMPANY[1]], [COMPANY[2]], [COMPANY[3], ...Array(columns - 2), COMPANY[4]], [],
    [documentTitle], [],
  ];
}

function headerMerges(columns) {
  const end = columns - 1;
  return [
    { s: { r: 0, c: 0 }, e: { r: 0, c: end } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: end } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: end } },
    { s: { r: 5, c: 0 }, e: { r: 5, c: end } },
  ];
}

function statementRows({ cycle, client, trips, lineItems = [], soaDate, periodCovered, serviceLabel, includeDr, applyTax = true }) {
  const columns = includeDr ? 7 : 6;
  const rows = companyHeader(columns, 'BILLING STATEMENT / STATEMENT OF ACCOUNT');
  const infoRows = includeDr
    ? [
      ['Statement No.', cycle?.cycle_name || '—', '', 'SOA / Billing Date', soaDate ? formatDateDisplay(soaDate) : '—'],
      ['Period Covered', periodCovered || '—', '', 'Credit Terms', client?.credit_terms ? `${client.credit_terms} Days` : '—'],
    ]
    : [
      ['Statement No.', cycle?.cycle_name || '—', 'SOA / Billing Date', soaDate ? formatDateDisplay(soaDate) : '—'],
      ['Period Covered', periodCovered || '—', 'Credit Terms', client?.credit_terms ? `${client.credit_terms} Days` : '—'],
    ];
  rows.push(
    ...infoRows,
    [], ['BILL TO'], [client?.client_name || '—'], [client?.address || '—'], [`TIN: ${client?.tin || '—'}`],
    [`${serviceLabel}: ${[...new Set(trips.map(t => t.pickup_location).filter(Boolean))].join(', ') || '—'}`], [],
    ['DESCRIPTION OF SERVICES RENDERED'],
    includeDr
      ? ['Date', 'DR No.', 'Route', 'Truck Type', 'Amount', 'Backload', 'Special Trip']
      : ['Date', 'Route', 'Truck Type', 'Amount', 'Backload', 'Special Trip'],
  );
  lineItems.forEach(({ trip, dr, first }) => {
    if (!includeDr) {
      const route = `${trip.pickup_location || '—'} → ${trip.delivery_location || '—'}${trip.delivery_code ? ` (${trip.delivery_code})` : ''}${trip.trip_route_code ? ` (${trip.trip_route_code})` : ''}`;
      rows.push([
        formatDateDisplay(trip.delivery_date),
        route,
        trip.truck_type || '—',
        money(trip.gross_rate),
        money(trip.backload_amount),
        money(trip.special_trip_total),
      ]);
      return;
    }
    const route = `${drRouteLabel(dr, trip.pickup_location)}${first && trip.trip_route_code ? ` (${trip.trip_route_code})` : ''}`;
    rows.push([
      first ? formatDateDisplay(trip.delivery_date) : '',
      dr.dr_number || '—',
      route,
      trip.truck_type || '—',
      first ? money(trip.gross_rate) : '',
      first ? money(trip.backload_amount) : '',
      first ? money(trip.special_trip_total) : '',
    ]);
  });
  const gross = trips.reduce((sum, trip) => sum + money(trip.gross_rate), 0);
  const tax = gross * 0.02;
  rows.push(
    ['NOTHING FOLLOWS'], [], [],
    ['TOTAL GROSS EX VAT', gross],
    ['TOTAL DUE', gross],
    applyTax ? ['2% WITHHOLDING TAX', tax] : ['', ''],
    ['AMOUNT DUE', applyTax ? gross - tax : gross],
    [], ['Prepared By:', '', '', 'Received By:'], ['____________________________', '', '', '____________________________'], ['Date Prepared:', formatDateDisplay(new Date().toISOString().slice(0, 10)), '', 'Date Received: ______________']);
  return rows;
}

export function exportStatementExcel({ title, cycle, client, trips, soaDate, periodCovered, serviceLabel, includeDr, applyTax = true }) {
  const columns = includeDr ? 7 : 6;
  const lineItems = includeDr
    ? trips.flatMap(trip => getDrRows(trip, client?.routes).map((dr, index) => ({ trip, dr, first: index === 0 })))
    : trips.map(trip => ({ trip, dr: null, first: true }));
  const rows = statementRows({ cycle, client, trips, lineItems, soaDate, periodCovered, serviceLabel, includeDr, applyTax });
  const infoStart = 7;
  const billToStart = 10;
  const tableTitle = 16;
  const totalsStart = tableTitle + 3 + lineItems.length;
  const infoMerges = includeDr
    ? [{ s: { r: infoStart, c: 1 }, e: { r: infoStart, c: 2 } }, { s: { r: infoStart + 1, c: 1 }, e: { r: infoStart + 1, c: 2 } }]
    : [];
  const merges = [
    ...headerMerges(columns),
    ...infoMerges,
    { s: { r: billToStart, c: 0 }, e: { r: billToStart, c: columns - 1 } },
    { s: { r: billToStart + 1, c: 0 }, e: { r: billToStart + 1, c: columns - 1 } },
    { s: { r: billToStart + 2, c: 0 }, e: { r: billToStart + 2, c: columns - 1 } },
    { s: { r: billToStart + 3, c: 0 }, e: { r: billToStart + 3, c: columns - 1 } },
    { s: { r: billToStart + 4, c: 0 }, e: { r: billToStart + 4, c: columns - 1 } },
    { s: { r: tableTitle, c: 0 }, e: { r: tableTitle, c: columns - 1 } },
    { s: { r: totalsStart, c: 0 }, e: { r: totalsStart, c: columns - 2 } },
    { s: { r: totalsStart + 1, c: 0 }, e: { r: totalsStart + 1, c: columns - 2 } },
    { s: { r: totalsStart + 2, c: 0 }, e: { r: totalsStart + 2, c: columns - 2 } },
    { s: { r: totalsStart + 3, c: 0 }, e: { r: totalsStart + 3, c: columns - 2 } },
  ];
  makeSheet(rows, columns, includeDr ? [22, 18, 48, 18, 18, 16, 16] : [22, 52, 18, 18, 16, 16], merges, `${title.includes('Delivery') ? 'TopSheet_Delivery' : 'TopSheet_Shuttle'}_${safeName(cycle?.cycle_name)}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportSummaryExcel({ cycles, trips, client, soaDate, periodCovered, applyTax = true }) {
  const columns = 7;
  const rows = companyHeader(columns, 'BILLING STATEMENT / STATEMENT OF ACCOUNT');
  rows.push(['Statements', cycles.map(c => c.cycle_name).join(', '), '', 'SOA / Billing Date', soaDate || '—'], ['Period Covered', periodCovered || '—'], [], ['BILL TO'], [client?.client_name || '—'], [client?.address || '—'], [`TIN: ${client?.tin || '—'}`], [], ['DESCRIPTION OF SERVICES RENDERED'], ['Date', 'Billing Statement', 'DR No.', 'Route', 'Amount', 'Backload', 'Special Trip']);
  const lineItems = trips.flatMap(trip =>
    getDrRows(trip, client?.routes).map((dr, index) => ({ trip, dr, first: index === 0 }))
  );
  lineItems.forEach(({ trip, dr, first }) => rows.push([
    first ? formatDateDisplay(trip.delivery_date) : '',
    first ? trip._cycle_name || '—' : '',
    dr.dr_number || '—',
    drRouteLabel(dr, trip.pickup_location),
    first ? money(trip.gross_rate) : '',
    first ? money(trip.backload_amount) : '',
    first ? money(trip.special_trip_total) : '',
  ]));
  rows.push(['NOTHING FOLLOWS'], []);
  cycles.forEach(cycle => {
    const gross = trips.filter(trip => trip.billing_cycle_id === cycle.id).reduce((sum, trip) => sum + money(trip.gross_rate), 0);
    rows.push(
      [cycle.cycle_name, gross],
      applyTax ? ['2% WITHHOLDING TAX', gross * 0.02] : ['', ''],
      ['TOTAL', applyTax ? gross - gross * 0.02 : gross],
      []
    );
  });
  const grandTotal = trips.reduce((sum, trip) => sum + money(trip.gross_rate) * (applyTax ? 0.98 : 1), 0);
  rows.push(['GRAND TOTAL', grandTotal], [], ['Prepared By:', '', '', 'Received By:'], ['____________________________', '', '', '____________________________'], ['Date Prepared:', formatDateDisplay(new Date().toISOString().slice(0, 10)), '', 'Date Received: ______________']);
  const tableTitle = 15;
  const totalStart = tableTitle + 3 + lineItems.length;
  const merges = [...headerMerges(columns), { s: { r: 7, c: 1 }, e: { r: 7, c: 2 } }, { s: { r: 8, c: 1 }, e: { r: 8, c: 6 } }, ...[10, 11, 12, 13].map(r => ({ s: { r, c: 0 }, e: { r, c: 6 } })), { s: { r: tableTitle, c: 0 }, e: { r: tableTitle, c: 6 } }, { s: { r: totalStart, c: 0 }, e: { r: totalStart, c: 5 } }];
  for (let row = totalStart + 1; row < totalStart + cycles.length * 4; row += 4) merges.push({ s: { r: row, c: 0 }, e: { r: row, c: 5 } }, { s: { r: row + 1, c: 0 }, e: { r: row + 1, c: 5 } }, { s: { r: row + 2, c: 0 }, e: { r: row + 2, c: 5 } });
  makeSheet(rows, columns, [22, 30, 18, 48, 18, 16, 16], merges, `TopSheet_Summary_${safeName(client?.client_name || 'Statements')}.xlsx`);
}

export function exportQuotationExcel(quote) {
  const columns = 6;
  const items = quote.line_items || [];
  const rows = companyHeader(columns, 'QUOTATION');
  rows.push(['Quote No.', quote.quote_number || '—', '', 'Quote Date', formatDateDisplay(quote.quote_date)], ['Validity', quote.validity || '—'], [], ['QUOTED FOR'], [quote.quoted_for_name || '—'], [quote.quoted_for_address || '—'], [], ['SERVICE ITEMS'], ['Service / Route', 'Truck Type', 'Trip Type', 'Trips', 'Rate', 'Total']);
  items.forEach(item => rows.push([item.description || '—', item.truck_type || '—', item.trip_type || '—', money(item.num_trips), money(item.rate), money(item.row_total)]));
  const showGrandTotal = quote.show_grand_total !== false;
  const afterItemsRow = 16 + items.length;
  rows.push([]);
  if (showGrandTotal) rows.push(['GRAND TOTAL', '', '', '', '', items.reduce((sum, item) => sum + money(item.row_total), 0)]);
  rows.push([], ['TERMS & CONDITIONS'], [quote.terms_and_conditions || '—'], [], ['Prepared & Certified By:', quote.prepared_by || '—', '', 'Confirmed By:'], ['____________________________', '', '', '____________________________'], ['Date:', '', '', 'Date: ______________']);
  const termsTitleRow = afterItemsRow + (showGrandTotal ? 3 : 2);
  const merges = [...headerMerges(columns), { s: { r: 7, c: 1 }, e: { r: 7, c: 2 } }, { s: { r: 8, c: 1 }, e: { r: 8, c: 5 } }, ...[10, 11, 12].map(r => ({ s: { r, c: 0 }, e: { r, c: 5 } })), { s: { r: 14, c: 0 }, e: { r: 14, c: 5 } }, ...(showGrandTotal ? [{ s: { r: afterItemsRow + 1, c: 0 }, e: { r: afterItemsRow + 1, c: 4 } }] : []), { s: { r: termsTitleRow, c: 0 }, e: { r: termsTitleRow, c: 5 } }, { s: { r: termsTitleRow + 1, c: 0 }, e: { r: termsTitleRow + 1, c: 5 } }];
  makeSheet(rows, columns, [48, 18, 18, 12, 18, 18], merges, `Quotation_${safeName(quote.quote_number)}.xlsx`);
}