import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Users,
  Building2,
  IndianRupee,
  Package,
  ArrowRight,
  Wrench,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAdminData } from '../context/DataContext';
import { fetchApiHealth, type IntegrationHealth } from '../services/apiService';
import { formatDateTime, formatINR } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

export function OverviewPage() {
  const { orders, users, dealers, products, services } = useAdminData();
  const [health, setHealth] = useState<IntegrationHealth | null>(null);

  useEffect(() => {
    fetchApiHealth().then(setHealth);
  }, []);

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const paidRevenue = orders
    .filter((o) => o.paymentStatus === 'paid' && o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const customerCount = users.filter((u) => u.role === 'customer').length;
  const approvedDealers = dealers.filter((d) => d.status === 'approved').length;
  const pendingDealers = dealers.filter((d) => d.status === 'pending').length;
  const lowStockProducts = products.filter((p) => p.stockQuantity <= 10).length;
  const recentOrders = orders.slice(0, 8);

  const categorySales = orders
    .filter((o) => o.orderStatus !== 'cancelled')
    .flatMap((o) => o.items)
    .reduce<Record<string, number>>((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + item.lineTotal;
      return acc;
    }, {});

  const maxCatRevenue = Math.max(1, ...Object.values(categorySales));

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatINR(totalRevenue),
      sub: `${formatINR(paidRevenue)} collected`,
      icon: IndianRupee,
      color: 'bg-blue-50 text-brand-600',
    },
    {
      label: 'Total Orders',
      value: String(orders.length),
      sub: `${orders.filter((o) => o.orderType === 'bulk').length} dealer bulk orders`,
      icon: ShoppingBag,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Total Customers',
      value: String(customerCount),
      sub: `${users.length} total accounts`,
      icon: Users,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Dealers',
      value: String(approvedDealers),
      sub: `${pendingDealers} awaiting approval`,
      icon: Building2,
      color: 'bg-violet-50 text-violet-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard Overview</h2>
          <p className="text-sm text-slate-500">
            Real-time storefront metrics across retail customers, B2B dealers, inventory, and service desk.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
          >
            Manage Orders
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{kpi.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1.5">{kpi.value}</p>
                <p className="text-xs text-slate-500 mt-1">{kpi.sub}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${kpi.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Revenue Breakdown + Operations Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Revenue Overview by Category</h3>
              <p className="text-xs text-slate-500">Live aggregation across active retail &amp; bulk orders</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-50 text-brand-700">
              {products.length} Active SKUs
            </span>
          </div>

          {Object.keys(categorySales).length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No order revenue recorded yet. Orders placed from mobile app appear here instantaneously.
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(categorySales).map(([cat, amount]) => {
                const pct = Math.max(6, Math.round((amount / maxCatRevenue) * 100));
                return (
                  <div key={cat}>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                      <span>{cat}</span>
                      <span>{formatINR(amount)}</span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-brand-500 to-brand-700 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Operations &amp; Integrations</h3>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <Package className="w-4 h-4 text-brand-600" />
                Low Stock Alerts (&le;10 units)
              </span>
              <span className="font-bold text-slate-900">{lowStockProducts}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <Wrench className="w-4 h-4 text-brand-600" />
                Open Service Tickets
              </span>
              <span className="font-bold text-slate-900">
                {services.filter((s) => s.status !== 'completed' && s.status !== 'cancelled').length}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
            <div className="font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
              Serverless API Readiness
            </div>
            {[
              { label: 'Razorpay Test Mode', ok: Boolean(health?.integrations.razorpayTestMode) },
              { label: 'Email (EmailJS / SMTP)', ok: Boolean(health?.integrations.email) },
              { label: 'SMS (TextBee)', ok: Boolean(health?.integrations.sms) },
              { label: 'FCM Server Push', ok: Boolean(health?.integrations.pushFcmServer) },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-slate-600">{item.label}</span>
                {item.ok ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> Env Pending
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Orders (Real-Time Stream)</h3>
            <p className="text-xs text-slate-500">
              Automatically updates via Firestore <code className="font-mono">onSnapshot()</code> without browser refresh
            </p>
          </div>
          <Link to="/orders" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
            View All Orders &rarr;
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Order ID</th>
                <th className="px-6 py-3">Customer / Dealer</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Payment</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-brand-700">
                    <Link to={`/orders/${order.id}`} className="hover:underline">
                      {order.orderNumber || order.id}
                    </Link>
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="font-medium text-slate-900">{order.userName}</div>
                    <div className="text-xs text-slate-500">{order.userPhone}</div>
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={order.customerType} />
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-slate-900">{formatINR(order.totalAmount)}</td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={order.orderStatus} />
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    Waiting for incoming orders...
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
