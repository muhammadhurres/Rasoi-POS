export function formatRs(amount: number, currency = 'Rs'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  const absFormatted = Math.abs(safe).toLocaleString('en-PK');
  return `${sign}${currency} ${absFormatted}`;
}
