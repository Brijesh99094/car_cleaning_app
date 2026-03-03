import { useState, useEffect, useRef } from 'react';
import { supabase, Staff, Customer, ServiceRecord } from '../../lib/supabase';
import { ArrowLeft, Car, MapPin, CheckCircle, XCircle, Camera, Building2 } from 'lucide-react';

interface TaskListProps {
  staff: Staff;
  onBack: () => void;
  onUpdate: () => void;
}

interface CustomerWithRecord {
  customer: Customer;
  record?: ServiceRecord;
}

export default function TaskList({ staff, onBack, onUpdate }: TaskListProps) {
  const [tasks, setTasks] = useState<CustomerWithRecord[]>([]);
  const [selectedTask, setSelectedTask] = useState<CustomerWithRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, [staff]);

  const loadTasks = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: pausedCustomers } = await supabase
        .from('pause_requests')
        .select('customer_id')
        .eq('status', 'approved')
        .lte('start_date', today)
        .gte('end_date', today);

      const pausedIds = pausedCustomers?.map(p => p.customer_id) || [];

      const { data: customers } = await supabase
        .from('customers')
        .select('*')
        .eq('is_active', true)
        .eq('assigned_cleaner_id', staff.id)
        .order('building')
        .order('parking_number');

      if (customers) {
        const activeCustomers = customers.filter(c => !pausedIds.includes(c.id));

        const customerIds = activeCustomers.map(c => c.id);
        const { data: records } = await supabase
          .from('service_records')
          .select('*')
          .in('customer_id', customerIds)
          .eq('date', today);

        const tasksData: CustomerWithRecord[] = activeCustomers.map(customer => ({
          customer,
          record: records?.find(r => r.customer_id === customer.id),
        }));

        setTasks(tasksData);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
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
    if (!status || status === 'pending') return 'Pending';
    return status.replace('_', ' ').toUpperCase();
  };

  // Group tasks by building
  const buildingGroups = tasks.reduce((groups, task) => {
    const building = task.customer.building || 'No Building Assigned';
    if (!groups[building]) groups[building] = [];
    groups[building].push(task);
    return groups;
  }, {} as Record<string, CustomerWithRecord[]>);

  const sortedBuildings = Object.keys(buildingGroups).sort();

  const doneCount = tasks.filter(t => t.record && t.record.status !== 'pending').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100">
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center mb-4">
          <button onClick={onBack} className="p-2 hover:bg-white rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 ml-4">Daily Task List</h1>
        </div>

        {/* Summary bar */}
        {tasks.length > 0 && (
          <div className="bg-white rounded-xl shadow p-4 mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-blue-600" />
              <div>
                <span className="font-semibold text-gray-900">
                  {sortedBuildings.length} building{sortedBuildings.length !== 1 ? 's' : ''}
                </span>
                <span className="text-gray-400 mx-2">•</span>
                <span className="font-semibold text-gray-900">{tasks.length} car{tasks.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
            <div className="text-sm font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full">
              {doneCount}/{tasks.length} done
            </div>
          </div>
        )}

        {/* Tasks grouped by building */}
        {sortedBuildings.length === 0 ? (
          <div className="text-center py-12">
            <Car className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No tasks for today</p>
          </div>
        ) : (
          <div className="space-y-6">
            {sortedBuildings.map(building => {
              const buildingTasks = buildingGroups[building];
              const buildingDone = buildingTasks.filter(t => t.record && t.record.status !== 'pending').length;

              return (
                <div key={building}>
                  {/* Building header */}
                  <div className="flex items-center gap-2 mb-3 px-1">
                    <Building2 className="w-5 h-5 text-blue-600" />
                    <h2 className="font-bold text-gray-800">{building}</h2>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">
                      {buildingTasks.length} car{buildingTasks.length !== 1 ? 's' : ''}
                    </span>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold ml-auto">
                      {buildingDone}/{buildingTasks.length} done
                    </span>
                  </div>

                  {/* Task cards for this building */}
                  <div className="space-y-3">
                    {buildingTasks.map(({ customer, record }) => (
                      <button
                        key={customer.id}
                        onClick={() => setSelectedTask({ customer, record })}
                        className="w-full bg-white rounded-xl shadow-lg p-4 hover:shadow-xl transition text-left"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-1">
                              <Car className="w-5 h-5 text-gray-600 mr-2" />
                              <span className="font-bold text-lg text-gray-900">{customer.car_number}</span>
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <MapPin className="w-4 h-4 mr-1" />
                              <span>Flat {customer.flat_number} · Parking {customer.parking_number}</span>
                            </div>
                          </div>

                          <div className="flex items-center ml-3">
                            {record && record.status !== 'pending' ? (
                              ['cleaned', 'inside_clean', 'deep_clean'].includes(record.status) ? (
                                <CheckCircle className="w-8 h-8 text-green-600" />
                              ) : (
                                <XCircle className="w-8 h-8 text-red-600" />
                              )
                            ) : (
                              <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse" />
                            )}
                          </div>
                        </div>

                        <div className="mt-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${getStatusColor(record?.status)}`}>
                            {getStatusText(record?.status)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          staff={staff}
          onClose={() => {
            setSelectedTask(null);
            loadTasks();
            onUpdate();
          }}
        />
      )}
    </div>
  );
}

interface TaskDetailModalProps {
  task: CustomerWithRecord;
  staff: Staff;
  onClose: () => void;
}

function TaskDetailModal({ task, staff, onClose }: TaskDetailModalProps) {
  const [status, setStatus] = useState<'cleaned' | 'skipped' | 'inside_clean' | 'deep_clean'>('cleaned');
  const [skipReason, setSkipReason] = useState('');
  const [photoBefore, setPhotoBefore] = useState<File | null>(null);
  const [photoAfter, setPhotoAfter] = useState<File | null>(null);
  const [photoBeforePreview, setPhotoBeforePreview] = useState<string | null>(null);
  const [photoAfterPreview, setPhotoAfterPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const beforeRef = useRef<HTMLInputElement>(null);
  const afterRef = useRef<HTMLInputElement>(null);

  const handlePhotoChange = (
    file: File | null,
    setFile: (f: File | null) => void,
    setPreview: (p: string | null) => void
  ) => {
    if (!file) return;
    setFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const uploadPhoto = async (file: File, path: string): Promise<string> => {
    const { error } = await supabase.storage
      .from('service-photos')
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage.from('service-photos').getPublicUrl(path);
    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (status === 'skipped' && !skipReason) {
      setError('Please select a skip reason');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const today = new Date().toISOString().split('T')[0];
      let photoBeforeUrl: string | null = task.record?.photo_before_url || null;
      let photoAfterUrl: string | null = task.record?.photo_after_url || null;

      if (photoBefore) {
        photoBeforeUrl = await uploadPhoto(photoBefore, `${today}/${task.customer.id}-before`);
      }
      if (photoAfter) {
        photoAfterUrl = await uploadPhoto(photoAfter, `${today}/${task.customer.id}-after`);
      }

      const recordData = {
        customer_id: task.customer.id,
        cleaner_id: staff.id,
        date: today,
        status,
        skip_reason: status === 'skipped' ? skipReason : null,
        photo_before_url: photoBeforeUrl,
        photo_after_url: photoAfterUrl,
        synced_at: new Date().toISOString(),
      };

      if (task.record) {
        await supabase.from('service_records').update(recordData).eq('id', task.record.id);
      } else {
        await supabase.from('service_records').insert(recordData);
      }

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Update Service Status</h3>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 text-sm text-blue-600 font-medium mb-2">
            <Building2 className="w-4 h-4" />
            <span>{task.customer.building || 'No building'}</span>
          </div>
          <div className="text-sm text-gray-600 mb-1">Car Number</div>
          <div className="text-lg font-bold text-gray-900">{task.customer.car_number}</div>
          <div className="text-sm text-gray-600 mt-2">
            Flat {task.customer.flat_number} · Parking {task.customer.parking_number}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Service Status
            </label>
            <div className="space-y-2">
              <label className="flex items-center p-3 border-2 rounded-lg cursor-pointer hover:bg-green-50 transition">
                <input
                  type="radio"
                  value="cleaned"
                  checked={status === 'cleaned'}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-5 h-5 text-green-600"
                />
                <span className="ml-3 font-semibold text-gray-900">Cleaned</span>
              </label>

              <label className="flex items-center p-3 border-2 rounded-lg cursor-pointer hover:bg-blue-50 transition">
                <input
                  type="radio"
                  value="inside_clean"
                  checked={status === 'inside_clean'}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-5 h-5 text-blue-600"
                />
                <span className="ml-3 font-semibold text-gray-900">Inside Clean</span>
              </label>

              <label className="flex items-center p-3 border-2 rounded-lg cursor-pointer hover:bg-purple-50 transition">
                <input
                  type="radio"
                  value="deep_clean"
                  checked={status === 'deep_clean'}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-5 h-5 text-purple-600"
                />
                <span className="ml-3 font-semibold text-gray-900">Deep Clean</span>
              </label>

              <label className="flex items-center p-3 border-2 rounded-lg cursor-pointer hover:bg-red-50 transition">
                <input
                  type="radio"
                  value="skipped"
                  checked={status === 'skipped'}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-5 h-5 text-red-600"
                />
                <span className="ml-3 font-semibold text-gray-900">Skipped</span>
              </label>
            </div>
          </div>

          {status === 'skipped' && (
            <div>
              <label htmlFor="skipReason" className="block text-sm font-medium text-gray-700 mb-2">
                Skip Reason *
              </label>
              <select
                id="skipReason"
                value={skipReason}
                onChange={(e) => setSkipReason(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select a reason</option>
                <option value="Car not available">Car not available</option>
                <option value="Customer requested skip">Customer requested skip</option>
                <option value="Rain">Rain</option>
                <option value="Parking blocked">Parking blocked</option>
                <option value="Other">Other</option>
              </select>
            </div>
          )}

          {/* Photo capture — only show for non-skipped statuses */}
          {status !== 'skipped' && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Photos (optional)</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    ref={beforeRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handlePhotoChange(e.target.files?.[0] || null, setPhotoBefore, setPhotoBeforePreview)}
                  />
                  <button
                    type="button"
                    onClick={() => beforeRef.current?.click()}
                    className="w-full border-2 border-dashed border-gray-300 rounded-lg p-3 text-center hover:border-blue-400 transition"
                  >
                    {photoBeforePreview ? (
                      <img src={photoBeforePreview} alt="before" className="w-full h-20 object-cover rounded" />
                    ) : (
                      <>
                        <Camera className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                        <span className="text-xs text-gray-500">Before</span>
                      </>
                    )}
                  </button>
                </div>
                <div>
                  <input
                    ref={afterRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handlePhotoChange(e.target.files?.[0] || null, setPhotoAfter, setPhotoAfterPreview)}
                  />
                  <button
                    type="button"
                    onClick={() => afterRef.current?.click()}
                    className="w-full border-2 border-dashed border-gray-300 rounded-lg p-3 text-center hover:border-blue-400 transition"
                  >
                    {photoAfterPreview ? (
                      <img src={photoAfterPreview} alt="after" className="w-full h-20 object-cover rounded" />
                    ) : (
                      <>
                        <Camera className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                        <span className="text-xs text-gray-500">After</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="space-y-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update Status'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-200 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
