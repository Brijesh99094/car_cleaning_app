import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { LayoutGrid, Users, CreditCard, UserCog, Calendar, LogOut, ClipboardList } from 'lucide-react';
import MonthlyCalendar from './MonthlyCalendar';
import CustomerManagement from './CustomerManagement';
import StaffManagement from './StaffManagement';
import PaymentManagement from './PaymentManagement';
import PauseApprovals from './PauseApprovals';

const getMonthName = (month: number) =>
  new Date(2000, month - 1, 1).toLocaleString('default', { month: 'long' });

export default function AdminDashboard() {
  const { profile, signOut } = useAuth();
  const [view, setView] = useState<'dashboard' | 'calendar' | 'customers' | 'staff' | 'payments' | 'pause_approvals'>('dashboard');
  const [stats, setStats] = useState({
    activeCars: 0,
    cleanedToday: 0,
    skippedToday: 0,
    pendingToday: 0,
    staffOnDuty: 0,
  });
  const [pendingPauses, setPendingPauses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const [customersData, recordsData, attendanceData, pauseData] = await Promise.all([
        supabase.from('customers').select('id', { count: 'exact' }).eq('is_active', true),
        supabase.from('service_records').select('status').eq('date', today),
        supabase.from('attendance').select('id', { count: 'exact' }).eq('date', today),
        supabase.from('pause_requests').select('id', { count: 'exact' }).eq('status', 'pending'),
      ]);

      const activeCars = customersData.count || 0;
      const records = recordsData.data || [];
      const cleaned = records.filter(r => ['cleaned', 'inside_clean', 'deep_clean'].includes(r.status)).length;
      const skipped = records.filter(r => r.status === 'skipped').length;

      setStats({
        activeCars,
        cleanedToday: cleaned,
        skippedToday: skipped,
        pendingToday: activeCars - cleaned - skipped,
        staffOnDuty: attendanceData.count || 0,
      });
      setPendingPauses(pauseData.count || 0);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateMonthlyInvoices = async () => {
    setActionLoading('invoices');
    try {
      const now = new Date();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();

      const { data: settings } = await supabase.from('app_settings').select('monthly_rate').maybeSingle();
      const amount = settings?.monthly_rate || 1500;

      const { data: customers } = await supabase.from('customers').select('id').eq('is_active', true);
      if (!customers || customers.length === 0) {
        alert('No active customers found.');
        return;
      }

      const { data: existing } = await supabase
        .from('payments')
        .select('customer_id')
        .eq('month', month)
        .eq('year', year);

      const existingIds = existing?.map(p => p.customer_id) || [];
      const newCustomers = customers.filter(c => !existingIds.includes(c.id));

      if (newCustomers.length === 0) {
        alert(`All customers already have bills for ${getMonthName(month)} ${year}.`);
        return;
      }

      await supabase.from('payments').insert(
        newCustomers.map(c => ({ customer_id: c.id, month, year, amount, status: 'pending' }))
      );

      alert(`Generated ${newCustomers.length} bill(s) for ${getMonthName(month)} ${year}.`);
    } catch (err: any) {
      alert('Error generating invoices: ' + err.message);
    } finally {
      setActionLoading('');
    }
  };

  const exportReport = async () => {
    setActionLoading('export');
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

      const { data } = await supabase
        .from('service_records')
        .select(`
          date, status, skip_reason,
          customer:customers!inner(
            flat_number, car_number, parking_number,
            user:users!inner(name)
          )
        `)
        .gte('date', startOfMonth)
        .order('date', { ascending: true });

      if (!data || data.length === 0) {
        alert('No data to export for this month.');
        return;
      }

      const headers = ['Date', 'Customer', 'Flat', 'Car Number', 'Parking', 'Status', 'Skip Reason'];
      const rows = (data as any[]).map(r => [
        r.date,
        r.customer.user.name,
        r.customer.flat_number,
        r.customer.car_number,
        r.customer.parking_number,
        r.status.replace(/_/g, ' '),
        r.skip_reason || '',
      ]);

      const csv = [headers, ...rows].map(row => row.map((v: string) => `"${v}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `service-report-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Error exporting report: ' + err.message);
    } finally {
      setActionLoading('');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (view === 'calendar') return <MonthlyCalendar onBack={() => setView('dashboard')} />;
  if (view === 'customers') return <CustomerManagement onBack={() => setView('dashboard')} />;
  if (view === 'staff') return <StaffManagement onBack={() => setView('dashboard')} />;
  if (view === 'payments') return <PaymentManagement onBack={() => setView('dashboard')} />;
  if (view === 'pause_approvals') return <PauseApprovals onBack={() => { setView('dashboard'); loadStats(); }} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-6xl mx-auto p-4 pb-24">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600">Welcome, {profile?.name}</p>
          </div>
          <button onClick={signOut} className="p-2 text-gray-600 hover:text-red-600 transition">
            <LogOut className="w-6 h-6" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="text-3xl font-bold text-blue-600">{stats.activeCars}</div>
            <div className="text-sm text-gray-600 mt-1">Active Cars</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="text-3xl font-bold text-green-600">{stats.cleanedToday}</div>
            <div className="text-sm text-gray-600 mt-1">Cleaned Today</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="text-3xl font-bold text-red-600">{stats.skippedToday}</div>
            <div className="text-sm text-gray-600 mt-1">Skipped Today</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="text-3xl font-bold text-orange-600">{stats.pendingToday}</div>
            <div className="text-sm text-gray-600 mt-1">Pending Today</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="text-3xl font-bold text-purple-600">{stats.staffOnDuty}</div>
            <div className="text-sm text-gray-600 mt-1">Staff On Duty</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => setView('calendar')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition text-left"
          >
            <Calendar className="w-10 h-10 text-blue-600 mb-4" />
            <div className="text-xl font-semibold text-gray-900">Monthly Calendar</div>
            <div className="text-sm text-gray-600 mt-1">View all service records</div>
          </button>

          <button
            onClick={() => setView('customers')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition text-left"
          >
            <Users className="w-10 h-10 text-green-600 mb-4" />
            <div className="text-xl font-semibold text-gray-900">Customer Management</div>
            <div className="text-sm text-gray-600 mt-1">Manage customers & services</div>
          </button>

          <button
            onClick={() => setView('staff')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition text-left"
          >
            <UserCog className="w-10 h-10 text-purple-600 mb-4" />
            <div className="text-xl font-semibold text-gray-900">Staff Management</div>
            <div className="text-sm text-gray-600 mt-1">Manage cleaners & attendance</div>
          </button>

          <button
            onClick={() => setView('payments')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition text-left"
          >
            <CreditCard className="w-10 h-10 text-orange-600 mb-4" />
            <div className="text-xl font-semibold text-gray-900">Payment Management</div>
            <div className="text-sm text-gray-600 mt-1">Track bills & payments</div>
          </button>

          <button
            onClick={() => setView('pause_approvals')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition text-left relative"
          >
            <ClipboardList className="w-10 h-10 text-yellow-600 mb-4" />
            <div className="text-xl font-semibold text-gray-900">Pause Approvals</div>
            <div className="text-sm text-gray-600 mt-1">Approve or reject pause requests</div>
            {pendingPauses > 0 && (
              <span className="absolute top-4 right-4 bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                {pendingPauses}
              </span>
            )}
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 mt-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              onClick={generateMonthlyInvoices}
              disabled={actionLoading === 'invoices'}
              className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold disabled:opacity-50"
            >
              {actionLoading === 'invoices' ? 'Generating...' : 'Generate Monthly Bills'}
            </button>
            <button
              onClick={exportReport}
              disabled={actionLoading === 'export'}
              className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold disabled:opacity-50"
            >
              {actionLoading === 'export' ? 'Exporting...' : 'Export Report (CSV)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
