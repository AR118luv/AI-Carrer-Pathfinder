import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, ExternalLink, Clock, Star, PlayCircle, FileText, Award,
         CheckCircle, Lock, ChevronDown, ChevronUp, Zap, RefreshCw } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface Resource {
  title: string;
  type: 'Course' | 'Project' | 'Book' | 'Certification' | 'Article' | 'Video';
  provider: string;
  url: string;
  duration: string;
}

interface RoadmapItem {
  skill: string;
  priority: 'High' | 'Medium' | 'Low';
  timeframe: string;
  resources: Resource[];
  dependencies: string[];
}

type NodeStatus = 'known' | 'ready' | 'locked' | 'in-progress';

interface AdaptiveRoadmapProps {
  roadmap: RoadmapItem[];
  resumeSkills?: string[];
  analysisId?: string;
}

const STORAGE_KEY = (id?: string) => `roadmap_status_${id ?? 'default'}`;

const AdaptiveRoadmap: React.FC<AdaptiveRoadmapProps> = ({ roadmap, resumeSkills = [], analysisId }) => {
  const [statuses, setStatuses] = useState<Record<string, NodeStatus>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // Initialise statuses from localStorage + resume skills
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY(analysisId));
    const base: Record<string, NodeStatus> = stored ? JSON.parse(stored) : {};

    // Pre-mark skills already present in resume as 'known'
    const resumeNorm = resumeSkills.map(s => s.toLowerCase());

    const init: Record<string, NodeStatus> = {};
    roadmap.forEach(item => {
      const key = item.skill.toLowerCase();
      if (base[key]) {
        init[key] = base[key];
      } else if (resumeNorm.includes(key)) {
        init[key] = 'known';
      } else {
        init[key] = 'ready'; // will be recalculated
      }
    });

    setStatuses(recomputeStatuses(init, roadmap));
  }, [analysisId, roadmap, resumeSkills]);

  // Recompute locked/ready based on dependencies
  const recomputeStatuses = useCallback(
    (current: Record<string, NodeStatus>, items: RoadmapItem[]) => {
      const next = { ...current };
      items.forEach(item => {
        const key = item.skill.toLowerCase();
        if (next[key] === 'known') return; // already done
        const depsKnown = item.dependencies.every(dep => {
          const depKey = dep.toLowerCase();
          return next[depKey] === 'known' ||
            resumeSkills.map(s => s.toLowerCase()).includes(depKey);
        });
        next[key] = depsKnown ? (next[key] === 'in-progress' ? 'in-progress' : 'ready') : 'locked';
      });
      return next;
    },
    [resumeSkills]
  );

  const toggleKnown = (skill: string) => {
    const key = skill.toLowerCase();
    setStatuses(prev => {
      const updated = { ...prev };
      updated[key] = prev[key] === 'known' ? 'ready' : 'known';
      const recomputed = recomputeStatuses(updated, roadmap);
      localStorage.setItem(STORAGE_KEY(analysisId), JSON.stringify(recomputed));
      return recomputed;
    });
  };

  const toggleExpanded = (skill: string) => {
    setExpanded(prev => ({ ...prev, [skill]: !prev[skill] }));
  };

  const totalKnown = Object.values(statuses).filter(s => s === 'known').length;
  const totalNodes = roadmap?.length ?? 0;

  if (!roadmap || roadmap.length === 0) {
    return (
      <Card className="p-12 text-center border-0 bg-white/80 backdrop-blur-sm">
        <div className="animate-pulse flex flex-col items-center">
          <BookOpen className="w-12 h-12 text-gray-200 mb-4" />
          <p className="text-gray-500 font-medium tracking-tight">Recalculating adaptive roadmap...</p>
        </div>
      </Card>
    );
  }

  const getPriorityColor = (p: string) => {
    if (p === 'High')   return 'bg-rose-100 text-rose-700 border-rose-200';
    if (p === 'Medium') return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  };

  const getStatusStyle = (status: NodeStatus) => {
    switch (status) {
      case 'known':       return 'border-emerald-300 bg-emerald-50/60';
      case 'in-progress': return 'border-blue-300 bg-blue-50/60';
      case 'locked':      return 'border-gray-200 bg-gray-50/60 opacity-60';
      default:            return 'border-violet-200 bg-white';
    }
  };

  const getStatusBadge = (status: NodeStatus) => {
    switch (status) {
      case 'known':       return <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full"><CheckCircle className="w-3 h-3" /> Known</span>;
      case 'in-progress': return <span className="flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full"><RefreshCw className="w-3 h-3" /> In Progress</span>;
      case 'locked':      return <span className="flex items-center gap-1 text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"><Lock className="w-3 h-3" /> Locked</span>;
      default:            return <span className="flex items-center gap-1 text-xs font-semibold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full"><Zap className="w-3 h-3" /> Ready</span>;
    }
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'Course': return PlayCircle;
      case 'Project': return FileText;
      case 'Book': return BookOpen;
      case 'Certification': return Award;
      default: return BookOpen;
    }
  };

  const getResourceColor = (type: string) => {
    switch (type) {
      case 'Course': return 'bg-blue-100 text-blue-600';
      case 'Project': return 'bg-emerald-100 text-emerald-600';
      case 'Book': return 'bg-purple-100 text-purple-600';
      case 'Certification': return 'bg-orange-100 text-orange-600';
      case 'Video': return 'bg-red-100 text-red-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <div className="p-2 bg-violet-100 rounded-lg mr-3">
              <BookOpen className="w-6 h-6 text-violet-600" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">Adaptive Learning Roadmap</h3>
              <p className="text-gray-500 text-sm">Mark skills you already know to unlock the next steps</p>
            </div>
          </div>
          {/* Progress pill */}
          <div className="hidden md:flex flex-col items-end">
            <div className="text-sm font-bold text-gray-700">{totalKnown}/{totalNodes} completed</div>
            <div className="w-36 h-2 bg-gray-100 rounded-full mt-1 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full transition-all duration-700"
                style={{ width: `${totalNodes ? (totalKnown / totalNodes) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {roadmap.map((item, index) => {
            const key = item.skill.toLowerCase();
            const status = statuses[key] ?? 'ready';
            const isExpanded = expanded[item.skill] ?? (status !== 'known');
            const isLocked = status === 'locked';

            return (
              <div
                key={index}
                className={`rounded-xl border-2 transition-all duration-300 ${getStatusStyle(status)}`}
              >
                {/* Card Header Row */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Step number */}
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      status === 'known' ? 'bg-emerald-500 text-white' :
                      status === 'locked' ? 'bg-gray-300 text-gray-500' :
                      'bg-violet-600 text-white'
                    }`}>
                      {status === 'known' ? <CheckCircle className="w-4 h-4" /> :
                       status === 'locked' ? <Lock className="w-4 h-4" /> :
                       index + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className={`text-base font-bold ${isLocked ? 'text-gray-400' : 'text-gray-900'}`}>
                          {item.skill}
                        </h4>
                        {getStatusBadge(status)}
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${getPriorityColor(item.priority)}`}>
                          {item.priority}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1">
                        <span className="flex items-center text-xs text-gray-500">
                          <Clock className="w-3 h-3 mr-1" />
                          {item.timeframe}
                        </span>
                        {item.dependencies.length > 0 && (
                          <span className="text-xs text-gray-400">
                            Requires: {item.dependencies.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    {/* Mark Known toggle */}
                    <button
                      onClick={() => !isLocked && toggleKnown(item.skill)}
                      disabled={isLocked}
                      title={isLocked ? 'Complete prerequisites first' : status === 'known' ? 'Mark as not known' : 'Mark as known'}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                        isLocked ? 'bg-gray-100 text-gray-300 cursor-not-allowed' :
                        status === 'known'
                          ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                          : 'bg-white border border-gray-200 text-gray-600 hover:border-emerald-400 hover:text-emerald-600'
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      {status === 'known' ? 'Known ✓' : 'Mark Known'}
                    </button>
                    {/* Expand / collapse */}
                    {!isLocked && (
                      <button
                        onClick={() => toggleExpanded(item.skill)}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Resources panel */}
                {isExpanded && !isLocked && status !== 'known' && item.resources.length > 0 && (
                  <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-2">
                    {item.resources.map((res, ri) => {
                      const Icon = getResourceIcon(res.type);
                      return (
                        <div key={ri} className="flex items-center justify-between py-2 px-3 bg-white rounded-lg hover:bg-gray-50 transition-colors group">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`p-1.5 rounded-md flex-shrink-0 ${getResourceColor(res.type)}`}>
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-800 truncate">{res.title}</p>
                              <p className="text-xs text-gray-500">{res.provider} · {res.duration} · {res.type}</p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => res.url !== '#' && window.open(res.url, '_blank')}
                            className="ml-3 flex-shrink-0 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <ExternalLink className="w-3 h-3 mr-1" />
                            Open
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Collapsed "known" summary */}
                {status === 'known' && (
                  <div className="px-4 pb-3 text-xs text-emerald-600 font-medium">
                    ✓ This skill is marked as known — next dependent skills have been unlocked.
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-8 p-5 bg-gradient-to-br from-violet-50 to-indigo-50 rounded-xl border border-violet-200">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-gray-900 mb-0.5">Progress: {totalKnown} of {totalNodes} skills</h4>
              <p className="text-sm text-gray-500">Skills you mark as known unlock their dependent tracks automatically.</p>
            </div>
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-yellow-500" />
              <span className="text-sm font-semibold text-gray-700">
                Est. improvement: +{Math.max(5, (totalNodes - totalKnown) * 4)}%
              </span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AdaptiveRoadmap;
