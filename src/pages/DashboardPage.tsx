import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, TrendingUp, Clock, Target, BarChart3, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

interface DashboardStats {
  totalAnalyses: number;
  averageScore: number;
  recentAnalyses: any[];
  monthlyGrowth: number;
}

const DashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalAnalyses: 0,
    averageScore: 0,
    recentAnalyses: [],
    monthlyGrowth: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user) return;

    try {
      // Fetch user's analyses
      const { data: analyses, error } = await supabase
        .from('analysis_reports')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const totalAnalyses = analyses?.length || 0;
      const averageScore = analyses?.reduce((sum, analysis) => sum + (analysis.skill_match_score || 0), 0) / totalAnalyses || 0;
      const recentAnalyses = analyses?.slice(0, 5) || [];

      // Calculate monthly growth (mock data for demo)
      const monthlyGrowth = Math.floor(Math.random() * 20) + 5;

      setStats({
        totalAnalyses,
        averageScore: Math.round(averageScore),
        recentAnalyses,
        monthlyGrowth,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickStats = [
    {
      label: 'Total Analyses',
      value: stats.totalAnalyses,
      icon: FileText,
      color: 'from-blue-500 to-blue-600',
      change: '+12%',
    },
    {
      label: 'Average Score',
      value: `${stats.averageScore}%`,
      icon: Target,
      color: 'from-emerald-500 to-emerald-600',
      change: '+8%',
    },
    {
      label: 'This Month',
      value: stats.monthlyGrowth,
      icon: TrendingUp,
      color: 'from-orange-500 to-orange-600',
      change: '+15%',
    },
    {
      label: 'Skill Match',
      value: '94%',
      icon: BarChart3,
      color: 'from-purple-500 to-purple-600',
      change: '+5%',
    },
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back! 👋
          </h1>
          <p className="text-gray-600">
            Track your progress and continue building your career path.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <Link to="/analysis" className="flex-1">
              <Card className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer border-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">New Analysis</h3>
                    <p className="text-blue-100">Upload resume and analyze job fit</p>
                  </div>
                  <Plus className="w-8 h-8 text-white" />
                </div>
              </Card>
            </Link>
            <Link to="/history" className="flex-1">
              <Card className="p-6 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:from-emerald-600 hover:to-emerald-700 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer border-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">View History</h3>
                    <p className="text-emerald-100">Review past analyses and progress</p>
                  </div>
                  <Clock className="w-8 h-8 text-white" />
                </div>
              </Card>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {quickStats.map((stat, index) => (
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
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Recent Analyses</h3>
                <Link to="/history">
                  <Button variant="ghost" size="sm">
                    View All
                  </Button>
                </Link>
              </div>
              
              {stats.recentAnalyses.length > 0 ? (
                <div className="space-y-4">
                  {stats.recentAnalyses.map((analysis, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                          <FileText className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">{analysis.job_title || 'Job Analysis'}</h4>
                          <p className="text-sm text-gray-600">{new Date(analysis.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-blue-600">{analysis.skill_match_score}%</div>
                        <p className="text-xs text-gray-500">Match Score</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 mb-2">No analyses yet</h4>
                  <p className="text-gray-600 mb-6">Start by uploading your resume and analyzing job fit.</p>
                  <Link to="/analysis">
                    <Button className="bg-blue-600 hover:bg-blue-700">
                      Create First Analysis
                    </Button>
                  </Link>
                </div>
              )}
            </Card>
          </div>

          {/* Quick Tips */}
          <div>
            <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Career Tips</h3>
              <div className="space-y-4">
                {[
                  {
                    title: 'Update Your Skills',
                    description: 'Regular skill updates improve match accuracy',
                    icon: TrendingUp,
                  },
                  {
                    title: 'Analyze Different Roles',
                    description: 'Explore various positions to find your best fit',
                    icon: Target,
                  },
                  {
                    title: 'Follow Roadmaps',
                    description: 'Complete suggested learning paths for growth',
                    icon: Users,
                  },
                ].map((tip, index) => (
                  <div key={index} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <tip.icon className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{tip.title}</h4>
                      <p className="text-sm text-gray-600">{tip.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;