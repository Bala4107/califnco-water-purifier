import { useState } from 'react';
import { Check, X, Building2, FileText } from 'lucide-react';
import { useAdminData } from '../context/DataContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateTime, formatINR } from '../utils/formatters';
import type { DealerApplication } from '../types/models';

export function DealersPage() {
  const { dealers, orders, decideDealer } = useAdminData();
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const dealerOrders = orders.filter((o) => o.customerType === 'dealer' || o.orderType === 'bulk');

  async function handleDecision(dealer: DealerApplication, decision: 'approved' | 'rejected') {
    let reason = '';
    if (decision === 'rejected') {
      reason = prompt('Enter reason for rejecting dealer application:', 'GST verification incomplete') || '';
      if (!reason) return;
    }

    setProcessingId(dealer.id);
    setBanner(null);
    try {
      await decideDealer(dealer, decision, reason);
      setBanner(
        `Dealer "${dealer.businessName}" has been ${decision.toUpperCase()}. Wholesale pricing privileges updated.`
      );
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dealers &amp; B2B Wholesale Management</h2>
        <p className="text-sm text-slate-500">
          Review dealer KYC applications, approve or reject wholesale access, and inspect bulk dealer orders.
        </p>
      </div>

      {banner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {banner}
        </div>
      )}

      {/* Dealer Applications */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-brand-600" />
          <h3 className="text-base font-bold text-slate-900">Dealer Applications ({dealers.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {dealers.map((dealer) => (
            <div key={dealer.id} className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h4 className="text-base font-bold text-slate-900">{dealer.businessName}</h4>
                  <StatusBadge status={dealer.status} />
                </div>
                <div className="text-sm text-slate-700">
                  Owner: <span className="font-medium">{dealer.ownerName}</span> &bull; {dealer.phone} &bull;{' '}
                  {dealer.email}
                </div>
                <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    GSTIN: <strong className="font-mono text-slate-700">{dealer.gstNumber}</strong>
                  </span>
                  <span>
                    Location: {dealer.city}, {dealer.state} - {dealer.pincode}
                  </span>
                  <span>Experience: {dealer.yearsInBusiness} yrs</span>
                  <span>Est. Volume: {dealer.expectedMonthlyVolume}</span>
                </div>
                {dealer.rejectionReason && (
                  <p className="text-xs text-rose-600">Rejection reason: {dealer.rejectionReason}</p>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {dealer.status !== 'approved' && (
                  <button
                    disabled={processingId === dealer.id}
                    onClick={() => handleDecision(dealer, 'approved')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                  >
                    <Check className="w-4 h-4" />
                    Approve Dealer
                  </button>
                )}
                {dealer.status !== 'rejected' && (
                  <button
                    disabled={processingId === dealer.id}
                    onClick={() => handleDecision(dealer, 'rejected')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                  >
                    <X className="w-4 h-4" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
          {dealers.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-400">No dealer applications received yet.</div>
          )}
        </div>
      </div>

      {/* Dealer Bulk Orders */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <FileText className="w-4 h-4 text-brand-600" />
          <h3 className="text-base font-bold text-slate-900">Dealer Bulk Orders ({dealerOrders.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Order ID</th>
                <th className="px-6 py-3">Dealer</th>
                <th className="px-6 py-3">Total Units</th>
                <th className="px-6 py-3">Wholesale Total</th>
                <th className="px-6 py-3">Payment</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dealerOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {order.orderNumber || order.id}
                  </td>
                  <td className="px-6 py-3.5 font-medium text-slate-900">{order.userName}</td>
                  <td className="px-6 py-3.5">{order.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="px-6 py-3.5 font-bold text-slate-900">{formatINR(order.totalAmount)}</td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={order.orderStatus} />
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
              {dealerOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    No bulk dealer orders placed yet.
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
