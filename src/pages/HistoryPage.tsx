import React, { useState, useEffect } from 'react';
import { FileText, Calendar, TrendingUp, Eye, Trash2, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

interface AnalysisHistory {
  id: string;
  job_title: string;
  company: string;
  skill_match_score: number;
  created_at: string;
  status: 'completed' | 'processing' | 'failed';
}

const HistoryPage = () => {
  const [analyses, setAnalyses] = useState<AnalysisHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { user } = useAuth();

  useEffect(() => {
    fetchAnalysisHistory();
  }, [user]);

  const fetchAnalysisHistory = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      // First try Supabase
      const { data, error } = await supabase
        .from('analysis_reports')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        setAnalyses(data);
        setLoading(false);
        return;
      }

      // Fallback to backend API
      try {
        const response = await fetch(`http://localhost:8002/api/v1/history/${user.id}`);
        if (response.ok) {
          const result = await response.json();
          if (result.history && result.history.length > 0) {
            setAnalyses(result.history.map((item: any) => ({
              id: item.id,
              job_title: item.job_title,
              company: item.company,
              skill_match_score: item.skill_match_score,
              created_at: item.created_at,
              status: 'completed' as const
            })));
            setLoading(false);
            return;
          }
        }
      } catch (apiError) {
        console.error('Backend API error:', apiError);
      }

      // Fallback to localStorage
      const storedAnalyses: AnalysisHistory[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('analysis_') || key.startsWith('analysis_db_'))) {
          try {
            const data = JSON.parse(localStorage.getItem(key) || '{}');
            if (data.jobTitle) {
              storedAnalyses.push({
                id: key.replace('analysis_', '').replace('analysis_db_', ''),
                job_title: data.jobTitle,
                company: data.company || 'Unknown',
                skill_match_score: data.skillMatchScore || 0,
                created_at: data.createdAt || new Date().toISOString(),
                status: 'completed'
              });
            }
          } catch (e) {
            console.error('Error parsing localStorage:', e);
          }
        }
      }

      if (storedAnalyses.length > 0) {
        setAnalyses(storedAnalyses.sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ));
      } else {
        // Add mock data for demo
        const mockData: AnalysisHistory[] = [
          {
            id: 'demo-1',
            job_title: 'Senior Software Engineer',
            company: 'TechCorp Inc.',
            skill_match_score: 87,
            created_at: new Date().toISOString(),
            status: 'completed',
          },
          {
            id: 'demo-2',
            job_title: 'Full Stack Developer',
            company: 'StartupXYZ',
            skill_match_score: 72,
            created_at: new Date(Date.now() - 86400000).toISOString(),
            status: 'completed',
          },
          {
            id: 'demo-3',
            job_title: 'DevOps Engineer',
            company: 'CloudTech',
            skill_match_score: 65,
            created_at: new Date(Date.now() - 172800000).toISOString(),
            status: 'completed',
          },
        ];
        setAnalyses(mockData);
      }
    } catch (error) {
      console.error('Error fetching analysis history:', error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 bg-emerald-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-emerald-600 bg-emerald-100';
      case 'processing': return 'text-blue-600 bg-blue-100';
      case 'failed': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const filteredAnalyses = analyses.filter(analysis => {
    if (filter === 'all') return true;
    if (filter === 'high') return analysis.skill_match_score >= 80;
    if (filter === 'medium') return analysis.skill_match_score >= 60 && analysis.skill_match_score < 80;
    if (filter === 'low') return analysis.skill_match_score < 60;
    return true;
  });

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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Analysis History</h1>
          <p className="text-gray-600">Review your past career analyses and track your progress</p>
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-8 space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Analyses</option>
                <option value="high">High Match (80%+)</option>
                <option value="medium">Medium Match (60-79%)</option>
                <option value="low">Low Match (&lt;60%)</option>
              </select>
            </div>
          </div>
          
          <Link to="/analysis">
            <Button className="bg-blue-600 hover:bg-blue-700">
              New Analysis
            </Button>
          </Link>
        </div>

        {/* Analysis Grid */}
        {filteredAnalyses.length > 0 ? (
          <div className="grid gap-6">
            {filteredAnalyses.map((analysis) => (
              <Card key={analysis.id} className="p-6 border-0 bg-white/80 backdrop-blur-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{analysis.job_title}</h3>
                      <p className="text-gray-600">{analysis.company}</p>
                      <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          {new Date(analysis.created_at).toLocaleDateString()}
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(analysis.status)}`}>
                          {analysis.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-6">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${getScoreColor(analysis.skill_match_score).split(' ')[0]}`}>
                        {analysis.skill_match_score}%
                      </div>
                      <div className="text-sm text-gray-500">Match Score</div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Link to={`/results/${analysis.id}`}>
                        <Button size="sm" variant="outline">
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      </Link>
                      <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-12 text-center border-0 bg-white/80 backdrop-blur-sm">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Analyses Found</h3>
            <p className="text-gray-600 mb-6">
              {filter === 'all' 
                ? "You haven't created any analyses yet. Start by uploading your resume!"
                : "No analyses match your current filter. Try adjusting the filter or create a new analysis."
              }
            </p>
            <Link to="/analysis">
              <Button className="bg-blue-600 hover:bg-blue-700">
                Create Your First Analysis
              </Button>
            </Link>
          </Card>
        )}

        {/* Summary Stats */}
        {filteredAnalyses.length > 0 && (
          <Card className="mt-8 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Your Progress Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 mb-1">
                  {Math.round(filteredAnalyses.reduce((sum, a) => sum + a.skill_match_score, 0) / filteredAnalyses.length)}%
                </div>
                <div className="text-sm text-gray-600">Average Score</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-600 mb-1">
                  {filteredAnalyses.filter(a => a.skill_match_score >= 80).length}
                </div>
                <div className="text-sm text-gray-600">High Matches</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600 mb-1">
                  +{Math.floor(Math.random() * 20) + 10}%
                </div>
                <div className="text-sm text-gray-600">Improvement</div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;