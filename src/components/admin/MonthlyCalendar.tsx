import { useState, useEffect } from 'react';
import { supabase, Customer, ServiceRecord } from '../../lib/supabase';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthlyCalendarProps {
  onBack: () => void;
}

interface CustomerWithRecords {
  customer: Customer;
  records: ServiceRecord[];
}

export default function MonthlyCalendar({ onBack }: MonthlyCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [customerData, setCustomerData] = useState<CustomerWithRecords[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [currentDate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const startDate = new Date(year, month, 1).toISOString().split('T')[0];
      const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];

      const { data: customers } = await supabase
        .from('customers')
        .select('*')
        .eq('is_active', true)
        .order('flat_number');

      if (customers) {
        const customerIds = customers.map(c => c.id);
        const { data: records } = await supabase
          .from('service_records')
          .select('*')
          .in('customer_id', customerIds)
          .gte('date', startDate)
          .lte('date', endDate);

        const data: CustomerWithRecords[] = customers.map(customer => ({
          customer,
          records: records?.filter(r => r.customer_id === customer.id) || [],
        }));

        setCustomerData(data);
      }
    } catch (error) {
      console.error('Error loading calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'cleaned': return 'bg-green-500';
      case 'inside_clean': return 'bg-blue-500';
      case 'deep_clean': return 'bg-purple-500';
      case 'skipped': return 'bg-red-500';
      default: return 'bg-gray-300';
    }
  };

  const getRecordForDate = (records: ServiceRecord[], day: number) => {
    const dateStr = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    ).toISOString().split('T')[0];

    return records.find(r => r.date === dateStr);
  };

  const daysInMonth = getDaysInMonth();
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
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
      <div className="max-w-7xl mx-auto p-4">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900 ml-4">Monthly Calendar Board</h1>
          </div>

          <div className="flex items-center space-x-4">
            <button onClick={previousMonth} className="p-2 hover:bg-white rounded-lg transition">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-semibold min-w-[200px] text-center">{monthName}</h2>
            <button onClick={nextMonth} className="p-2 hover:bg-white rounded-lg transition">
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white z-10 p-3 text-left border-b-2 border-gray-200 font-semibold text-gray-900">
                  Customer
                </th>
                {Array.from({ length: daysInMonth }).map((_, i) => (
                  <th key={i} className="p-2 text-center border-b-2 border-gray-200 text-sm font-semibold text-gray-700">
                    {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {customerData.map(({ customer, records }) => (
                <tr key={customer.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="sticky left-0 bg-white z-10 p-3 border-r border-gray-200">
                    <div className="font-medium text-gray-900">{customer.car_number}</div>
                    <div className="text-xs text-gray-600">Flat {customer.flat_number}</div>
                  </td>
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const record = getRecordForDate(records, day);
                    return (
                      <td key={i} className="p-2 text-center">
                        {record && (
                          <div
                            className={`w-3 h-3 rounded-full mx-auto ${getStatusColor(record.status)}`}
                            title={record.status}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {customerData.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No active customers
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mt-6">
          <h3 className="font-semibold text-gray-900 mb-4">Legend</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-green-500 rounded-full mr-2" />
              <span className="text-sm text-gray-700">Cleaned</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-blue-500 rounded-full mr-2" />
              <span className="text-sm text-gray-700">Inside Clean</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-purple-500 rounded-full mr-2" />
              <span className="text-sm text-gray-700">Deep Clean</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-500 rounded-full mr-2" />
              <span className="text-sm text-gray-700">Skipped</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-gray-300 rounded-full mr-2" />
              <span className="text-sm text-gray-700">Pending</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
