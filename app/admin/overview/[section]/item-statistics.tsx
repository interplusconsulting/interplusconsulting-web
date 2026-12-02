'use client';

import { useState } from 'react';
import { supabase } from '../../../../lib/supabase';
import { StatusPill } from '../../../_portal/admin-ui';
import PaginatedList from '../../../_portal/paginated-list';

export type StatisticsKind = 'courses' | 'exams';
const purchaseFilters = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'paid', label: 'ซื้อ' },
  { value: 'free', label: 'ฟรี' },
] as const;

type PurchaseFilter = (typeof purchaseFilters)[number]['value'];
export type ItemStatistics = {
  id: string;
  title: string;
  is_published: boolean;
  buyers: number;
  views?: number;
  free_claims?: number | null;
  started?: number;
  completed?: number;
  quiz_users?: number;
  quiz_submissions?: number;
};

const common = [
  { key: 'buyers', label: 'ผู้ซื้อ' },
  { key: 'views', label: 'ผู้เปิดดู' },
  { key: 'free_claims', label: 'ผู้รับฟรี (ประมาณ)' },
] as const;
const courseColumns = [
  ...common,
  { key: 'started', label: 'ผู้เข้าเรียน' },
  { key: 'completed', label: 'ผู้เรียนจบอย่างน้อย 1 บท' },
  { key: 'quiz_users', label: 'ผู้ส่งแบบทดสอบ' },
  { key: 'quiz_submissions', label: 'ส่งแบบทดสอบ (ครั้ง)' },
] as const;
const examColumns = [...common, { key: 'started', label: 'ผู้กดเริ่มข้อสอบ' }] as const;
type MetricKey = (typeof courseColumns)[number]['key'];
const columnsFor = (kind: StatisticsKind) => kind === 'courses' ? courseColumns : examColumns;
const format = new Intl.NumberFormat('th-TH');

type CatalogItem = Pick<ItemStatistics, 'id' | 'title' | 'is_published'> & { price: number; course_id?: string | null };

async function loadExistingPurchaseStats(kind: StatisticsKind, signal: AbortSignal): Promise<ItemStatistics[] | null> {
  const db = supabase();
  const key = kind === 'courses' ? 'course_id' : 'exam_id';
  const buyers = new Map<string, Set<string>>();
  const items: CatalogItem[] = [];
  const pageSize = 500;

  for (let offset = 0; !signal.aborted; offset += pageSize) {
    const fields = kind === 'courses' ? 'id, title, is_published, price' : 'id, title, is_published, price, course_id';
    const { data, error } = await db.from(kind).select(fields)
      .order('id').range(offset, offset + pageSize - 1).abortSignal(signal)
      .overrideTypes<CatalogItem[], { merge: false }>();
    if (error || !data) return null;
    items.push(...data);
    if (data.length < pageSize) break;
  }

  for (let offset = 0; items.length && !signal.aborted; offset += pageSize) {
    const { data, error } = await db.from('orders').select('course_id, exam_id, user_id')
      .eq('status', 'approved').not(key, 'is', null).order('id').range(offset, offset + pageSize - 1).abortSignal(signal);
    if (error || !data) return null;
    for (const order of data) {
      const id = order[key];
      if (!id) continue;
      const users = buyers.get(id) ?? new Set<string>();
      users.add(order.user_id);
      buyers.set(id, users);
    }
    if (data.length < pageSize) break;
  }

  const eligible = new Set(items.filter(item => Number(item.price) === 0 && !item.course_id).map(item => item.id));
  const freeClaims = new Map<string, number>();
  let freeClaimsAvailable = true;
  const accessTable = kind === 'courses' ? 'enrollments' : 'exam_access';
  for (let offset = 0; eligible.size && !signal.aborted; offset += pageSize) {
    const { data, error } = await db.from(accessTable).select(`user_id, ${key}`)
      .order(key).order('user_id').range(offset, offset + pageSize - 1).abortSignal(signal);
    if (error || !data) { freeClaimsAvailable = false; break; }
    for (const entry of data as unknown as { user_id: string; course_id?: string; exam_id?: string }[]) {
      const id = entry[key];
      if (!id || !eligible.has(id) || buyers.get(id)?.has(entry.user_id)) continue;
      freeClaims.set(id, (freeClaims.get(id) ?? 0) + 1);
    }
    if (data.length < pageSize) break;
  }

  return items.map(({ id, title, is_published }) => ({
    id, title, is_published, buyers: buyers.get(id)?.size ?? 0,
    free_claims: eligible.has(id) && freeClaimsAvailable ? freeClaims.get(id) ?? 0 : null,
  }));
}

export async function loadItemStatistics(kind: StatisticsKind, signal: AbortSignal) {
  try {
    const { data, error } = await supabase().rpc('dashboard_item_statistics', { p_kind: kind }).abortSignal(signal);
    if (error) {
      const needsMigration = error.code === 'PGRST202' || error.code === '42883';
      return { rows: needsMigration ? await loadExistingPurchaseStats(kind, signal) : null, needsMigration };
    }
    return { rows: (data as ItemStatistics[] | null) ?? [], needsMigration: false };
  } catch {
    return { rows: null, needsMigration: false };
  }
}

