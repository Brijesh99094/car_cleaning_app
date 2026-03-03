import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import ProfileSetup from './components/ProfileSetup';
import CustomerDashboard from './components/customer/CustomerDashboard';
import CleanerDashboard from './components/cleaner/CleanerDashboard';
import AdminDashboard from './components/admin/AdminDashboard';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [screen, setScreen] = useState<'login' | 'register'>('login');

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (screen === 'register') {
      return <Register onBack={() => setScreen('login')} />;
    }
    return <Login onRegister={() => setScreen('register')} />;
  }

  if (!profile) {
    return <ProfileSetup onComplete={() => window.location.reload()} />;
  }

  switch (profile.role) {
    case 'customer':
      return <CustomerDashboard />;
    case 'cleaner':
      return <CleanerDashboard />;
    case 'admin':
      return <AdminDashboard />;
    default:
      return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Invalid Role</h1>
            <p className="text-gray-600">Please contact support</p>
          </div>
        </div>
      );
  }
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
