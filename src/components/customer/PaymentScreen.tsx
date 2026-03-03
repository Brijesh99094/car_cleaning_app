import { useState, useEffect } from 'react';
import { supabase, Customer, Payment, AppSettings } from '../../lib/supabase';
import { ArrowLeft, CreditCard, CheckCircle, Clock } from 'lucide-react';

interface PaymentScreenProps {
  customer: Customer;
  onBack: () => void;
}

export default function PaymentScreen({ customer, onBack }: PaymentScreenProps) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [customer]);

  const loadData = async () => {
    try {
      const [paymentsData, settingsData] = await Promise.all([
        supabase
          .from('payments')
          .select('*')
          .eq('customer_id', customer.id)
          .order('year', { ascending: false })
          .order('month', { ascending: false }),
        supabase
          .from('app_settings')
          .select('*')
          .maybeSingle()
      ]);

      if (paymentsData.data) setPayments(paymentsData.data);
      if (settingsData.data) setSettings(settingsData.data);
    } catch (error) {
      console.error('Error loading payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentMonthPayment = () => {
    const now = new Date();
    return payments.find(p => p.month === now.getMonth() + 1 && p.year === now.getFullYear());
  };

  const getMonthName = (month: number) => {
    return new Date(2000, month - 1, 1).toLocaleDateString('en-US', { month: 'long' });
  };

  const currentPayment = getCurrentMonthPayment();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center mb-6">
          <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 ml-4">Payments</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Current Month</h2>

          {currentPayment ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Amount</span>
                <span className="text-3xl font-bold text-gray-900">₹{currentPayment.amount}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Status</span>
                <span className={`px-4 py-2 rounded-full font-semibold ${
                  currentPayment.status === 'paid'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-orange-100 text-orange-700'
                }`}>
                  {currentPayment.status === 'paid' ? (
                    <span className="flex items-center">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Paid
                    </span>
                  ) : (
                    <span className="flex items-center">
                      <Clock className="w-4 h-4 mr-2" />
                      Pending
                    </span>
                  )}
                </span>
              </div>

              {currentPayment.paid_at && (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Paid on</span>
                  <span className="text-gray-900">
                    {new Date(currentPayment.paid_at).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No payment record for current month</p>
            </div>
          )}
        </div>

        {settings?.upi_qr_code_url && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 text-center">Scan to Pay</h2>
            <div className="flex justify-center">
              <img
                src={settings.upi_qr_code_url}
                alt="UPI QR Code"
                className="w-64 h-64 object-contain border-2 border-gray-200 rounded-lg"
              />
            </div>
            <p className="text-center text-sm text-gray-600 mt-4">
              Pay using any UPI app
            </p>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment History</h2>

          {payments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No payment history yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition"
                >
                  <div>
                    <div className="font-semibold text-gray-900">
                      {getMonthName(payment.month)} {payment.year}
                    </div>
                    <div className="text-sm text-gray-600">₹{payment.amount}</div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    payment.status === 'paid'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-orange-100 text-orange-700'
                  }`}>
                    {payment.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
