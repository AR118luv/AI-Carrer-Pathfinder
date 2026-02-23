import React from 'react';
import { CheckCircle, AlertCircle, TrendingUp, Target } from 'lucide-react';
import Card from '../ui/Card';

interface StrengthsWeaknessesProps {
  strengths: string[];
  weaknesses: string[];
}

const StrengthsWeaknesses: React.FC<StrengthsWeaknessesProps> = ({ strengths, weaknesses }) => {
  return (
    <div className="grid lg:grid-cols-2 gap-8">
      {/* Strengths */}
      <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
        <div className="flex items-center mb-6">
          <div className="p-2 bg-emerald-100 rounded-lg mr-3">
            <CheckCircle className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Your Strengths</h3>
            <p className="text-gray-600">Skills and experiences that match the job requirements</p>
          </div>
        </div>

        <div className="space-y-3">
          {strengths.map((strength, index) => (
            <div
              key={index}
              className="flex items-center p-3 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors duration-200"
            >
              <CheckCircle className="w-5 h-5 text-emerald-500 mr-3 flex-shrink-0" />
              <span className="text-gray-900 font-medium">{strength}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-emerald-50 rounded-lg">
          <div className="flex items-center mb-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 mr-2" />
            <span className="text-sm font-medium text-emerald-800">Leverage These Strengths</span>
          </div>
          <p className="text-sm text-emerald-700">
            Highlight these matching skills prominently in your application. Consider providing specific examples and quantified achievements for each.
          </p>
        </div>
      </Card>

      {/* Weaknesses */}
      <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
        <div className="flex items-center mb-6">
          <div className="p-2 bg-orange-100 rounded-lg mr-3">
            <AlertCircle className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Areas to Improve</h3>
            <p className="text-gray-600">Skills or experiences you may need to develop</p>
          </div>
        </div>

        <div className="space-y-3">
          {weaknesses.map((weakness, index) => (
            <div
              key={index}
              className="flex items-center p-3 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors duration-200"
            >
              <AlertCircle className="w-5 h-5 text-orange-500 mr-3 flex-shrink-0" />
              <span className="text-gray-900 font-medium">{weakness}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-orange-50 rounded-lg">
          <div className="flex items-center mb-2">
            <Target className="w-4 h-4 text-orange-600 mr-2" />
            <span className="text-sm font-medium text-orange-800">Development Opportunities</span>
          </div>
          <p className="text-sm text-orange-700">
            Focus on these areas to strengthen your candidacy. Check the Learning Roadmap tab for specific resources and action items.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default StrengthsWeaknesses;