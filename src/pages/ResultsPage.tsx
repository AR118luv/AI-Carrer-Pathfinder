import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Share2, Target, TrendingUp, BookOpen, AlertCircle, MessageSquare, Zap } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SkillMatchGauge from '../components/results/SkillMatchGauge';
import StrengthsWeaknesses from '../components/results/StrengthsWeaknesses';
import AdaptiveRoadmap from '../components/results/AdaptiveRoadmap';
import ResumeInsights from '../components/results/ResumeInsights';
import MockInterview from '../components/results/MockInterview';
interface AnalysisData {
  skillMatchScore: number;
  sectionScores: Record<string, number>;
  jobTitle: string;
  company: string;
  createdAt: string;
  strengths: string[];
  weaknesses: string[];
  roadmap: Array<{ phase: string; focus: string; duration: string }>;
  resumeInsights: Array<{ section: string; score: number; feedback: string }>;
  resumeScore: number;
}

const ResultsPage = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);

  const fetchAnalysisData = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/analysis/${id}`);
      if (response.ok) {
        const apiData = await response.json();
        setAnalysisData({
          skillMatchScore: apiData.skill_match_score,
          sectionScores: apiData.sectionScores || apiData.section_scores || {},
          jobTitle: apiData.job_title,
          company: apiData.company,
          createdAt: apiData.created_at,
          strengths: apiData.resume_skills || [],
          weaknesses: apiData.missing_skills || [],
          roadmap: apiData.roadmap || [],
          resumeInsights: apiData.resume_insights || [],
          resumeScore: apiData.resumeScore || 0,
        });
        setLoading(false);
        return;
      }
    } catch (err) {
      console.log('Backend API error for id:', id, err);
    }

    const storedData = localStorage.getItem(`analysis_${id}`) || localStorage.getItem(`analysis_db_${id}`);
    if (storedData) {
      const data = JSON.parse(storedData);
      setAnalysisData({
        skillMatchScore: data.skillMatchScore || data.skill_match_score,
        sectionScores: data.sectionScores || data.section_scores || {},
        jobTitle: data.jobTitle || data.job_title,
        company: data.company,
        createdAt: data.created_at || new Date().toISOString(),
        strengths: data.strengths || data.resume_skills || [],
        weaknesses: data.weaknesses || data.missing_skills || [],
        roadmap: data.roadmap || [],
        resumeInsights: data.resumeInsights || data.resume_insights || [],
        resumeScore: data.resumeScore || data.resume_score || 0,
      });
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    fetchAnalysisData();
  }, [id, fetchAnalysisData]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Target },
    { id: 'strengths', label: 'Analysis', icon: TrendingUp },
    { id: 'roadmap', label: 'Roadmap', icon: BookOpen },
    { id: 'insights', label: 'Resume Tips', icon: AlertCircle },
    { id: 'interview', label: 'Mock Interview', icon: MessageSquare },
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
          <div className="border-b border-gray-200 bg-white rounded-t-xl overflow-x-auto">
            <nav className="flex space-x-8 px-6 min-w-max">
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
                <SkillMatchGauge 
                  score={analysisData.skillMatchScore} 
                  sectionScores={analysisData.sectionScores}
                  onViewRoadmap={() => {
                    setActiveTab('roadmap');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onViewInsights={() => {
                    setActiveTab('insights');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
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
                  <div className="mt-8">
                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                      onClick={() => setActiveTab('interview')}
                    >
                      <Zap className="w-4 h-4 mr-2 fill-white" />
                      Try Mock Interview
                    </Button>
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
            <AdaptiveRoadmap 
              roadmap={analysisData.roadmap || []} 
              resumeSkills={analysisData.strengths || []}
              analysisId={id}
            />
          )}

          {activeTab === 'insights' && (
            <ResumeInsights 
              insights={analysisData.resumeInsights || []} 
              score={analysisData.resumeScore || 0}
            />
          )}

          {activeTab === 'interview' && (
            <div className="max-w-4xl mx-auto py-4">
              <MockInterview 
                jobTitle={analysisData.jobTitle} 
                missingSkills={analysisData.weaknesses || []} 
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
