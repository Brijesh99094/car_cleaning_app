import { useState, useEffect } from 'react';
import { supabase, PauseRequest, Customer, User } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, CheckCircle, XCircle, Clock, Calendar } from 'lucide-react';

interface PauseApprovalsProps {
  onBack: () => void;
}

interface PauseRequestWithCustomer extends PauseRequest {
  customer: Customer & { user: User };
}

export default function PauseApprovals({ onBack }: PauseApprovalsProps) {
  const { profile } = useAuth();
  const [requests, setRequests] = useState<PauseRequestWithCustomer[]>([]);
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const { data } = await supabase
        .from('pause_requests')
        .select(`
          *,
          customer:customers!inner(
            *,
            user:users!inner(*)
          )
        `)
        .order('created_at', { ascending: false });

      if (data) setRequests(data as any);
    } catch (error) {
      console.error('Error loading pause requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: string, action: 'approved' | 'rejected') => {
    setActionLoading(id + action);
    try {
      await supabase
        .from('pause_requests')
        .update({ status: action, approved_by_admin: profile?.id })
        .eq('id', id);
      await loadRequests();
    } catch (error) {
      console.error('Error updating pause request:', error);
    } finally {
      setActionLoading(null);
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

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const filtered = filter === 'pending' ? requests.filter(r => r.status === 'pending') : requests;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center mb-6">
          <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 ml-4">Pause Approvals</h1>
          {pendingCount > 0 && (
            <span className="ml-3 bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              {pendingCount} pending
            </span>
          )}
        </div>

        <div className="flex space-x-2 mb-6">
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              filter === 'pending' ? 'bg-yellow-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              filter === 'all' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            All ({requests.length})
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              {filter === 'pending' ? 'No pending requests' : 'No pause requests yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((req) => (
              <div key={req.id} className="bg-white rounded-2xl shadow-lg p-6">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="font-bold text-gray-900 text-lg">{req.customer.user.name}</div>
                    <div className="text-sm text-gray-600">
                      Flat {req.customer.flat_number} · Car {req.customer.car_number}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(req.status)}`}>
                    {req.status.toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center text-sm text-gray-700 mb-2">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  {new Date(req.start_date).toLocaleDateString()} — {new Date(req.end_date).toLocaleDateString()}
                </div>

                <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3 mb-4">{req.reason}</p>

                <div className="text-xs text-gray-400 mb-4">
                  Submitted {new Date(req.created_at).toLocaleString()}
                </div>

                {req.status === 'pending' && (
                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleAction(req.id, 'approved')}
                      disabled={actionLoading !== null}
                      className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" />
                      {actionLoading === req.id + 'approved' ? 'Approving...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => handleAction(req.id, 'rejected')}
                      disabled={actionLoading !== null}
                      className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      {actionLoading === req.id + 'rejected' ? 'Rejecting...' : 'Reject'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
