import { useState, useEffect } from 'react';
import { supabase, Staff, User, Customer } from '../../lib/supabase';
import { ArrowLeft, UserCog, Edit2, Users, Search, CheckSquare, Square, Car, MapPin } from 'lucide-react';

interface StaffManagementProps {
  onBack: () => void;
}

interface CustomerWithUser extends Customer {
  user: { name: string };
}

interface StaffWithUser extends Staff {
  user: User;
  assignedCount: number;
  attendanceCount: number;
  todayCleaned: number;
  todaySkipped: number;
  todayPending: number;
}

interface EditState {
  name: string;
  mobile: string;
}

export default function StaffManagement({ onBack }: StaffManagementProps) {
  const [staff, setStaff] = useState<StaffWithUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit modal state
  const [selected, setSelected] = useState<StaffWithUser | null>(null);
  const [editing, setEditing] = useState(false);
  const [editState, setEditState] = useState<EditState>({ name: '', mobile: '' });

  // Customer assignment state
  const [allCustomers, setAllCustomers] = useState<CustomerWithUser[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [customerSearch, setCustomerSearch] = useState('');
  const [customersLoading, setCustomersLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data } = await supabase.from('staff').select(`*, user:users!inner(*)`);
      if (!data) return;

      const enriched = await Promise.all(
        (data as any[]).map(async (s) => {
          const [attendanceRes, recordsRes, assignedRes] = await Promise.all([
            supabase
              .from('attendance')
              .select('id', { count: 'exact' })
              .eq('staff_id', s.id)
              .gte('date', thirtyDaysAgo.toISOString().split('T')[0]),
            supabase
              .from('service_records')
              .select('status')
              .eq('cleaner_id', s.id)
              .eq('date', today),
            supabase
              .from('customers')
              .select('id', { count: 'exact' })
              .eq('assigned_cleaner_id', s.id)
              .eq('is_active', true),
          ]);

          const records = recordsRes.data || [];
          const cleaned = records.filter(r =>
            ['cleaned', 'inside_clean', 'deep_clean'].includes(r.status)
          ).length;
          const skipped = records.filter(r => r.status === 'skipped').length;
          const assignedCount = assignedRes.count || 0;

          return {
            ...s,
            attendanceCount: attendanceRes.count || 0,
            todayCleaned: cleaned,
            todaySkipped: skipped,
            todayPending: Math.max(0, assignedCount - cleaned - skipped),
            assignedCount,
          };
        })
      );

      setStaff(enriched);
    } catch (err) {
      console.error('Error loading staff:', err);
    } finally {
      setLoading(false);
    }
  };

  const openEdit = async (s: StaffWithUser) => {
    setSelected(s);
    setEditState({ name: s.user.name, mobile: s.user.mobile || '' });
    setCustomerSearch('');
    setSaveError('');
    setEditing(true);

    setCustomersLoading(true);
    try {
      const { data } = await supabase
        .from('customers')
        .select('*, user:users(name)')
        .eq('is_active', true)
        .order('building')
        .order('flat_number');

      if (data) {
        setAllCustomers(data as any[]);
        // Pre-check customers already assigned to this cleaner
        const preChecked = new Set(
          (data as any[])
            .filter(c => c.assigned_cleaner_id === s.id)
            .map(c => c.id)
        );
        setSelectedIds(preChecked);
      }
    } finally {
      setCustomersLoading(false);
    }
  };

  const toggleCustomer = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(filteredCustomers.map(c => c.id)));
  };

  const clearAll = () => {
    setSelectedIds(new Set());
  };

  const saveEdit = async () => {
    if (!selected) return;
    setSaving(true);
    setSaveError('');
    try {
      // Update name & mobile
      await supabase
        .from('users')
        .update({ name: editState.name, mobile: editState.mobile || null })
        .eq('id', selected.user.id);

      // Remove all existing assignments for this cleaner
      await supabase
        .from('customers')
        .update({ assigned_cleaner_id: null })
        .eq('assigned_cleaner_id', selected.id);

      // Apply new assignments
      if (selectedIds.size > 0) {
        await supabase
          .from('customers')
          .update({ assigned_cleaner_id: selected.id })
          .in('id', Array.from(selectedIds));
      }

      setEditing(false);
      setSelected(null);
      await loadStaff();
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (s: StaffWithUser) => {
    await supabase.from('staff').update({ is_active: !s.is_active }).eq('id', s.id);
    await loadStaff();
  };

  const filteredCustomers = allCustomers.filter(c => {
    if (!customerSearch) return true;
    const q = customerSearch.toLowerCase();
    return (
      c.car_number.toLowerCase().includes(q) ||
      c.building.toLowerCase().includes(q) ||
      c.flat_number.toLowerCase().includes(q) ||
      (c.user?.name || '').toLowerCase().includes(q)
    );
  });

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
            <h1 className="text-2xl font-bold text-gray-900 ml-4">Staff Management</h1>
          </div>
          <span className="text-sm text-gray-500">{staff.length} cleaner{staff.length !== 1 ? 's' : ''}</span>
        </div>

        {staff.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <UserCog className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-700 font-semibold text-lg mb-2">No staff registered yet</p>
            <p className="text-gray-500 text-sm">
              Cleaners need to register via the app:<br />
              Open app → Login → Register → select role <strong>Cleaner</strong>
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {staff.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl shadow-lg p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-100 p-2 rounded-full">
                      <UserCog className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 text-lg">{s.user.name}</div>
                      <div className="text-sm text-gray-500">{s.user.mobile || 'No mobile'}</div>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    s.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {s.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {/* Assigned customers summary */}
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-4 h-4 text-gray-400" />
                  {s.assignedCount > 0 ? (
                    <span className="text-sm font-medium text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
                      {s.assignedCount} customer{s.assignedCount !== 1 ? 's' : ''} assigned
                    </span>
                  ) : (
                    <span className="text-sm text-orange-500 font-medium">No customers assigned</span>
                  )}
                </div>

                {/* Today's performance */}
                <div className="grid grid-cols-4 gap-3 mb-4">
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <div className="text-xs text-gray-500 mb-1">Attendance (30d)</div>
                    <div className="font-bold text-gray-900">{s.attendanceCount}/30</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3 text-center">
                    <div className="text-xs text-gray-500 mb-1">Cleaned Today</div>
                    <div className="font-bold text-green-700">{s.todayCleaned}</div>
                  </div>
                  <div className="bg-red-50 rounded-lg p-3 text-center">
                    <div className="text-xs text-gray-500 mb-1">Skipped Today</div>
                    <div className="font-bold text-red-700">{s.todaySkipped}</div>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-3 text-center">
                    <div className="text-xs text-gray-500 mb-1">Pending Today</div>
                    <div className="font-bold text-orange-700">{s.todayPending}</div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(s)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit / Assign Customers
                  </button>
                  <button
                    onClick={() => toggleStatus(s)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                      s.is_active
                        ? 'bg-red-50 text-red-600 hover:bg-red-100'
                        : 'bg-green-50 text-green-600 hover:bg-green-100'
                    }`}
                  >
                    {s.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit / Assign Modal */}
      {editing && selected && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] flex flex-col">
            <h3 className="text-xl font-bold text-gray-900 mb-5">
              Edit Staff — {selected.user.name}
            </h3>

            <div className="space-y-4 mb-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editState.name}
                  onChange={(e) => setEditState({ ...editState, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={editState.mobile}
                  onChange={(e) => setEditState({ ...editState, mobile: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Customer assignment section */}
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-gray-700">
                  Assign Customers
                  {selectedIds.size > 0 && (
                    <span className="ml-2 bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-bold">
                      {selectedIds.size} selected
                    </span>
                  )}
                </label>
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={selectAll}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    Select all
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="text-gray-500 hover:underline font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Search */}
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search by name, car, building, flat..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Customer list */}
              <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg">
                {customersLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : filteredCustomers.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">No customers found</div>
                ) : (
                  filteredCustomers.map(c => {
                    const checked = selectedIds.has(c.id);
                    const assignedToOther =
                      c.assigned_cleaner_id &&
                      c.assigned_cleaner_id !== selected.id;

                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCustomer(c.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-gray-100 last:border-0 hover:bg-gray-50 transition ${
                          checked ? 'bg-blue-50' : ''
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-5 h-5 text-blue-600 shrink-0" />
                        ) : (
                          <Square className="w-5 h-5 text-gray-300 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-900 text-sm">{c.user?.name || '—'}</span>
                            {assignedToOther && (
                              <span className="text-xs text-orange-500 font-medium">(assigned to another)</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Car className="w-3 h-3" />{c.car_number}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />{c.building} · Flat {c.flat_number}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {saveError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mt-3">{saveError}</div>
            )}

            <div className="flex gap-3 mt-4">
              <button
                onClick={saveEdit}
                disabled={saving}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
              >
                {saving ? 'Saving...' : `Save (${selectedIds.size} customer${selectedIds.size !== 1 ? 's' : ''})`}
              </button>
              <button
                onClick={() => { setEditing(false); setSelected(null); }}
                className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-200 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
