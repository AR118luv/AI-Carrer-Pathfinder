import React from 'react';
import { BookOpen, ExternalLink, Clock, Star, PlayCircle, FileText, Award } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface Resource {
  title: string;
  type: 'Course' | 'Project' | 'Book' | 'Certification' | 'Article';
  provider: string;
  url: string;
  duration: string;
}

interface RoadmapItem {
  skill: string;
  priority: 'High' | 'Medium' | 'Low';
  timeframe: string;
  resources: Resource[];
}

interface LearningRoadmapProps {
  roadmap: RoadmapItem[];
}

const LearningRoadmap: React.FC<LearningRoadmapProps> = ({ roadmap }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-red-100 text-red-800 border-red-200';
      case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'Course': return PlayCircle;
      case 'Project': return FileText;
      case 'Book': return BookOpen;
      case 'Certification': return Award;
      case 'Article': return FileText;
      default: return BookOpen;
    }
  };

  const getResourceColor = (type: string) => {
    switch (type) {
      case 'Course': return 'bg-blue-100 text-blue-600';
      case 'Project': return 'bg-emerald-100 text-emerald-600';
      case 'Book': return 'bg-purple-100 text-purple-600';
      case 'Certification': return 'bg-orange-100 text-orange-600';
      case 'Article': return 'bg-gray-100 text-gray-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
        <div className="flex items-center mb-6">
          <div className="p-2 bg-blue-100 rounded-lg mr-3">
            <BookOpen className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Personalized Learning Roadmap</h3>
            <p className="text-gray-600">Step-by-step plan to bridge your skill gaps</p>
          </div>
        </div>

        <div className="space-y-8">
          {roadmap.map((item, index) => (
            <div key={index} className="relative">
              {/* Roadmap Item Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-gray-900">{item.skill}</h4>
                    <div className="flex items-center space-x-3 mt-1">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getPriorityColor(item.priority)}`}>
                        {item.priority} Priority
                      </span>
                      <div className="flex items-center text-sm text-gray-600">
                        <Clock className="w-4 h-4 mr-1" />
                        {item.timeframe}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Resources */}
              <div className="ml-12 space-y-3">
                {item.resources.map((resource, resourceIndex) => {
                  const ResourceIcon = getResourceIcon(resource.type);
                  return (
                    <div
                      key={resourceIndex}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${getResourceColor(resource.type)}`}>
                          <ResourceIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h5 className="font-semibold text-gray-900">{resource.title}</h5>
                          <div className="flex items-center space-x-4 text-sm text-gray-600">
                            <span>{resource.provider}</span>
                            <span>•</span>
                            <span>{resource.duration}</span>
                            <span>•</span>
                            <span className="capitalize">{resource.type}</span>
                          </div>
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => resource.url !== '#' && window.open(resource.url, '_blank')}
                      >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        View
                      </Button>
                    </div>
                  );
                })}
              </div>

              {/* Connector Line */}
              {index < roadmap.length - 1 && (
                <div className="absolute left-4 top-16 w-0.5 h-8 bg-gray-300"></div>
              )}
            </div>
          ))}
        </div>

        {/* Action Footer */}
        <div className="mt-8 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">Ready to start learning?</h4>
              <p className="text-sm text-gray-600">Follow this roadmap to significantly improve your job match score.</p>
            </div>
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-yellow-500" />
              <span className="text-sm font-medium text-gray-900">Estimated improvement: +15-25%</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LearningRoadmap;