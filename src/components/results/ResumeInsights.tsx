import React, { useState } from 'react';
import { Lightbulb, AlertTriangle, CheckCircle, Copy, Check } from 'lucide-react';
import { toast } from '../ui/Toast';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface ResumeInsight {
  type: 'improvement' | 'strength' | 'warning';
  title: string;
  description: string;
}

interface ResumeInsightsProps {
  insights: ResumeInsight[];
  score: number;
}

const ResumeInsights: React.FC<ResumeInsightsProps> = ({ insights, score }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast.success('Recommendation copied to clipboard!');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'improvement': return AlertTriangle;
      case 'strength': return CheckCircle;
      case 'warning': return AlertTriangle;
      default: return Lightbulb;
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'improvement': return 'border-orange-200 bg-orange-50';
      case 'strength': return 'border-emerald-200 bg-emerald-50';
      case 'warning': return 'border-red-200 bg-red-50';
      default: return 'border-blue-200 bg-blue-50';
    }
  };

  const getInsightIconColor = (type: string) => {
    switch (type) {
      case 'improvement': return 'text-orange-600';
      case 'strength': return 'text-emerald-600';
      case 'warning': return 'text-red-600';
      default: return 'text-blue-600';
    }
  };

  return (
    <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <div className="p-2 bg-blue-100 rounded-lg mr-3">
            <Lightbulb className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Resume Insights</h3>
            <p className="text-gray-600">AI-powered recommendations to improve your resume</p>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-bold ${score >= 80 ? 'text-emerald-600' : score >= 60 ? 'text-orange-600' : 'text-red-600'}`}>
            {score}/100
          </div>
          <div className="text-xs text-gray-500 uppercase font-semibold">Resume Score</div>
        </div>
      </div>

      <div className="space-y-4">
        {insights.map((insight, index) => {
          const IconComponent = getInsightIcon(insight.type);
          return (
            <div
              key={index}
              className={`p-4 rounded-lg border-2 ${getInsightColor(insight.type)} hover:shadow-sm transition-all duration-200 group`}
            >
              <div className="flex items-start justify-between space-x-3">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <IconComponent className={`w-5 h-5 ${getInsightIconColor(insight.type)}`} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-1">{insight.title}</h4>
                    <p className="text-gray-700 text-sm leading-relaxed">{insight.description}</p>
                  </div>
                </div>
                {insight.type === 'improvement' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    onClick={() => handleCopy(insight.description, index)}
                  >
                    {copiedIndex === index ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-gray-400" />
                    )}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Stats */}
      <div className="mt-8 grid grid-cols-3 gap-4">
        <div className="text-center p-4 bg-emerald-50 rounded-lg">
          <div className="text-lg font-bold text-emerald-600">
            {insights.filter(i => i.type === 'strength').length}
          </div>
          <div className="text-xs text-gray-600">Strengths</div>
        </div>
        <div className="text-center p-4 bg-orange-50 rounded-lg">
          <div className="text-lg font-bold text-orange-600">
            {insights.filter(i => i.type === 'improvement').length}
          </div>
          <div className="text-xs text-gray-600">Improvements</div>
        </div>
        <div className="text-center p-4 bg-blue-50 rounded-lg">
          <div className="text-lg font-bold text-blue-600">
            {insights.length}
          </div>
          <div className="text-xs text-gray-600">Total Insights</div>
        </div>
      </div>

      {/* Action Tips */}
      <div className="mt-6 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
        <h4 className="font-semibold text-gray-900 mb-2">💡 Pro Tips</h4>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• Use action verbs to start bullet points (e.g., "Developed," "Implemented," "Led")</li>
          <li>• Quantify achievements with numbers and percentages when possible</li>
          <li>• Tailor your resume for each job application</li>
          <li>• Keep your resume to 1-2 pages for optimal readability</li>
        </ul>
      </div>
    </Card>
  );
};

export default ResumeInsights;