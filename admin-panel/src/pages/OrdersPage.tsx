import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, Radio } from 'lucide-react';
import { useAdminData } from '../context/DataContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateTime, formatINR } from '../utils/formatters';
import type { OrderStatus } from '../types/models';

const ORDER_STATUSES: Array<'all' | OrderStatus> = [
  'all',
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function OrdersPage() {
  const { orders, updateOrderStatus } = useAdminData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'customer' | 'dealer'>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.orderStatus !== statusFilter) return false;
      if (typeFilter !== 'all' && order.customerType !== typeFilter) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.orderNumber.toLowerCase().includes(q) ||
        order.userName.toLowerCase().includes(q) ||
        order.userEmail.toLowerCase().includes(q) ||
        order.userPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter, typeFilter]);

  async function handleQuickStatus(orderId: string, newStatus: OrderStatus) {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    setUpdatingId(orderId);
    try {
      await updateOrderStatus(order, newStatus, `Quick status update to ${newStatus}`);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-900">Orders Management</h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Radio className="w-3 h-3" /> Real-time
            </span>
          </div>
          <p className="text-sm text-slate-500">
            View retail customer orders and dealer bulk orders synced immediately with mobile checkout.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, email, or phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'customer' | 'dealer')}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="all">All Order Types</option>
          <option value="customer">Customer Retail</option>
          <option value="dealer">Dealer Bulk</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st === 'all' ? 'All Statuses' : st.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Order ID</th>
                <th className="px-5 py-3.5">Buyer</th>
                <th className="px-5 py-3.5">Channel</th>
                <th className="px-5 py-3.5">Items</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Order Status</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4 font-mono text-xs font-bold text-brand-700">
                    {order.orderNumber || order.id}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">{order.userName}</div>
                    <div className="text-xs text-slate-500">{order.userEmail}</div>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={order.customerType} />
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600">
                    {order.items.reduce((s, i) => s + i.quantity, 0)} units ({order.items.length} SKUs)
                  </td>
                  <td className="px-5 py-4 font-bold text-slate-900">{formatINR(order.totalAmount)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="px-5 py-4">
                    <select
                      disabled={updatingId === order.id}
                      value={order.orderStatus}
                      onChange={(e) => handleQuickStatus(order.id, e.target.value as OrderStatus)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                    >
                      {ORDER_STATUSES.filter((s): s is OrderStatus => s !== 'all').map((st) => (
                        <option key={st} value={st}>
                          {st.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">{formatDateTime(order.createdAt)}</td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    No matching orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
