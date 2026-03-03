import { useState, useEffect } from 'react';
import { supabase, Customer, ServiceRecord } from '../../lib/supabase';
import { ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';

interface ServiceCalendarProps {
  customer: Customer;
  onBack: () => void;
}

export default function ServiceCalendar({ customer, onBack }: ServiceCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [records, setRecords] = useState<ServiceRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<ServiceRecord | null>(null);

  useEffect(() => {
    loadRecords();
  }, [currentDate, customer]);

  const loadRecords = async () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const startDate = new Date(year, month, 1).toISOString().split('T')[0];
    const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];

    const { data } = await supabase
      .from('service_records')
      .select('*')
      .eq('customer_id', customer.id)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date');

    if (data) setRecords(data);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'cleaned': return 'bg-green-500';
      case 'inside_clean': return 'bg-blue-500';
      case 'deep_clean': return 'bg-purple-500';
      case 'skipped': return 'bg-red-500';
      default: return 'bg-gray-300';
    }
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek };
  };

  const getRecordForDate = (day: number) => {
    const dateStr = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    ).toISOString().split('T')[0];

    return records.find(r => r.date === dateStr);
  };

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth();
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center mb-6">
          <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 ml-4">Service History</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <button onClick={previousMonth} className="p-2 hover:bg-gray-100 rounded-lg transition">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-semibold">{monthName}</h2>
            <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-lg transition">
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-sm font-semibold text-gray-600 py-2">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: startingDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const record = getRecordForDate(day);
              const isToday = new Date().toDateString() === new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toDateString();

              return (
                <button
                  key={day}
                  onClick={() => record && setSelectedRecord(record)}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center transition ${
                    isToday ? 'ring-2 ring-blue-600' : ''
                  } ${record ? 'hover:shadow-lg cursor-pointer' : 'bg-gray-50'}`}
                >
                  <div className="text-sm font-semibold text-gray-900">{day}</div>
                  {record && (
                    <div className={`w-2 h-2 rounded-full mt-1 ${getStatusColor(record.status)}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Legend</h3>
          <div className="grid grid-cols-2 gap-3">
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
          </div>
        </div>

        {selectedRecord && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full">
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                {new Date(selectedRecord.date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </h3>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-600">Status</span>
                  <span className={`px-3 py-1 rounded-full text-white text-sm ${getStatusColor(selectedRecord.status)}`}>
                    {selectedRecord.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>

                {selectedRecord.skip_reason && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Reason</span>
                    <span className="font-semibold text-gray-900">{selectedRecord.skip_reason}</span>
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedRecord(null)}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
