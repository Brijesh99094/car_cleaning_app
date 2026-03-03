import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, Customer, ServiceRecord } from '../../lib/supabase';
import { Calendar, PauseCircle, CreditCard, Bell, LogOut, CheckCircle, XCircle } from 'lucide-react';
import ServiceCalendar from './ServiceCalendar';
import PauseService from './PauseService';
import PaymentScreen from './PaymentScreen';
import Notifications from './Notifications';

export default function CustomerDashboard() {
  const { profile, signOut } = useAuth();
  const [view, setView] = useState<'dashboard' | 'calendar' | 'pause' | 'payment' | 'notifications'>('dashboard');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [todayRecord, setTodayRecord] = useState<ServiceRecord | null>(null);
  const [monthStats, setMonthStats] = useState({ cleaned: 0, skipped: 0, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomerData();
  }, [profile]);

  const loadCustomerData = async () => {
    if (!profile) return;

    try {
      const { data: customerData } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (customerData) {
        setCustomer(customerData);

        const today = new Date().toISOString().split('T')[0];
        const { data: todayData } = await supabase
          .from('service_records')
          .select('*')
          .eq('customer_id', customerData.id)
          .eq('date', today)
          .maybeSingle();

        setTodayRecord(todayData);

        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        const { data: monthData } = await supabase
          .from('service_records')
          .select('*')
          .eq('customer_id', customerData.id)
          .gte('date', startOfMonth.toISOString().split('T')[0]);

        if (monthData) {
          setMonthStats({
            total: monthData.length,
            cleaned: monthData.filter(r => ['cleaned', 'inside_clean', 'deep_clean'].includes(r.status)).length,
            skipped: monthData.filter(r => r.status === 'skipped').length,
          });
        }
      }
    } catch (error) {
      console.error('Error loading customer data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'cleaned': return 'bg-green-500';
      case 'inside_clean': return 'bg-blue-500';
      case 'deep_clean': return 'bg-purple-500';
      case 'skipped': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'cleaned': return 'Cleaned';
      case 'inside_clean': return 'Inside Clean';
      case 'deep_clean': return 'Deep Clean';
      case 'skipped': return 'Skipped';
      default: return 'Pending';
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

  if (view === 'calendar' && customer) {
    return <ServiceCalendar customer={customer} onBack={() => setView('dashboard')} />;
  }

  if (view === 'pause' && customer) {
    return <PauseService customer={customer} onBack={() => setView('dashboard')} />;
  }

  if (view === 'payment' && customer) {
    return <PaymentScreen customer={customer} onBack={() => setView('dashboard')} />;
  }

  if (view === 'notifications' && customer) {
    return <Notifications customer={customer} onBack={() => setView('dashboard')} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="max-w-4xl mx-auto p-4 pb-24">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome, {profile?.name}</h1>
            <p className="text-gray-600">Flat {customer?.flat_number}</p>
          </div>
          <button
            onClick={signOut}
            className="p-2 text-gray-600 hover:text-red-600 transition"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Today's Status</h2>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className={`w-24 h-24 ${getStatusColor(todayRecord?.status)} rounded-full flex items-center justify-center mx-auto mb-4`}>
                {todayRecord?.status === 'cleaned' || todayRecord?.status === 'inside_clean' || todayRecord?.status === 'deep_clean' ? (
                  <CheckCircle className="w-12 h-12 text-white" />
                ) : todayRecord?.status === 'skipped' ? (
                  <XCircle className="w-12 h-12 text-white" />
                ) : (
                  <span className="text-2xl text-white">?</span>
                )}
              </div>
              <p className="text-2xl font-bold text-gray-900">{getStatusText(todayRecord?.status)}</p>
              {todayRecord?.skip_reason && (
                <p className="text-sm text-gray-600 mt-2">Reason: {todayRecord.skip_reason}</p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">This Month</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{monthStats.total}</div>
              <div className="text-sm text-gray-600">Total Days</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{monthStats.cleaned}</div>
              <div className="text-sm text-gray-600">Cleaned</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-red-600">{monthStats.skipped}</div>
              <div className="text-sm text-gray-600">Skipped</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => setView('calendar')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
          >
            <Calendar className="w-8 h-8 text-blue-600 mb-3" />
            <div className="text-left">
              <div className="font-semibold text-gray-900">Service History</div>
              <div className="text-sm text-gray-600">View calendar</div>
            </div>
          </button>

          <button
            onClick={() => setView('pause')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
          >
            <PauseCircle className="w-8 h-8 text-orange-600 mb-3" />
            <div className="text-left">
              <div className="font-semibold text-gray-900">Pause Service</div>
              <div className="text-sm text-gray-600">Request pause</div>
            </div>
          </button>

          <button
            onClick={() => setView('payment')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
          >
            <CreditCard className="w-8 h-8 text-green-600 mb-3" />
            <div className="text-left">
              <div className="font-semibold text-gray-900">Payment</div>
              <div className="text-sm text-gray-600">View & pay bills</div>
            </div>
          </button>

          <button
            onClick={() => setView('notifications')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
          >
            <Bell className="w-8 h-8 text-purple-600 mb-3" />
            <div className="text-left">
              <div className="font-semibold text-gray-900">Notifications</div>
              <div className="text-sm text-gray-600">View alerts</div>
            </div>
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mt-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Car Details</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Car Number</span>
              <span className="font-semibold text-gray-900">{customer?.car_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Parking Number</span>
              <span className="font-semibold text-gray-900">{customer?.parking_number}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
