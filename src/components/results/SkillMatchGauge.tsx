import React from 'react';
import { TrendingUp, Target, Award } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface SkillMatchGaugeProps {
  score: number;
  sectionScores?: {
    experience: number;
    education: number;
    skills: number;
    formatting: number;
  };
  onViewRoadmap?: () => void;
  onViewInsights?: () => void;
}

const SkillMatchGauge: React.FC<SkillMatchGaugeProps> = ({ 
  score, 
  sectionScores = { experience: 85, education: 92, skills: 78, formatting: 88 }, 
  onViewRoadmap, 
  onViewInsights 
}) => {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreGradient = (score: number) => {
    if (score >= 80) return 'from-emerald-500 to-emerald-600';
    if (score >= 60) return 'from-yellow-500 to-yellow-600';
    return 'from-red-500 to-red-600';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent Match';
    if (score >= 80) return 'Strong Match';
    if (score >= 70) return 'Good Match';
    if (score >= 60) return 'Fair Match';
    return 'Needs Improvement';
  };

  const getScoreDescription = (score: number) => {
    if (score >= 80) return 'Your profile aligns exceptionally well with this role. You have most of the required skills and experience.';
    if (score >= 60) return 'Your profile shows good potential for this role. Focus on addressing key skill gaps to improve your chances.';
    return 'This role may be challenging for your current profile. Consider developing core skills before applying.';
  };

  // Calculate circumference for the circular progress
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const sections = [
    { label: 'Experience', score: sectionScores.experience, color: 'blue', icon: TrendingUp },
    { label: 'Education', score: sectionScores.education, color: 'emerald', icon: Award },
    { label: 'Skills', score: sectionScores.skills, color: 'orange', icon: Target },
    { label: 'Format', score: sectionScores.formatting, color: 'purple', icon: Target },
  ];

  return (
    <Card className="p-8 border-0 bg-white/80 backdrop-blur-sm shadow-xl">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">AI Career Fit Analysis</h2>
        <p className="text-gray-600">Deep semantic analysis of your profile against the job requirements</p>
      </div>

      <div className="flex flex-col lg:flex-row items-center justify-center gap-12">
        {/* Circular Gauge */}
        <div className="relative">
          <svg className="transform -rotate-90 w-64 h-64">
            {/* Background circle */}
            <circle
              cx="128"
              cy="128"
              r={radius}
              stroke="currentColor"
              strokeWidth="12"
              fill="transparent"
              className="text-gray-100"
            />
            
            {/* Progress circle */}
            <circle
              cx="128"
              cy="128"
              r={radius}
              stroke="url(#match_gradient)"
              strokeWidth="12"
              fill="transparent"
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
            
            {/* Gradient definition */}
            <defs>
              <linearGradient id="match_gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444'} />
                <stop offset="100%" stopColor={score >= 80 ? '#059669' : score >= 60 ? '#d97706' : '#dc2626'} />
              </linearGradient>
            </defs>
          </svg>
          
          {/* Score in center */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className={`text-6xl font-black ${getScoreColor(score)} tracking-tighter`}>
                {score}<span className="text-2xl">%</span>
              </div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                {getScoreLabel(score)}
              </div>
            </div>
          </div>
        </div>

        {/* Score Details */}
        <div className="flex-1 space-y-6 w-full">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 rounded-md text-xs font-bold uppercase transition-colors ${
                score >= 80 ? 'bg-emerald-100 text-emerald-700' : 
                score >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
              }`}>
                {getScoreLabel(score)}
              </span>
            </div>
            <p className="text-gray-600 leading-relaxed text-sm">
              {getScoreDescription(score)}
            </p>
          </div>

          {/* Detailed Section Breakdown */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Section Breakdown</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {sections.map((section) => (
                <div key={section.label} className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold">
                    <span className="text-gray-600 flex items-center gap-1.5">
                      <section.icon className={`w-3.5 h-3.5 text-${section.color}-500`} />
                      {section.label}
                    </span>
                    <span className={`text-${section.color}-600`}>{section.score}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-${section.color}-500 transition-all duration-1000 ease-out rounded-full`}
                      style={{ width: `${section.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200" onClick={onViewRoadmap}>
              Optimize Learning Path
            </Button>
            <Button variant="outline" className="flex-1 border-gray-200" onClick={onViewInsights}>
              Refine Resume
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default SkillMatchGauge;
