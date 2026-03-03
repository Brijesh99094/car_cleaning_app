import { useState, useEffect } from 'react';
import { supabase, Customer, User, ServiceRecord, PauseRequest } from '../../lib/supabase';
import { ArrowLeft, Search, Car, MapPin, Building2, ChevronRight, X, Calendar, Clock } from 'lucide-react';

interface CustomerManagementProps {
  onBack: () => void;
}

interface CustomerWithUser extends Customer {
  user: User;
}

const statusColor: Record<string, string> = {
  cleaned: 'bg-green-500',
  inside_clean: 'bg-blue-500',
  deep_clean: 'bg-purple-500',
  skipped: 'bg-red-500',
  pending: 'bg-gray-300',
};

const statusLabel: Record<string, string> = {
  cleaned: 'Cleaned',
  inside_clean: 'Inside Clean',
  deep_clean: 'Deep Clean',
  skipped: 'Skipped',
};

export default function CustomerManagement({ onBack }: CustomerManagementProps) {
  const [customers, setCustomers] = useState<CustomerWithUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Detail panel
  const [selected, setSelected] = useState<CustomerWithUser | null>(null);
  const [serviceHistory, setServiceHistory] = useState<ServiceRecord[]>([]);
  const [pauseHistory, setPauseHistory] = useState<PauseRequest[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  // Edit
  const [editing, setEditing] = useState(false);
  const [editState, setEditState] = useState({ name: '', building: '', flat: '', car: '', parking: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const { data } = await supabase
        .from('customers')
        .select(`*, user:users!inner(*)`)
        .order('building')
        .order('flat_number');
      if (data) setCustomers(data as any);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openDetail = async (c: CustomerWithUser) => {
    setSelected(c);
    setDetailLoading(true);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [svcRes, pauseRes] = await Promise.all([
      supabase
        .from('service_records')
        .select('*')
        .eq('customer_id', c.id)
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
        .order('date', { ascending: false }),
      supabase
        .from('pause_requests')
        .select('*')
        .eq('customer_id', c.id)
        .order('created_at', { ascending: false }),
    ]);

    setServiceHistory(svcRes.data || []);
    setPauseHistory(pauseRes.data || []);
    setDetailLoading(false);
  };

  const openEdit = (c: CustomerWithUser) => {
    setEditState({
      name: c.user.name,
      building: c.building,
      flat: c.flat_number,
      car: c.car_number,
      parking: c.parking_number,
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await Promise.all([
        supabase.from('users').update({ name: editState.name }).eq('id', selected.user.id),
        supabase.from('customers').update({
          building: editState.building,
          flat_number: editState.flat,
          car_number: editState.car.toUpperCase(),
          parking_number: editState.parking,
        }).eq('id', selected.id),
      ]);
      setEditing(false);
      await loadCustomers();
      // Refresh detail
      const updated = { ...selected, building: editState.building, flat_number: editState.flat, car_number: editState.car.toUpperCase(), parking_number: editState.parking, user: { ...selected.user, name: editState.name } };
      setSelected(updated as CustomerWithUser);
    } catch (err: any) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (c: CustomerWithUser) => {
    await supabase.from('customers').update({ is_active: !c.is_active }).eq('id', c.id);
    await loadCustomers();
    if (selected?.id === c.id) setSelected({ ...selected, is_active: !c.is_active });
  };

  const filtered = customers.filter(c =>
    c.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.car_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.flat_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.building.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const pauseStatusColor: Record<string, string> = {
    approved: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    rejected: 'bg-red-100 text-red-700',
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-6xl mx-auto p-4">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900 ml-4">Customer Management</h1>
          </div>
          <span className="text-sm text-gray-500">{filtered.length} customer{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        {/* Search */}
        <div className="bg-white rounded-2xl shadow-lg p-4 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name, flat, car number, or building..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Customer list */}
        <div className="space-y-3">
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => openDetail(c)}
              className="w-full bg-white rounded-xl shadow-lg p-4 hover:shadow-xl transition text-left"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-gray-900">{c.user.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      c.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> {c.building || '—'}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Flat {c.flat_number}
                    </span>
                    <span className="flex items-center gap-1">
                      <Car className="w-3.5 h-3.5" /> {c.car_number}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-orange-400" /> P-{c.parking_number}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 ml-2" />
              </div>
            </button>
          ))}

          {filtered.length === 0 && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center text-gray-500">
              {searchTerm ? 'No customers match your search' : 'No customers yet'}
            </div>
          )}
        </div>
      </div>

      {/* Customer Detail Panel */}
      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end md:items-center justify-center z-50 p-0 md:p-4">
          <div className="bg-white w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{selected.user.name}</h3>
                <p className="text-sm text-gray-500">{selected.building} · Flat {selected.flat_number} · {selected.car_number}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-5 space-y-5">
              {/* Quick info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-xl p-3">
                  <div className="text-xs text-gray-500 mb-1">Building</div>
                  <div className="font-semibold text-gray-900">{selected.building || '—'}</div>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <div className="text-xs text-gray-500 mb-1">Flat</div>
                  <div className="font-semibold text-gray-900">{selected.flat_number}</div>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <div className="text-xs text-gray-500 mb-1">Car Number</div>
                  <div className="font-semibold font-mono text-gray-900">{selected.car_number}</div>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <div className="text-xs text-gray-500 mb-1">Parking</div>
                  <div className="font-semibold text-gray-900">{selected.parking_number}</div>
                </div>
              </div>

              {/* Actions */}
              {!editing ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(selected)}
                    className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
                  >
                    Edit Details
                  </button>
                  <button
                    onClick={() => toggleStatus(selected)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${
                      selected.is_active
                        ? 'bg-red-50 text-red-600 hover:bg-red-100'
                        : 'bg-green-50 text-green-600 hover:bg-green-100'
                    }`}
                  >
                    {selected.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              ) : (
                <div className="bg-blue-50 rounded-xl p-4 space-y-3">
                  <h4 className="font-semibold text-gray-900">Edit Customer Details</h4>
                  {[
                    { label: 'Name', key: 'name', type: 'text' },
                    { label: 'Building', key: 'building', type: 'text' },
                    { label: 'Flat Number', key: 'flat', type: 'text' },
                    { label: 'Car Number', key: 'car', type: 'text' },
                    { label: 'Parking Number', key: 'parking', type: 'text' },
                  ].map(({ label, key, type }) => (
                    <div key={key}>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                      <input
                        type={type}
                        value={(editState as any)[key]}
                        onChange={(e) => setEditState({ ...editState, [key]: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={saveEdit}
                      disabled={saving}
                      className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      onClick={() => setEditing(false)}
                      className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {detailLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <>
                  {/* Service History */}
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      Service History (Last 30 Days)
                    </h4>
                    {serviceHistory.length === 0 ? (
                      <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-3">No service records in last 30 days</p>
                    ) : (
                      <div className="space-y-2">
                        {serviceHistory.map((r) => (
                          <div key={r.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                            <span className="text-sm text-gray-700">
                              {new Date(r.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                            </span>
                            <div className="flex items-center gap-2">
                              {r.skip_reason && (
                                <span className="text-xs text-gray-500">{r.skip_reason}</span>
                              )}
                              <span className={`w-2.5 h-2.5 rounded-full ${statusColor[r.status] || 'bg-gray-300'}`} />
                              <span className="text-xs font-medium text-gray-700">{statusLabel[r.status] || r.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pause History */}
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-orange-500" />
                      Pause History
                    </h4>
                    {pauseHistory.length === 0 ? (
                      <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-3">No pause requests</p>
                    ) : (
                      <div className="space-y-2">
                        {pauseHistory.map((p) => (
                          <div key={p.id} className="bg-gray-50 rounded-lg px-3 py-2">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-gray-800">
                                {new Date(p.start_date).toLocaleDateString()} — {new Date(p.end_date).toLocaleDateString()}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${pauseStatusColor[p.status]}`}>
                                {p.status.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500">{p.reason}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
