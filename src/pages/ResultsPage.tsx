import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Share2, Target, TrendingUp, BookOpen, AlertCircle } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SkillMatchGauge from '../components/results/SkillMatchGauge';
import StrengthsWeaknesses from '../components/results/StrengthsWeaknesses';
import LearningRoadmap from '../components/results/LearningRoadmap';
import ResumeInsights from '../components/results/ResumeInsights';
import { supabase } from '../lib/supabase';

const ResultsPage = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [analysisData, setAnalysisData] = useState<any>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    fetchAnalysisData();
  }, [id]);

  const fetchAnalysisData = async () => {
    const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id ?? '');

    if (!isValidUUID) {
      const storedData = localStorage.getItem(`analysis_${id}`) || localStorage.getItem(`analysis_db_${id}`);
      if (storedData) {
        const data = JSON.parse(storedData);
        setAnalysisData({
          skillMatchScore: data.skillMatchScore,
          jobTitle: data.jobTitle,
          company: data.company,
          createdAt: new Date().toISOString(),
          strengths: data.strengths || [],
          weaknesses: data.weaknesses || [],
          roadmap: data.roadmap || [],
          resumeInsights: data.resumeInsights || [],
        });
      }
      setLoading(false);
      return;
    }

    try {
      const { data: dbData, error: dbError } = await supabase
        .from('analysis_reports')
        .select('*')
        .eq('id', id)
        .single();

      if (!dbError && dbData) {
        setAnalysisData({
          skillMatchScore: dbData.skill_match_score,
          jobTitle: dbData.job_title,
          company: dbData.company,
          createdAt: dbData.created_at,
          strengths: dbData.resume_skills || [],
          weaknesses: dbData.missing_skills || [],
          roadmap: dbData.roadmap || [],
          resumeInsights: dbData.resume_insights || [],
        });
        setLoading(false);
        return;
      }
    } catch (e) {
      console.log('Supabase error, trying backend API');
    }

    try {
      const response = await fetch(`http://localhost:8002/api/v1/analysis/${id}`);
      if (response.ok) {
        const apiData = await response.json();
        setAnalysisData({
          skillMatchScore: apiData.skill_match_score,
          jobTitle: apiData.job_title,
          company: apiData.company,
          createdAt: apiData.created_at,
          strengths: apiData.resume_skills || [],
          weaknesses: apiData.missing_skills || [],
          roadmap: apiData.roadmap || [],
          resumeInsights: apiData.resume_insights || [],
        });
        setLoading(false);
        return;
      }
    } catch (e) {
      console.log('Backend API error, trying localStorage');
    }

    const storedData = localStorage.getItem(`analysis_${id}`) || localStorage.getItem(`analysis_db_${id}`);
    if (storedData) {
      const data = JSON.parse(storedData);
      setAnalysisData({
        skillMatchScore: data.skillMatchScore,
        jobTitle: data.jobTitle,
        company: data.company,
        createdAt: new Date().toISOString(),
        strengths: data.strengths || [],
        weaknesses: data.weaknesses || [],
        roadmap: data.roadmap || [],
        resumeInsights: data.resumeInsights || [],
      });
    }
    setLoading(false);
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Target },
    { id: 'strengths', label: 'Analysis', icon: TrendingUp },
    { id: 'roadmap', label: 'Roadmap', icon: BookOpen },
    { id: 'insights', label: 'Resume Tips', icon: AlertCircle },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!analysisData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Analysis Not Found</h2>
          <p className="text-gray-600 mb-6">The requested analysis could not be found.</p>
          <Link to="/dashboard">
            <Button>Return to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard">
                <Button variant="ghost" className="p-2">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Analysis Results
                </h1>
                <p className="text-gray-600">
                  {analysisData.jobTitle} at {analysisData.company}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button variant="outline" size="sm">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>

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

        <div className="space-y-6">
          {activeTab === 'overview' && (
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <SkillMatchGauge score={analysisData.skillMatchScore} />
              </div>
              <div>
                <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Summary</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Overall Match</span>
                      <span className="font-semibold text-blue-600">{analysisData.skillMatchScore}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Strong Skills</span>
                      <span className="font-semibold text-emerald-600">{analysisData.strengths?.length || 0}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Skill Gaps</span>
                      <span className="font-semibold text-orange-600">{analysisData.weaknesses?.length || 0}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Learning Items</span>
                      <span className="font-semibold text-purple-600">{analysisData.roadmap?.length || 0}</span>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'strengths' && (
            <StrengthsWeaknesses
              strengths={analysisData.strengths || []}
              weaknesses={analysisData.weaknesses || []}
            />
          )}

          {activeTab === 'roadmap' && (
            <LearningRoadmap roadmap={analysisData.roadmap || []} />
          )}

          {activeTab === 'insights' && (
            <ResumeInsights insights={analysisData.resumeInsights || []} />
          )}
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
