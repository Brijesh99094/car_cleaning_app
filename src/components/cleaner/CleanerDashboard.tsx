import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, Staff, Customer, ServiceRecord } from '../../lib/supabase';
import { ClipboardList, Calendar, LogOut, CheckCircle } from 'lucide-react';
import TaskList from './TaskList';
import AttendanceView from './AttendanceView';

export default function CleanerDashboard() {
  const { profile, signOut } = useAuth();
  const [view, setView] = useState<'dashboard' | 'tasks' | 'attendance'>('dashboard');
  const [staff, setStaff] = useState<Staff | null>(null);
  const [todayStats, setTodayStats] = useState({ total: 0, completed: 0, pending: 0 });
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStaffData();
    markAttendance();
  }, [profile]);

  const loadStaffData = async () => {
    if (!profile) return;

    try {
      const { data: staffData } = await supabase
        .from('staff')
        .select('*')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (staffData) {
        setStaff(staffData);

        const today = new Date().toISOString().split('T')[0];
        const { data: attendanceData } = await supabase
          .from('attendance')
          .select('*')
          .eq('staff_id', staffData.id)
          .eq('date', today)
          .maybeSingle();

        setAttendanceMarked(!!attendanceData);

        const { data: assignedCustomers } = await supabase
          .from('customers')
          .select('id')
          .eq('is_active', true)
          .eq('assigned_cleaner_id', staffData.id);

        if (assignedCustomers) {
          const customerIds = assignedCustomers.map(c => c.id);

          const { data: todayRecords } = await supabase
            .from('service_records')
            .select('*')
            .in('customer_id', customerIds)
            .eq('date', today);

          const completed = todayRecords?.filter(r =>
            ['cleaned', 'skipped', 'inside_clean', 'deep_clean'].includes(r.status)
          ).length || 0;

          setTodayStats({
            total: assignedCustomers.length,
            completed,
            pending: assignedCustomers.length - completed,
          });
        }
      }
    } catch (error) {
      console.error('Error loading staff data:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAttendance = async () => {
    if (!profile) return;

    try {
      const { data: staffData } = await supabase
        .from('staff')
        .select('id')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (!staffData) return;

      const today = new Date().toISOString().split('T')[0];
      const { data: existing } = await supabase
        .from('attendance')
        .select('id')
        .eq('staff_id', staffData.id)
        .eq('date', today)
        .maybeSingle();

      if (!existing) {
        await supabase
          .from('attendance')
          .insert({
            staff_id: staffData.id,
            date: today,
            check_in_time: new Date().toISOString(),
            auto_marked: true,
          });
      }
    } catch (error) {
      console.error('Error marking attendance:', error);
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

  if (view === 'tasks' && staff) {
    return <TaskList staff={staff} onBack={() => setView('dashboard')} onUpdate={loadStaffData} />;
  }

  if (view === 'attendance' && staff) {
    return <AttendanceView staff={staff} onBack={() => setView('dashboard')} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100">
      <div className="max-w-4xl mx-auto p-4 pb-24">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome, {profile?.name}</h1>
            <p className="text-gray-600">Cleaner Dashboard</p>
          </div>
          <button
            onClick={signOut}
            className="p-2 text-gray-600 hover:text-red-600 transition"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>

        {attendanceMarked && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 flex items-center">
            <CheckCircle className="w-5 h-5 text-green-600 mr-3" />
            <div>
              <div className="font-semibold text-green-900">Attendance Marked</div>
              <div className="text-sm text-green-700">Your attendance for today has been recorded</div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Today's Progress</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{todayStats.total}</div>
              <div className="text-sm text-gray-600">Total Cars</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{todayStats.completed}</div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600">{todayStats.pending}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-600 transition-all duration-500"
                style={{ width: `${todayStats.total > 0 ? (todayStats.completed / todayStats.total) * 100 : 0}%` }}
              />
            </div>
            <div className="text-center text-sm text-gray-600 mt-2">
              {todayStats.total > 0 ? Math.round((todayStats.completed / todayStats.total) * 100) : 0}% Complete
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => setView('tasks')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
          >
            <ClipboardList className="w-10 h-10 text-blue-600 mb-3" />
            <div className="text-left">
              <div className="font-semibold text-gray-900 text-lg">Task List</div>
              <div className="text-sm text-gray-600">Update service status</div>
            </div>
          </button>

          <button
            onClick={() => setView('attendance')}
            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
          >
            <Calendar className="w-10 h-10 text-green-600 mb-3" />
            <div className="text-left">
              <div className="font-semibold text-gray-900 text-lg">Attendance</div>
              <div className="text-sm text-gray-600">View your attendance</div>
            </div>
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mt-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Tips</h2>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex items-start">
              <span className="text-green-600 mr-2">•</span>
              <span>Mark attendance is automatically recorded when you open the app</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-600 mr-2">•</span>
              <span>Always select a reason when marking a car as skipped</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-600 mr-2">•</span>
              <span>Your updates sync automatically when you're online</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
