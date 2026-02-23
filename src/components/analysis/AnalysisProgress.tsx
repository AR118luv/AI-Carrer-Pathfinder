import React, { useState, useEffect } from 'react';
import { Brain, FileText, Search, Lightbulb, CheckCircle } from 'lucide-react';
import Card from '../ui/Card';

const AnalysisProgress = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  const steps = [
    {
      icon: FileText,
      title: 'Processing Resume',
      description: 'Extracting text and analyzing content structure',
    },
    {
      icon: Search,
      title: 'Analyzing Job Requirements',
      description: 'Understanding role requirements and skill demands',
    },
    {
      icon: Brain,
      title: 'AI Skill Matching',
      description: 'Computing semantic similarity and skill gaps',
    },
    {
      icon: Lightbulb,
      title: 'Generating Roadmap',
      description: 'Creating personalized learning recommendations',
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + 2;
        
        // Update current step based on progress
        const stepProgress = Math.floor(newProgress / 25);
        setCurrentStep(Math.min(stepProgress, steps.length - 1));
        
        if (newProgress >= 100) {
          clearInterval(interval);
          return 100;
        }
        
        return newProgress;
      });
    }, 60);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center py-8 px-4">
      <div className="max-w-2xl w-full">
        <Card className="p-8 text-center border-0 bg-white/80 backdrop-blur-sm shadow-xl">
          {/* Header */}
          <div className="mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-4 animate-pulse">
              <Brain className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              AI Analysis in Progress
            </h2>
            <p className="text-gray-600">
              Our advanced AI is analyzing your resume and job fit. This may take a few moments.
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-lg font-semibold text-gray-900">{progress}% Complete</p>
          </div>

          {/* Steps */}
          <div className="space-y-4">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`flex items-center p-4 rounded-lg transition-all duration-300 ${
                  index < currentStep
                    ? 'bg-emerald-50 border border-emerald-200'
                    : index === currentStep
                    ? 'bg-blue-50 border border-blue-200'
                    : 'bg-gray-50 border border-gray-200'
                }`}
              >
                <div className={`p-2 rounded-lg mr-4 ${
                  index < currentStep
                    ? 'bg-emerald-100'
                    : index === currentStep
                    ? 'bg-blue-100'
                    : 'bg-gray-100'
                }`}>
                  {index < currentStep ? (
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <step.icon className={`w-5 h-5 ${
                      index === currentStep ? 'text-blue-600' : 'text-gray-400'
                    }`} />
                  )}
                </div>
                <div className="text-left">
                  <h4 className={`font-semibold ${
                    index <= currentStep ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </h4>
                  <p className={`text-sm ${
                    index <= currentStep ? 'text-gray-600' : 'text-gray-400'
                  }`}>
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Estimated Time */}
          <div className="mt-8 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              ⏱️ Estimated completion time: 30-60 seconds
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AnalysisProgress;