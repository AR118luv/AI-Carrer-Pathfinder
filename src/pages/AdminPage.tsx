import React, { useState, useEffect } from 'react';
import { Users, BarChart3, Activity, TrendingUp, FileText, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

interface AdminStats {
  totalUsers: number;
  totalAnalyses: number;
  activeUsers: number;
  averageScore: number;
  recentUsers: any[];
  systemHealth: 'healthy' | 'warning' | 'error';
}

const AdminPage = () => {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalAnalyses: 0,
    activeUsers: 0,
    averageScore: 0,
    recentUsers: [],
    systemHealth: 'healthy',
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      // Fetch users count
      const { count: usersCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

      // Fetch analyses count
      const { count: analysesCount } = await supabase
        .from('analysis_reports')
        .select('*', { count: 'exact', head: true });

      // Fetch recent users
      const { data: recentUsers } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      // Mock additional stats for demo
      setStats({
        totalUsers: usersCount || 0,
        totalAnalyses: analysesCount || 0,
        activeUsers: Math.floor((usersCount || 0) * 0.7),
        averageScore: 78,
        recentUsers: recentUsers || [],
        systemHealth: 'healthy',
      });
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const overviewStats = [
    {
      label: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      change: '+12%',
    },
    {
      label: 'Total Analyses',
      value: stats.totalAnalyses,
      icon: FileText,
      color: 'from-emerald-500 to-emerald-600',
      change: '+23%',
    },
    {
      label: 'Active Users',
      value: stats.activeUsers,
      icon: Activity,
      color: 'from-orange-500 to-orange-600',
      change: '+8%',
    },
    {
      label: 'Avg Match Score',
      value: `${stats.averageScore}%`,
      icon: TrendingUp,
      color: 'from-purple-500 to-purple-600',
      change: '+5%',
    },
  ];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'system', label: 'System', icon: Activity },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Monitor platform performance and user activities</p>
        </div>

        {/* System Status */}
        <Card className="p-4 mb-8 border-0 bg-white/80 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg ${
                stats.systemHealth === 'healthy' ? 'bg-emerald-100' :
                stats.systemHealth === 'warning' ? 'bg-yellow-100' : 'bg-red-100'
              }`}>
                {stats.systemHealth === 'healthy' ? (
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                ) : (
                  <AlertCircle className={`w-5 h-5 ${
                    stats.systemHealth === 'warning' ? 'text-yellow-600' : 'text-red-600'
                  }`} />
                )}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">System Status</h3>
                <p className="text-sm text-gray-600">
                  All services operational • Last updated: {new Date().toLocaleTimeString()}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span>99.9% uptime</span>
            </div>
          </div>
        </Card>

        {/* Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200 bg-white rounded-t-xl">
            <nav className="flex space-x-8 px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 py-4 px-2 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {overviewStats.map((stat, index) => (
                <Card key={index} className="p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-0 bg-white/80 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 bg-gradient-to-br ${stat.color} rounded-xl`}>
                      <stat.icon className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-sm text-emerald-600 font-medium">{stat.change}</span>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</p>
                    <p className="text-gray-600 text-sm">{stat.label}</p>
                  </div>
                </Card>
              ))}
            </div>

            {/* Recent Activity */}
            <div className="grid lg:grid-cols-2 gap-8">
              <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recent User Activity</h3>
                <div className="space-y-3">
                  {stats.recentUsers.slice(0, 5).map((user, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                          <Users className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{user.full_name || 'New User'}</p>
                          <p className="text-sm text-gray-600">{new Date(user.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                        {user.role}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Platform Metrics</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Daily Active Users</span>
                    <span className="font-semibold text-blue-600">{Math.floor(stats.activeUsers * 0.3)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Analyses Today</span>
                    <span className="font-semibold text-emerald-600">{Math.floor(Math.random() * 50) + 20}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Average Session</span>
                    <span className="font-semibold text-orange-600">8.5 min</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Success Rate</span>
                    <span className="font-semibold text-purple-600">94.2%</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">User Management</h3>
              <Button size="sm">Export Users</Button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">User</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Role</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Joined</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Analyses</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentUsers.map((user, index) => (
                    <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-gray-900">{user.full_name || 'Unnamed User'}</p>
                          <p className="text-sm text-gray-600">{user.email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          user.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {Math.floor(Math.random() * 10)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === 'analytics' && (
          <div className="grid lg:grid-cols-2 gap-8">
            <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Usage Analytics</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <span className="text-gray-700">Most Analyzed Role</span>
                  <span className="font-semibold text-blue-600">Software Engineer</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                  <span className="text-gray-700">Peak Usage Time</span>
                  <span className="font-semibold text-emerald-600">2-4 PM EST</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <span className="text-gray-700">Average Analysis Time</span>
                  <span className="font-semibold text-orange-600">45 seconds</span>
                </div>
              </div>
            </Card>

            <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Performance Metrics</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <span className="text-gray-700">API Response Time</span>
                  <span className="font-semibold text-purple-600">245ms avg</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <span className="text-gray-700">Success Rate</span>
                  <span className="font-semibold text-green-600">99.2%</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <span className="text-gray-700">Error Rate</span>
                  <span className="font-semibold text-yellow-600">0.8%</span>
                </div>
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'system' && (
          <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-6">System Health</h3>
            
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-emerald-50 rounded-lg border border-emerald-200">
                <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
                <h4 className="font-semibold text-gray-900">Database</h4>
                <p className="text-sm text-emerald-600">Operational</p>
              </div>
              
              <div className="text-center p-6 bg-emerald-50 rounded-lg border border-emerald-200">
                <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
                <h4 className="font-semibold text-gray-900">API Services</h4>
                <p className="text-sm text-emerald-600">Healthy</p>
              </div>
              
              <div className="text-center p-6 bg-emerald-50 rounded-lg border border-emerald-200">
                <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
                <h4 className="font-semibold text-gray-900">AI Engine</h4>
                <p className="text-sm text-emerald-600">Active</p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AdminPage;