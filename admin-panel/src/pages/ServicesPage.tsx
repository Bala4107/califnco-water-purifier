import { useState } from 'react';
import { Wrench, Calendar, MapPin } from 'lucide-react';
import { useAdminData } from '../context/DataContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatShortDate } from '../utils/formatters';
import type { ServiceRequest, ServiceStatus } from '../types/models';

const SERVICE_STATUSES: ServiceStatus[] = ['requested', 'assigned', 'in_progress', 'completed', 'cancelled'];

export function ServicesPage() {
  const { services, updateService } = useAdminData();
  const [editing, setEditing] = useState<ServiceRequest | null>(null);
  const [status, setStatus] = useState<ServiceStatus>('assigned');
  const [techName, setTechName] = useState('');
  const [techPhone, setTechPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  function openManage(srv: ServiceRequest) {
    setEditing(srv);
    setStatus(srv.status);
    setTechName(srv.technicianName || '');
    setTechPhone(srv.technicianPhone || '');
    setNotes(srv.adminNotes || '');
  }

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    try {
      await updateService(editing, status, techName, techPhone, notes);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Service Requests Desk ({services.length})</h2>
        <p className="text-sm text-slate-500">
          Assign technicians for RO installations, AMC maintenance, filter replacement, and repair tickets.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map((srv) => (
          <div key={srv.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono font-bold text-brand-700">{srv.ticketNumber}</div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">{srv.productName}</h3>
                <p className="text-xs text-slate-500 capitalize">
                  Type: {srv.serviceType.replace(/_/g, ' ')} &bull; Customer: {srv.userName} ({srv.userPhone})
                </p>
              </div>
              <StatusBadge status={srv.status} />
            </div>

            <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3">{srv.issueDescription}</p>

            <div className="text-xs text-slate-500 space-y-1">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-600" />
                Preferred: {formatShortDate(srv.preferredDate)} &bull; {srv.preferredSlot}
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-600" />
                {srv.address?.formattedAddress || srv.address?.line1}
              </div>
              {srv.technicianName && (
                <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                  <Wrench className="w-3.5 h-3.5" />
                  Technician: {srv.technicianName} ({srv.technicianPhone})
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => openManage(srv)}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
              >
                Update Status / Assign Tech
              </button>
            </div>
          </div>
        ))}
        {services.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
            No service requests submitted yet.
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Manage Service Ticket {editing.ticketNumber}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ServiceStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {SERVICE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace('_', ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Technician Name</label>
              <input
                value={techName}
                onChange={(e) => setTechName(e.target.value)}
                placeholder="e.g., Suresh Kumar"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Technician Phone</label>
              <input
                value={techPhone}
                onChange={(e) => setTechPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
              >
                {saving ? 'Saving...' : 'Update & Notify'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
