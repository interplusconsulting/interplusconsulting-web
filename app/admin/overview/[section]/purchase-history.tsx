'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatBaht, supabase } from '../../../../lib/supabase';
import { latestPurchases, summarizeAcquisitions, type Acquisition, type AcquisitionType, type HistoryPeriod } from '../../../../lib/purchase-history';
import { AdminSelect } from '../../../_portal/admin-ui';
import PaginatedList from '../../../_portal/paginated-list';
import type { StatisticsKind } from './item-statistics';

type Product = { id: string; title: string; price: number; course_id?: string | null };
type Access = { user_id: string; created_at: string; course_id?: string | null; exam_id?: string | null };
type Payment = Access & { amount: number; reviewed_at: string | null };
type History = { products: Product[]; events: Acquisition[]; hasFreeData: boolean };
const pageSize = 500;
const periods = [{ value: 'day', label: 'รายวัน' }, { value: 'month', label: 'รายเดือน' }, { value: 'year', label: 'รายปี' }] as const;
const filters = [{ value: 'all', label: 'ทั้งหมด' }, { value: 'paid', label: 'ซื้อ' }, { value: 'free', label: 'ฟรี' }] as const;
const fullDate = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' });
const count = new Intl.NumberFormat('th-TH');

async function collect<T>(readPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, signal: AbortSignal): Promise<T[] | null> {
  const records: T[] = [];
  for (let offset = 0; !signal.aborted; offset += pageSize) {
    const { data, error } = await readPage(offset, offset + pageSize - 1);
    if (error || !data) return null;
    records.push(...data);
    if (data.length < pageSize) return records;
  }
  return null;
}

async function loadHistory(kind: StatisticsKind, signal: AbortSignal): Promise<History | null> {
  const db = supabase();
  const key = kind === 'courses' ? 'course_id' : 'exam_id';
  const productFields = kind === 'courses' ? 'id, title, price' : 'id, title, price, course_id';
  const [products, payments] = await Promise.all([
    collect((from, to) => db.from(kind).select(productFields).order('id').range(from, to).abortSignal(signal)
      .overrideTypes<Product[], { merge: false }>(), signal),
    collect((from, to) => db.from('orders').select(`user_id, ${key}, amount, reviewed_at, created_at`)
      .eq('status', 'approved').not(key, 'is', null).order('id').range(from, to).abortSignal(signal)
      .overrideTypes<Payment[], { merge: false }>(), signal),
  ]);
  if (!products || !payments) return null;

  const eligible = new Set(products.filter(item => Number(item.price) === 0 && !item.course_id).map(item => item.id));
  const accessTable = kind === 'courses' ? 'enrollments' : 'exam_access';
  const accesses = eligible.size ? await collect((from, to) => db.from(accessTable).select(`user_id, ${key}, created_at`)
    .order(key).order('user_id').range(from, to).abortSignal(signal).overrideTypes<Access[], { merge: false }>(), signal) : [];
  const paidUsers = new Set(payments.map(row => `${row[key]}|${row.user_id}`));
  const events = payments.flatMap(row => {
    const itemId = row[key];
    return itemId ? [{ itemId, kind: 'paid' as const, at: row.reviewed_at ?? row.created_at, amount: Number(row.amount) }] : [];
  }) as Acquisition[];
  for (const row of accesses ?? []) {
    const itemId = row[key];
    if (itemId && eligible.has(itemId) && !paidUsers.has(`${itemId}|${row.user_id}`)) {
      events.push({ itemId, kind: 'free', at: row.created_at, amount: 0 });
    }
  }
  return { products, events, hasFreeData: accesses !== null };
}

function bucketLabel(key: string, period: HistoryPeriod) {
  const formats: Record<HistoryPeriod, Intl.DateTimeFormatOptions> = {
    day: { day: 'numeric', month: 'short', year: 'numeric' },
    month: { month: 'short', year: 'numeric' },
    year: { year: 'numeric' },
  };
  return new Intl.DateTimeFormat('th-TH', { ...formats[period], timeZone: 'UTC' }).format(new Date(`${key.padEnd(4, '0')}${period === 'year' ? '-01-01' : period === 'month' ? '-01' : ''}T00:00:00Z`));
}

