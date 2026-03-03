import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Package } from '../lib/supabase';
import { UserCircle } from 'lucide-react';

interface ProfileSetupProps {
  onComplete: () => void;
}

export default function ProfileSetup({ onComplete }: ProfileSetupProps) {
  const { user, updateProfile } = useAuth();
  const [step, setStep] = useState<'role' | 'details'>('role');
  const [role, setRole] = useState<'customer' | 'cleaner' | 'admin'>('customer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [packages, setPackages] = useState<Package[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    building: '',
    flatNumber: '',
    carNumber: '',
    parkingNumber: '',
    packageId: '',
  });

  useEffect(() => {
    supabase.from('packages').select('*').eq('is_active', true).then(({ data }) => {
      if (data && data.length > 0) {
        setPackages(data);
        setFormData(prev => ({ ...prev, packageId: data[0].id }));
      }
    });
  }, []);

  const handleRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('details');
  };

  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setError('');
    setLoading(true);

    try {
      await updateProfile({
        id: user.id,
        name: formData.name,
        mobile: user.phone || null,
        role,
        is_active: true,
      });

      if (role === 'customer') {
        const { error: customerError } = await supabase
          .from('customers')
          .insert({
            user_id: user.id,
            building: formData.building,
            flat_number: formData.flatNumber,
            car_number: formData.carNumber,
            parking_number: formData.parkingNumber,
            package_id: formData.packageId,
          });

        if (customerError) throw customerError;
      } else if (role === 'cleaner') {
        const { error: staffError } = await supabase
          .from('staff')
          .insert({
            user_id: user.id,
            assigned_buildings: [],
          });

        if (staffError) throw staffError;
      }

      onComplete();
    } catch (err: any) {
      setError(err.message || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 p-4 rounded-full mb-4">
            <UserCircle className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Complete Profile</h1>
          <p className="text-gray-600 mt-2">Tell us about yourself</p>
        </div>

        {step === 'role' ? (
          <form onSubmit={handleRoleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-4">
                I am a:
              </label>
              <div className="space-y-3">
                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-blue-50 transition">
                  <input
                    type="radio"
                    name="role"
                    value="customer"
                    checked={role === 'customer'}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-5 h-5 text-blue-600"
                  />
                  <div className="ml-3">
                    <div className="font-semibold text-gray-900">Customer</div>
                    <div className="text-sm text-gray-600">I want car cleaning service</div>
                  </div>
                </label>

                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-blue-50 transition">
                  <input
                    type="radio"
                    name="role"
                    value="cleaner"
                    checked={role === 'cleaner'}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-5 h-5 text-blue-600"
                  />
                  <div className="ml-3">
                    <div className="font-semibold text-gray-900">Cleaner</div>
                    <div className="text-sm text-gray-600">I provide cleaning service</div>
                  </div>
                </label>

                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-blue-50 transition">
                  <input
                    type="radio"
                    name="role"
                    value="admin"
                    checked={role === 'admin'}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-5 h-5 text-blue-600"
                  />
                  <div className="ml-3">
                    <div className="font-semibold text-gray-900">Admin</div>
                    <div className="text-sm text-gray-600">I manage the service</div>
                  </div>
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Continue
            </button>
          </form>
        ) : (
          <form onSubmit={handleDetailsSubmit} className="space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {role === 'customer' && (
              <>
                <div>
                  <label htmlFor="building" className="block text-sm font-medium text-gray-700 mb-2">
                    Building / Tower Name
                  </label>
                  <input
                    id="building"
                    type="text"
                    value={formData.building}
                    onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                    placeholder="e.g. Tower A"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="flatNumber" className="block text-sm font-medium text-gray-700 mb-2">
                    Flat Number
                  </label>
                  <input
                    id="flatNumber"
                    type="text"
                    value={formData.flatNumber}
                    onChange={(e) => setFormData({ ...formData, flatNumber: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="carNumber" className="block text-sm font-medium text-gray-700 mb-2">
                    Car Number
                  </label>
                  <input
                    id="carNumber"
                    type="text"
                    value={formData.carNumber}
                    onChange={(e) => setFormData({ ...formData, carNumber: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="parkingNumber" className="block text-sm font-medium text-gray-700 mb-2">
                    Parking Number
                  </label>
                  <input
                    id="parkingNumber"
                    type="text"
                    value={formData.parkingNumber}
                    onChange={(e) => setFormData({ ...formData, parkingNumber: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="package" className="block text-sm font-medium text-gray-700 mb-2">
                    Select Package
                  </label>
                  <select
                    id="package"
                    value={formData.packageId}
                    onChange={(e) => setFormData({ ...formData, packageId: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} - ₹{pkg.price_monthly}/month
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
              >
                {loading ? 'Creating Profile...' : 'Complete Setup'}
              </button>

              <button
                type="button"
                onClick={() => setStep('role')}
                className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-200 transition"
              >
                Back
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
