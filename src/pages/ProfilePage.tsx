import { useState, useEffect, useCallback } from 'react';
import { User, Save, Edit3, FileText, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { toast } from '../components/ui/Toast';

const ProfilePage = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
    target_role: '',
    bio: '',
    location: '',
    experience_level: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!user?.email) return;

    try {
      const response = await fetch(`http://localhost:8000/api/v1/profile?email=${user.email}`);
      if (!response.ok) {
        if (response.status === 404) {
          // If profile doesn't exist, use basic user info
          setProfile(prev => ({
            ...prev,
            full_name: user.fullName || '',
            email: user.email || '',
          }));
        } else {
          const data = await response.json();
          setProfile(data);
        }
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.email) {
      fetchProfile();
    }
  }, [user, fetchProfile]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user?.email) return;

    setSaving(true);
    try {
      const response = await fetch(`http://localhost:8000/api/v1/profile?email=${user.email}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: profile.full_name,
          target_role: profile.target_role,
          bio: profile.bio,
          location: profile.location,
          experience_level: profile.experience_level
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update profile');
      }

      toast.success('Profile updated successfully!');
      setEditing(false);
      // Refetch to sync state
      await fetchProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Profile Settings</h1>
          <p className="text-gray-600">Manage your account information and preferences</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Profile Card */}
          <Card className="lg:col-span-2 p-6 border-0 bg-white/80 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Personal Information</h3>
              <Button
                onClick={() => setEditing(!editing)}
                variant="outline"
                size="sm"
              >
                <Edit3 className="w-4 h-4 mr-1" />
                {editing ? 'Cancel' : 'Edit'}
              </Button>
            </div>

            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <Input
                  label="Full Name"
                  value={profile.full_name}
                  onChange={(e) => handleInputChange('full_name', e.target.value)}
                  disabled={!editing}
                  placeholder="Enter your full name"
                />
                <Input
                  label="Email Address"
                  value={profile.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  disabled={true}
                  placeholder="Email address"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <Input
                  label="Target Role"
                  value={profile.target_role}
                  onChange={(e) => handleInputChange('target_role', e.target.value)}
                  disabled={!editing}
                  placeholder="e.g., Software Engineer"
                />
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Experience Level
                  </label>
                  <select
                    value={profile.experience_level}
                    onChange={(e) => handleInputChange('experience_level', e.target.value)}
                    disabled={!editing}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 disabled:bg-gray-50"
                  >
                    <option value="">Select experience level</option>
                    <option value="entry">Entry Level (0-2 years)</option>
                    <option value="mid">Mid Level (3-5 years)</option>
                    <option value="senior">Senior Level (6-10 years)</option>
                    <option value="lead">Lead/Principal (10+ years)</option>
                  </select>
                </div>
              </div>

              <Input
                label="Location"
                value={profile.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                disabled={!editing}
                placeholder="City, State/Country"
              />

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Bio
                </label>
                <textarea
                  value={profile.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  disabled={!editing}
                  placeholder="Tell us about yourself and your career goals..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 disabled:bg-gray-50 resize-none"
                />
              </div>

              {editing && (
                <div className="flex justify-end space-x-3">
                  <Button
                    onClick={() => setEditing(false)}
                    variant="outline"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={(e) => handleSave(e)}
                    disabled={saving}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Save className="w-4 h-4 mr-1" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Account Summary */}
          <div className="space-y-6">
            <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Account Summary</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <User className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Member since</p>
                    <p className="font-medium text-gray-900">
                      {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active User'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <FileText className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Analyses completed</p>
                    <p className="font-medium text-gray-900">3 analyses</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <TrendingUp className="w-4 h-4 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Average score</p>
                    <p className="font-medium text-gray-900">75%</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 border-0 bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200">
              <h4 className="font-semibold text-gray-900 mb-3">🚀 Pro Tips</h4>
              <ul className="text-sm text-gray-700 space-y-2">
                <li>• Keep your target role updated for better job recommendations</li>
                <li>• Add a comprehensive bio to improve AI analysis accuracy</li>
                <li>• Regularly update your experience level as you grow</li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;