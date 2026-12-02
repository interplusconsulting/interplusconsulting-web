export type HistoryPeriod = 'day' | 'month' | 'year';
export type AcquisitionType = 'all' | 'paid' | 'free';
export type Acquisition = { itemId: string; at: string; kind: Exclude<AcquisitionType, 'all'>; amount: number };

const bangkokKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' });

export function summarizeAcquisitions(events: readonly Acquisition[], period: HistoryPeriod) {
  const lengths = { day: 10, month: 7, year: 4 };
  const periods = new Map<string, { key: string; purchases: number; freeClaims: number }>();
  for (const event of events) {
    const date = new Date(event.at);
    if (!Number.isFinite(date.getTime())) continue;
    const key = bangkokKey.format(date).slice(0, lengths[period]);
    const row = periods.get(key) ?? { key, purchases: 0, freeClaims: 0 };
    if (event.kind === 'paid') row.purchases += 1;
    else row.freeClaims += 1;
    periods.set(key, row);
  }
  return [...periods.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export function latestPurchases(events: readonly Acquisition[]) {
  const latest = new Map<string, Acquisition>();
  for (const event of events) {
    if (event.kind !== 'paid' || !Number.isFinite(Date.parse(event.at))) continue;
    const previous = latest.get(event.itemId);
    if (!previous || Date.parse(event.at) > Date.parse(previous.at)) {
      latest.set(event.itemId, event);
    }
  }
  return [...latest.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