export function itemStatisticsSheet(kind: StatisticsKind, rows: ItemStatistics[]) {
  const columns = columnsFor(kind);
  return {
    name: kind === 'courses' ? 'สถิติรายคอร์ส' : 'สถิติรายข้อสอบ',
    headers: ['ชื่อรายการ', 'สถานะ', ...columns.map(column => column.label)],
    rows: rows.map(row => [row.title, row.is_published ? 'เผยแพร่' : 'ฉบับร่าง', ...columns.map(column => row[column.key])]),
  };
}

export default function ItemStatisticsTable({ kind, data }: { kind: StatisticsKind; data?: Awaited<ReturnType<typeof loadItemStatistics>> }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: MetricKey; direction: 'ascending' | 'descending' }>({ key: 'buyers', direction: 'descending' });
  const [purchaseFilter, setPurchaseFilter] = useState<PurchaseFilter>('all');
  const columns = columnsFor(kind);
  const needle = query.trim().toLocaleLowerCase('th');
  const rows = (data?.rows ?? []).filter(row => row.title.toLocaleLowerCase('th').includes(needle)
    && (purchaseFilter === 'all' || (purchaseFilter === 'paid' ? row.buyers > 0 : (row.free_claims ?? 0) > 0)))
    .sort((a, b) => {
      const nameOrder = a.title.localeCompare(b.title, 'th');
      const first = a[sort.key];
      const second = b[sort.key];
      if (first == null || second == null) return Number(first == null) - Number(second == null) || nameOrder;
      const difference = sort.direction === 'ascending' ? first - second : second - first;
      return difference || nameOrder;
    });

  return <section className="ip-card ip-recent-payments admin-item-statistics">
    <header className="ip-recent-payments-head"><h2>สถิติ{kind === 'courses' ? 'รายคอร์ส' : 'รายข้อสอบ'}</h2></header>
    <p className="ip-muted ip-small">ผู้ซื้อใช้รายการที่อนุมัติแล้ว ยอดเปิดดูและเริ่มเก็บเฉพาะสมาชิกที่เข้าสู่ระบบและนับคนละหนึ่งครั้งต่อรายการ</p>
    <p className="ip-muted ip-small">ยอดผู้รับฟรีประมาณจากสิทธิ์ตรงของรายการฟรีที่ไม่มีคำสั่งซื้ออนุมัติ และอาจรวมสิทธิ์ที่แอดมินให้เอง</p>
    {kind === 'exams' && <p className="ip-muted ip-small">ยอดเริ่มข้อสอบนับจากการกดเปิดลิงก์ ระบบยังไม่มีผลส่งคำตอบจากเว็บภายนอก</p>}
    {data?.rows && <div className="ip-tabs" role="group" aria-label="กรองตามประเภทการรับสิทธิ์">
      {purchaseFilters.map(({ value, label }) => <button key={value} type="button"
        aria-pressed={purchaseFilter === value} onClick={() => setPurchaseFilter(value)}>{label}</button>)}
    </div>}
    {data?.rows && <div className="admin-list-toolbar">
      <input type="search" className="ip-search" aria-label="ค้นหาจากชื่อรายการ" placeholder="ค้นหาจากชื่อรายการ"
        value={query} onChange={event => setQuery(event.target.value)} />
    </div>}
    {!data && <p role="status">กำลังโหลดสถิติ…</p>}
    {data?.rows === null && <p role="status">โหลดสถิติไม่สำเร็จ กรุณาลองใหม่</p>}
    {data?.needsMigration && data.rows && <p className="ip-muted ip-small" role="status">
      แสดงยอดผู้ซื้อและผู้รับฟรีจากข้อมูลเดิม สถิติการเปิดดูและการเรียนจะพร้อมหลังเปิดใช้การเก็บสถิติ
    </p>}
    {data?.rows && !rows.length && <p role="status">{needle || purchaseFilter !== 'all' ? 'ไม่พบรายการที่ตรงกับตัวกรอง' : 'ยังไม่มีรายการในหมวดนี้'}</p>}
    <PaginatedList items={rows} resetKey={`${sort.key}|${sort.direction}|${needle}|${purchaseFilter}`}>{pageItems => <div className="ip-table-wrap" tabIndex={0} role="region" aria-label="ตารางสถิติรายรายการ">
      <table className="ip-table">
        <thead><tr><th scope="col">ชื่อรายการ</th><th scope="col">สถานะ</th>{columns.map(({ key, label }) => {
          const active = sort.key === key;
          const canSort = !data?.needsMigration || key === 'buyers' || key === 'free_claims';
          return <th scope="col" key={key} aria-sort={active ? sort.direction : undefined}>
            {canSort ? <button type="button" className="admin-item-sort" onClick={() => setSort(current => ({
              key, direction: current.key === key && current.direction === 'descending' ? 'ascending' : 'descending',
            }))}>
              {label}<span aria-hidden="true">{active ? sort.direction === 'ascending' ? '↑' : '↓' : '↕'}</span>
            </button> : label}
          </th>;
        })}</tr></thead>
        <tbody>{pageItems.map(row => <tr key={row.id}>
          <td data-label="ชื่อรายการ"><strong>{row.title}</strong></td>
          <td data-label="สถานะ"><StatusPill on={row.is_published} /></td>
          {columns.map(({ key, label }) => <td data-label={label} key={key}>{row[key] == null ? '—' : format.format(row[key])}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}</PaginatedList>
  </section>;
}
