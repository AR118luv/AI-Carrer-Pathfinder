import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  History, Calendar, Briefcase, 
  Search, Trash2, TrendingUp, Target 
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SkillRadarChart from '../components/history/SkillRadarChart';
import ProgressTimeline from '../components/history/ProgressTimeline';
import { toast } from '../components/ui/Toast';

interface AnalysisHistory {
  id: string;
  job_title: string;
  company: string;
  skillMatchScore: number;
  resumeScore: number;
  resume_skills: string[];
  missing_skills: string[];
  sectionScores: Record<string, number>;
  created_at: string;
}

const HistoryPage = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<AnalysisHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchHistory = useCallback(async () => {
    if (!user?.email) return;

    try {
      const response = await fetch(`http://localhost:8000/api/v1/users/trend?email=${user?.email}`);
      if (response.ok) {
        const data = await response.json();
        setHistory(data.trend || []);
      }
    } catch {
      toast.error('Failed to architect your brand');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.email) {
      fetchHistory();
    }
  }, [user, fetchHistory]);

  const filteredHistory = history.filter(item => 
    item.job_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.company.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  // Aggregate data for Radar Chart (latest analysis)
  const latest = history[history.length - 1] as any;
  const scores = latest?.sectionScores || {};
  
  const radarData = [
    { label: 'Technical', value: latest?.skillMatchScore || 0 },
    { label: 'Soft Skills', value: scores.Skills || 70 },
    { label: 'Experience', value: scores.Experience || latest?.resume_score || 0 },
    { label: 'Education', value: scores.Education || 75 },
    { label: 'Formatting', value: scores.Format || 80 },
    { label: 'Market Fit', value: latest?.skillMatchScore ? Math.min(100, latest.skillMatchScore + 10) : 0 },
  ];

  // Data for Progress Timeline
  const timelineData = history.map(h => ({
    date: h.created_at,
    score: h.skillMatchScore,
    label: h.job_title
  }));

  const deleteAnalysis = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this analysis?')) return;
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center gap-3">
          <History className="w-8 h-8 text-indigo-600" />
          <h1 className="text-3xl font-bold text-gray-900">Career Journey Analytics</h1>
        </div>

        {history.length > 0 ? (
          <div className="grid lg:grid-cols-3 gap-8 mb-12">
            <Card className="lg:col-span-2 p-6 border-0 bg-white/80 backdrop-blur-sm shadow-xl overflow-hidden">
               <div className="w-full flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Progress Timeline</h3>
                  <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Skill Match Evolution</p>
                </div>
                {history.length > 1 && (
                  <div className="text-right">
                    <span className="text-emerald-600 text-sm font-bold flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      +{history[history.length-1].skillMatchScore - history[0].skillMatchScore}% Improvement
                    </span>
                  </div>
                )}
               </div>
               <div className="flex justify-center">
                 <ProgressTimeline data={timelineData} width={700} height={180} />
               </div>
            </Card>

            <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm shadow-xl flex flex-col items-center">
              <div className="w-full mb-6">
                <h3 className="text-lg font-bold text-gray-900">Latest Coverage</h3>
                <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">6-Dimensional Analysis</p>
              </div>
              <SkillRadarChart data={radarData} size={250} />
            </Card>
          </div>
        ) : (
          <Card className="p-12 text-center mb-12 border-dashed border-2 border-slate-200">
            <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Analysis Data Yet</h3>
            <p className="text-gray-500 mb-6">Start your first analysis to see your career journey visualizations.</p>
            <Link to="/analysis">
              <Button className="bg-indigo-600 text-white">Start First Analysis</Button>
            </Link>
          </Card>
        )}

        {/* History List */}
        <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-gray-900">Recent Reports</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Filter by title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="space-y-4">
          {filteredHistory.map((item: AnalysisHistory) => (
            <div 
              key={item.id}
              className="group p-4 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md hover:border-indigo-100 transition-all duration-300"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl flex-shrink-0 ${
                    item.skillMatchScore >= 80 ? 'bg-emerald-100' : 'bg-amber-100'
                  }`}>
                    <Briefcase className={`w-6 h-6 ${
                      item.skillMatchScore >= 80 ? 'text-emerald-600' : 'text-amber-600'
                    }`} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{item.job_title}</h4>
                    <p className="text-sm text-gray-500 font-medium">{item.company}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400 font-bold uppercase tracking-wider">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(item.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className={`text-3xl font-black ${
                      item.skillMatchScore >= 80 ? 'text-emerald-600' : 'text-amber-600'
                    }`}>
                      {item.skillMatchScore}%
                    </div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Match</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link to={`/results/${item.id}`}>
                      <Button variant="outline" size="sm" className="border-slate-200 text-slate-600 font-bold">Details</Button>
                    </Link>
                    <Button variant="ghost" size="sm" onClick={() => deleteAnalysis(item.id)} className="text-gray-300 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {filteredHistory.length === 0 && history.length > 0 && (
            <div className="text-center py-12 text-gray-500">
              No reports found for "{searchTerm}"
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HistoryPage;