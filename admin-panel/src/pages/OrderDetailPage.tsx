import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, CreditCard, Package, Clock, CheckCircle2 } from 'lucide-react';
import { useAdminData } from '../context/DataContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateTime, formatINR } from '../utils/formatters';
import type { OrderStatus } from '../types/models';

const STATUS_FLOW: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { orders, updateOrderStatus } = useAdminData();
  const order = orders.find((o) => o.id === orderId || o.orderNumber === orderId);

  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(order?.orderStatus || 'confirmed');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!order) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p className="text-slate-600 font-medium mb-4">Order not found: {orderId}</p>
        <Link to="/orders" className="text-brand-600 font-semibold text-sm hover:underline">
          &larr; Back to Orders
        </Link>
      </div>
    );
  }

  async function handleUpdate() {
    if (!order) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateOrderStatus(order, selectedStatus, note);
      setNote('');
      setFeedback(`Order status updated to ${selectedStatus.toUpperCase()} & notification dispatched.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 mb-2">
            <ArrowLeft className="w-4 h-4" />
            Back to All Orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900 font-mono">{order.orderNumber || order.id}</h2>
            <StatusBadge status={order.orderStatus} />
            <StatusBadge status={order.paymentStatus} />
            <StatusBadge status={order.customerType} />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Firestore Document ID: <span className="font-mono">{order.id}</span> &bull; Placed{' '}
            {formatDateTime(order.createdAt)}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Items & Payment Breakdown */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Package className="w-4 h-4 text-brand-600" />
              Order Line Items ({order.orderType.toUpperCase()})
            </h3>
            <div className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <div key={item.productId} className="py-3.5 flex items-center gap-4">
                  <img
                    src={item.imageUrl || `/products/${item.imageKey}.jpg`}
                    alt={item.name}
                    className="w-16 h-16 rounded-xl object-contain bg-slate-50 border border-slate-100 p-1"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-slate-900 truncate">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      SKU: {item.sku} &bull; {item.category}{' '}
                      {item.isWholesale && (
                        <span className="ml-1 text-violet-700 font-semibold">(Wholesale Price)</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div className="font-semibold text-slate-900">{formatINR(item.lineTotal)}</div>
                    <div className="text-xs text-slate-500">
                      {item.quantity} &times; {formatINR(item.unitPrice)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST (18%)</span>
                <span>{formatINR(order.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span>{order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total Payable</span>
                <span>{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-600" />
              Status Timeline
            </h3>
            <div className="space-y-3">
              {(order.statusHistory || []).map((entry, idx) => (
                <div key={idx} className="flex items-start gap-3 text-sm">
                  <div className="w-2.5 h-2.5 rounded-full bg-brand-600 mt-1.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {entry.status.toUpperCase()}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        &bull; {formatDateTime(entry.timestamp)}
                      </span>
                    </div>
                    {entry.note && <div className="text-xs text-slate-600">{entry.note}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Update Status + Delivery Address + Payment Meta */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Update Order Status</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">New Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {STATUS_FLOW.map((st) => (
                  <option key={st} value={st}>
                    {st.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Dispatch / Customer Note</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tracking number, courier partner, or technician remarks..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              onClick={handleUpdate}
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold transition"
            >
              {saving ? 'Updating & Notifying...' : 'Save Status & Notify Buyer'}
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-2.5 text-sm">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 text-brand-600" />
              Delivery Address
            </h3>
            <div className="font-semibold text-slate-900">{order.deliveryAddress?.recipientName || order.userName}</div>
            <div className="text-slate-600 text-xs leading-relaxed">
              {order.deliveryAddress?.formattedAddress || order.deliveryAddress?.line1}
            </div>
            <div className="text-xs text-slate-500">Phone: {order.deliveryAddress?.phone || order.userPhone}</div>
            {order.deliveryAddress?.latitude !== undefined && (
              <a
                href={`https://www.openstreetmap.org/?mlat=${order.deliveryAddress.latitude}&mlon=${order.deliveryAddress.longitude}#map=16/${order.deliveryAddress.latitude}/${order.deliveryAddress.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-xs font-semibold text-brand-600 hover:underline pt-1"
              >
                Coords: {order.deliveryAddress.latitude.toFixed(5)}, {order.deliveryAddress.longitude.toFixed(5)} &rarr; Open
                OSM
              </a>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-2 text-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-2">
              <CreditCard className="w-4 h-4 text-brand-600" />
              Payment Details
            </h3>
            <div className="flex justify-between">
              <span className="text-slate-500">Method</span>
              <span className="font-semibold uppercase text-slate-900">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={order.paymentStatus} />
            </div>
            {order.razorpayOrderId && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Razorpay Order</span>
                <span className="font-mono text-slate-800 truncate">{order.razorpayOrderId}</span>
              </div>
            )}
            {order.razorpayPaymentId && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Razorpay Payment</span>
                <span className="font-mono text-slate-800 truncate">{order.razorpayPaymentId}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Signature Verified</span>
              <span className="font-semibold text-slate-900">{order.razorpayVerified ? 'Yes' : 'No'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
