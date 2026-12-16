const fields = ['make', 'model', 'modification', 'dates', 'engineCode', 'displacement', 'powerHp', 'fuel'];

/** Preserve every source string and row order while naming the eight columns. */
export function mapApplicabilityIndex(index) {
  return Object.fromEntries(Object.entries(index).map(([sku, rows]) => [sku,
    rows.map(row => Object.fromEntries(fields.map((field, position) => [field, row[position]]))),
  ]));
}