export default function PurchaseHistory({ kind }: { kind: StatisticsKind }) {
  const [data, setData] = useState<History | null>();
  const [item, setItem] = useState('');
  const [period, setPeriod] = useState<HistoryPeriod>('day');
  const [filter, setFilter] = useState<AcquisitionType>('all');
  useEffect(() => {
    const controller = new AbortController();
    void loadHistory(kind, controller.signal).catch(() => null).then(result => {
      if (!controller.signal.aborted) setData(result);
    });
    return () => controller.abort();
  }, [kind]);

  const names = useMemo(() => new Map(data?.products.map(product => [product.id, product.title])), [data]);
  const recent = useMemo(() => latestPurchases(data?.events ?? []), [data]);
  const rows = useMemo(() => summarizeAcquisitions((data?.events ?? []).filter(event =>
    (!item || event.itemId === item) && (filter === 'all' || filter === event.kind)), period)
    .map(row => ({ ...row, label: bucketLabel(row.key, period) })), [data, item, filter, period]);
  const graph = rows.slice(0, 8).reverse();
  const max = Math.max(1, ...graph.flatMap(row => [row.purchases, row.freeClaims]));
  const showPaid = filter !== 'free';
  const showFree = filter !== 'paid' && data?.hasFreeData;

  if (!data) return <section className="ip-card ip-recent-payments">
    <h2>ประวัติซื้อและรับฟรี</h2>
    <p role="status">{data === null ? 'โหลดประวัติไม่สำเร็จ กรุณาลองใหม่' : 'กำลังโหลดประวัติ…'}</p>
  </section>;

  return <>
    <section className="ip-card ip-recent-payments">
      <h2>ซื้อล่าสุดแยกตาม{kind === 'courses' ? 'คอร์ส' : 'ข้อสอบ'}</h2>
      <p className="ip-muted ip-small">ใช้วันที่อนุมัติคำสั่งซื้อ หรือวันที่ส่งสลิปเมื่อไม่มีวันที่อนุมัติ</p>
      {!recent.length && <p role="status">ยังไม่มีคำสั่งซื้อที่อนุมัติ</p>}
      <PaginatedList items={recent}>{pageItems => <div className="ip-table-wrap">
        <table className="ip-table">
          <thead><tr><th scope="col">รายการ</th><th scope="col">ซื้อล่าสุด (เวลาไทย)</th><th scope="col">ยอดคำสั่งซื้อล่าสุด</th></tr></thead>
          <tbody>{pageItems.map(row => <tr key={row.itemId}>
            <td data-label="รายการ">{names.get(row.itemId) ?? '—'}</td>
            <td data-label="ซื้อล่าสุด (เวลาไทย)">{fullDate.format(new Date(row.at))}</td>
            <td data-label="ยอดคำสั่งซื้อล่าสุด">{formatBaht(row.amount)}</td>
          </tr>)}</tbody>
        </table>
      </div>}</PaginatedList>
    </section>
    <section className="ip-card ip-recent-payments admin-acquisition-report">
      <h2>ยอดซื้อและรับฟรีตามช่วงเวลา</h2>
      <p className="ip-muted ip-small">ยอดซื้อนับคำสั่งซื้อที่อนุมัติ ยอดฟรีประมาณจากวันที่ได้รับสิทธิ์ตรงในรายการฟรีและไม่มีคำสั่งซื้อ โดยอาจรวมสิทธิ์ที่แอดมินให้เอง</p>
      <div className="admin-acquisition-filters">
        <AdminSelect label="รายการ" value={item} options={[{ value: '', label: 'ทุกรายการ' }, ...data.products.map(product => ({ value: product.id, label: product.title }))]} onChange={setItem} />
        <AdminSelect label="แบ่งตามช่วงเวลา" value={period} options={periods} onChange={value => setPeriod(value as HistoryPeriod)} />
      </div>
      <div className="ip-tabs" role="group" aria-label="กรองยอดซื้อและรับฟรี">
        {filters.map(option => <button key={option.value} type="button" aria-pressed={filter === option.value} onClick={() => setFilter(option.value)}>{option.label}</button>)}
      </div>
      {!data.hasFreeData && filter !== 'paid' && <p role="status">โหลดประวัติรับฟรีไม่สำเร็จ</p>}
      {!rows.length && <p role="status">ไม่พบข้อมูลที่ตรงกับตัวกรอง</p>}
      {graph.length > 0 && <div className="admin-acquisition-chart">
        <h3>แนวโน้มย้อนหลัง {graph.length} ช่วงที่มีรายการ</h3>
        <ul>{graph.map(row => <li key={row.key}>
          <span>{row.label}</span>
          <div>
            {showPaid && <div className="admin-acquisition-bar paid"><span aria-hidden="true" style={{ width: `${row.purchases / max * 100}%` }} /><small>ซื้อ {count.format(row.purchases)}</small></div>}
            {showFree && <div className="admin-acquisition-bar free"><span aria-hidden="true" style={{ width: `${row.freeClaims / max * 100}%` }} /><small>ฟรี {count.format(row.freeClaims)}</small></div>}
          </div>
        </li>)}</ul>
      </div>}
      <PaginatedList items={rows} resetKey={`${item}|${period}|${filter}`}>{pageItems => <div className="ip-table-wrap">
        <table className="ip-table">
          <thead><tr><th scope="col">ช่วงเวลา (เวลาไทย)</th>{showPaid && <th scope="col">ซื้อ (รายการ)</th>}{showFree && <th scope="col">รับฟรี (ประมาณ)</th>}</tr></thead>
          <tbody>{pageItems.map(row => <tr key={row.key}>
            <td data-label="ช่วงเวลา (เวลาไทย)">{row.label}</td>
            {showPaid && <td data-label="ซื้อ (รายการ)">{count.format(row.purchases)}</td>}
            {showFree && <td data-label="รับฟรี (ประมาณ)">{count.format(row.freeClaims)}</td>}
          </tr>)}</tbody>
        </table>
      </div>}</PaginatedList>
    </section>
  </>;
}
