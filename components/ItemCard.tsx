import Link from 'next/link';
import type { Item } from '@/lib/items/types';
import { SOURCE_LABEL } from '@/lib/embed';
import { formatSaved } from '@/lib/format';

const TINTS = ['var(--accent-tint)', 'var(--accent-soft)', 'var(--surface-muted)'];

export function Thumb({ item, ratio = '16 / 10', radius = 'var(--radius-lg)', badge = false }: { item: Item; ratio?: string; radius?: string; badge?: boolean }) {
  const tint = TINTS[item.id.charCodeAt(0) % TINTS.length];
  return (
    <div style={{ aspectRatio: ratio, borderRadius: radius, background: tint, position: 'relative', overflow: 'hidden' }}>
      {item.thumbnail && (
        // miniatures de domaines tiers variés : <img> simple plutôt que next/image
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      )}
      {badge && (
        <span style={{ position: 'absolute', left: 10, bottom: 10, background: '#FFFFFF', color: 'var(--ink)', fontSize: 11, fontWeight: 600, borderRadius: 5, padding: '3px 7px' }}>
          {SOURCE_LABEL[item.source]}
        </span>
      )}
    </div>
  );
}

export function categoryLabel(item: Item) {
  return item.categoryPath ? item.categoryPath.join(' › ') : item.classificationStatus === 'pending' ? 'À classer' : 'Sans catégorie';
}

export function ItemCard({ item }: { item: Item }) {
  return (
    <Link href={`/i/${item.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Thumb item={item} badge />
      <div className="item-title">{item.title ?? item.url}</div>
      <div className="meta">{categoryLabel(item)} · {formatSaved(item.capturedAt)}</div>
    </Link>
  );
}

export function ItemRow({ item }: { item: Item }) {
  return (
    <Link href={`/i/${item.id}`} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0', borderTop: '1px solid var(--line)' }}>
      <div style={{ width: 64, flex: 'none' }}><Thumb item={item} ratio="64 / 44" radius="var(--radius-sm)" /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="item-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.title ?? item.url}</div>
        <div className="meta">{SOURCE_LABEL[item.source]} · {categoryLabel(item)}</div>
      </div>
      <span className="meta" style={{ fontSize: 12 }}>{formatSaved(item.capturedAt, true)}</span>
    </Link>
  );
}

export function CategoryPill({ name, count, href }: { name: string; count: number; href: string }) {
  return (
    <Link href={href} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 14px', borderRadius: 'var(--radius-md)', background: 'var(--surface-muted)', fontWeight: 500 }}>
      <span>{name}</span>
      <span className="meta">{count}</span>
    </Link>
  );
}
