import { useState, useEffect } from 'react';
import { supabase, Customer, PauseRequest } from '../../lib/supabase';
import { ArrowLeft, Calendar } from 'lucide-react';

interface PauseServiceProps {
  customer: Customer;
  onBack: () => void;
}

export default function PauseService({ customer, onBack }: PauseServiceProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [pauseHistory, setPauseHistory] = useState<PauseRequest[]>([]);

  useEffect(() => {
    loadPauseHistory();
  }, [customer]);

  const loadPauseHistory = async () => {
    const { data } = await supabase
      .from('pause_requests')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false });

    if (data) setPauseHistory(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setLoading(true);

    try {
      const { error: insertError } = await supabase
        .from('pause_requests')
        .insert({
          customer_id: customer.id,
          start_date: startDate,
          end_date: endDate,
          reason,
          status: 'pending',
        });

      if (insertError) throw insertError;

      setSuccess(true);
      setStartDate('');
      setEndDate('');
      setReason('');
      loadPauseHistory();
    } catch (err: any) {
      setError(err.message || 'Failed to submit pause request');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const isActivePause = (pause: PauseRequest) => {
    const today = new Date().toISOString().split('T')[0];
    return pause.status === 'approved' &&
           pause.start_date <= today &&
           pause.end_date >= today;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center mb-6">
          <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 ml-4">Pause Service</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Request Pause</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-2">
                Start Date
              </label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">
                End Date
              </label>
              <input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate || new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-2">
                Reason
              </label>
              <textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Please provide a reason for pausing the service..."
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 text-green-600 p-3 rounded-lg text-sm">
                Pause request submitted! Awaiting admin approval.
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Pause History</h2>

          {pauseHistory.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No pause requests yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pauseHistory.map((pause) => (
                <div
                  key={pause.id}
                  className={`p-4 rounded-lg border-2 ${
                    isActivePause(pause) ? 'border-orange-500 bg-orange-50' : 'border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-semibold text-gray-900">
                        {new Date(pause.start_date).toLocaleDateString()} - {new Date(pause.end_date).toLocaleDateString()}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">{pause.reason}</div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(pause.status)}`}>
                      {pause.status.toUpperCase()}
                    </span>
                  </div>
                  {isActivePause(pause) && (
                    <div className="mt-2 text-sm font-medium text-orange-600">
                      Currently Active
                    </div>
                  )}
                  {pause.status === 'pending' && (
                    <button
                      onClick={async () => {
                        await supabase.from('pause_requests').delete().eq('id', pause.id);
                        loadPauseHistory();
                      }}
                      className="mt-3 text-xs text-red-600 hover:text-red-800 font-semibold underline"
                    >
                      Cancel Request
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
