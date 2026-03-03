import { useState, useEffect } from 'react';
import { supabase, Customer, PauseRequest, Payment, ServiceRecord } from '../../lib/supabase';
import { ArrowLeft, CheckCircle, XCircle, Clock, CreditCard, Bell, AlertCircle } from 'lucide-react';

interface NotificationsProps {
  customer: Customer;
  onBack: () => void;
}

interface Notif {
  id: string;
  type: 'pause' | 'payment' | 'service';
  title: string;
  description: string;
  variant: 'success' | 'warning' | 'error' | 'info';
  date: string;
}

const getMonthName = (month: number) =>
  new Date(2000, month - 1, 1).toLocaleString('default', { month: 'long' });

const formatDate = (d: string) => new Date(d).toLocaleDateString();

export default function Notifications({ customer, onBack }: NotificationsProps) {
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, [customer]);

  const load = async () => {
    try {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      const [pauseRes, paymentRes, serviceRes] = await Promise.all([
        supabase
          .from('pause_requests')
          .select('*')
          .eq('customer_id', customer.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('payments')
          .select('*')
          .eq('customer_id', customer.id)
          .eq('month', currentMonth)
          .eq('year', currentYear)
          .maybeSingle(),
        supabase
          .from('service_records')
          .select('*')
          .eq('customer_id', customer.id)
          .eq('status', 'skipped')
          .order('date', { ascending: false })
          .limit(5),
      ]);

      const items: Notif[] = [];

      // Payment notification
      const payment = paymentRes.data as Payment | null;
      if (payment) {
        if (payment.status === 'pending') {
          items.push({
            id: `pay-${payment.id}`,
            type: 'payment',
            title: 'Payment Due',
            description: `₹${payment.amount} is due for ${getMonthName(currentMonth)} ${currentYear}`,
            variant: 'warning',
            date: payment.created_at,
          });
        } else {
          items.push({
            id: `pay-${payment.id}`,
            type: 'payment',
            title: 'Payment Confirmed',
            description: `₹${payment.amount} received for ${getMonthName(currentMonth)} ${currentYear}`,
            variant: 'success',
            date: payment.paid_at || payment.created_at,
          });
        }
      }

      // Pause request notifications
      for (const pause of (pauseRes.data || []) as PauseRequest[]) {
        if (pause.status === 'approved') {
          items.push({
            id: `pause-${pause.id}`,
            type: 'pause',
            title: 'Pause Approved',
            description: `Your service pause from ${formatDate(pause.start_date)} to ${formatDate(pause.end_date)} was approved`,
            variant: 'success',
            date: pause.updated_at,
          });
        } else if (pause.status === 'rejected') {
          items.push({
            id: `pause-${pause.id}`,
            type: 'pause',
            title: 'Pause Rejected',
            description: `Your pause request for ${formatDate(pause.start_date)} to ${formatDate(pause.end_date)} was not approved`,
            variant: 'error',
            date: pause.updated_at,
          });
        } else {
          items.push({
            id: `pause-${pause.id}`,
            type: 'pause',
            title: 'Pause Pending',
            description: `Request for ${formatDate(pause.start_date)} to ${formatDate(pause.end_date)} is awaiting admin approval`,
            variant: 'info',
            date: pause.created_at,
          });
        }
      }

      // Skipped service notifications
      for (const record of (serviceRes.data || []) as ServiceRecord[]) {
        items.push({
          id: `svc-${record.id}`,
          type: 'service',
          title: 'Service Skipped',
          description: `Car not cleaned on ${formatDate(record.date)}${record.skip_reason ? ` — ${record.skip_reason}` : ''}`,
          variant: 'warning',
          date: record.date,
        });
      }

      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setNotifs(items);
    } catch (err) {
      console.error('Error loading notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const variantStyles: Record<string, string> = {
    success: 'bg-green-50 border-green-200',
    warning: 'bg-yellow-50 border-yellow-200',
    error: 'bg-red-50 border-red-200',
    info: 'bg-blue-50 border-blue-200',
  };

  const Icon = ({ variant }: { variant: string }) => {
    if (variant === 'success') return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (variant === 'error') return <XCircle className="w-5 h-5 text-red-600" />;
    if (variant === 'warning') return <AlertCircle className="w-5 h-5 text-yellow-600" />;
    return <Clock className="w-5 h-5 text-blue-600" />;
  };

  const TypeIcon = ({ type }: { type: string }) => {
    if (type === 'payment') return <CreditCard className="w-4 h-4 text-gray-400" />;
    return <Bell className="w-4 h-4 text-gray-400" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center mb-6">
          <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 ml-4">Notifications</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : notifs.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No notifications yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifs.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 ${variantStyles[n.variant]}`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <Icon variant={n.variant} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <TypeIcon type={n.type} />
                      <span className="font-semibold text-gray-900 text-sm">{n.title}</span>
                    </div>
                    <p className="text-sm text-gray-700">{n.description}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      {new Date(n.date).toLocaleDateString('en-US', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
