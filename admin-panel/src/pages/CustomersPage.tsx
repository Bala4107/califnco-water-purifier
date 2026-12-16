import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useAdminData } from '../context/DataContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatINR, formatShortDate } from '../utils/formatters';

export function CustomersPage() {
  const { users, orders } = useAdminData();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [users, search]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Customer &amp; Account Directory ({users.length})</h2>
        <p className="text-sm text-slate-500">
          Inspect registered retail customers, approved B2B dealers, order counts, and lifetime spend.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Account</th>
                <th className="px-6 py-3.5">Phone</th>
                <th className="px-6 py-3.5">Role</th>
                <th className="px-6 py-3.5">Orders</th>
                <th className="px-6 py-3.5">Lifetime Spend</th>
                <th className="px-6 py-3.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((user) => {
                const userOrders = orders.filter((o) => o.userId === user.uid && o.orderStatus !== 'cancelled');
                const spend = userOrders.reduce((s, o) => s + o.totalAmount, 0);
                return (
                  <tr key={user.uid} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{user.name}</div>
                      <div className="text-xs text-slate-500">{user.email}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-700">{user.phone || '—'}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={user.role} />
                    </td>
                    <td className="px-6 py-4 font-medium">{userOrders.length}</td>
                    <td className="px-6 py-4 font-semibold text-slate-900">{formatINR(spend)}</td>
                    <td className="px-6 py-4 text-xs text-slate-500">{formatShortDate(user.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
