import React from 'react';
import { TrendingUp, Target, Award } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface SkillMatchGaugeProps {
  score: number;
}

const SkillMatchGauge: React.FC<SkillMatchGaugeProps> = ({ score }) => {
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

  return (
    <Card className="p-8 border-0 bg-white/80 backdrop-blur-sm">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Skill Match Score</h2>
        <p className="text-gray-600">How well your profile matches this job opportunity</p>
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
              className="text-gray-200"
            />
            
            {/* Progress circle */}
            <circle
              cx="128"
              cy="128"
              r={radius}
              stroke="url(#gradient)"
              strokeWidth="12"
              fill="transparent"
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
            
            {/* Gradient definition */}
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" className={`${getScoreGradient(score).split(' ')[0].replace('from-', 'stop-')}`} />
                <stop offset="100%" className={`${getScoreGradient(score).split(' ')[1].replace('to-', 'stop-')}`} />
              </linearGradient>
            </defs>
          </svg>
          
          {/* Score in center */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className={`text-5xl font-bold ${getScoreColor(score)}`}>
                {score}%
              </div>
              <div className="text-sm text-gray-600 mt-1">
                {getScoreLabel(score)}
              </div>
            </div>
          </div>
        </div>

        {/* Score Details */}
        <div className="flex-1 space-y-6">
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">{getScoreLabel(score)}</h3>
            <p className="text-gray-600 leading-relaxed">
              {getScoreDescription(score)}
            </p>
          </div>

          {/* Score Breakdown */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
              <Target className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <div className="text-lg font-bold text-blue-600">85%</div>
              <div className="text-xs text-gray-600">Skills Match</div>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
              <div className="text-lg font-bold text-emerald-600">92%</div>
              <div className="text-xs text-gray-600">Experience</div>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg">
              <Award className="w-6 h-6 text-orange-600 mx-auto mb-2" />
              <div className="text-lg font-bold text-orange-600">78%</div>
              <div className="text-xs text-gray-600">Qualifications</div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button className="flex-1 bg-blue-600 hover:bg-blue-700">
              View Learning Path
            </Button>
            <Button variant="outline" className="flex-1">
              Improve Resume
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default SkillMatchGauge;
