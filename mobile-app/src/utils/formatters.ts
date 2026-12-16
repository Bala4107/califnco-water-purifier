export function formatINR(amount: number): string {
  const rounded = Math.round(amount || 0);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateOrderId(isBulk: boolean): string {
  const prefix = isBulk ? 'CF-BLK' : 'CF-ORD';
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const tail = Date.now().toString().slice(-3);
  return `${prefix}-${year}-${rand}${tail}`;
}

export function generateTicketNumber(): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CF-SRV-${rand}`;
}
