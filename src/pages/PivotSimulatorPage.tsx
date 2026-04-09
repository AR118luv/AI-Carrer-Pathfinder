import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Target, 
  Zap, 
  TrendingUp, 
  Calendar, 
  ChevronRight, 
  Layers,
  Sparkles,
  Clock,
  Briefcase
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { toast } from '../components/ui/Toast';

interface Role {
  id: string;
  role_name: string;
  category: string;
  salary_mid: number;
}

interface PivotResult {
  pivot_difficulty: number;
  timeline_months: { min: number; max: number };
  transferable_pct: number;
  skill_buckets: {
    transfers: string[];
    amplify: string[];
    new_acquire: string[];
  };
  salary_delta: {
    from_avg: number;
    to_avg: number;
    percent: number;
  };
  stepping_stones: Array<{
    role: string;
    difficulty: number;
    reason: string;
  }>;
  phase_plan: Array<{
    phase: string;
    focus: string;
    duration: string;
  }>;
}

const PivotSimulatorPage: React.FC = () => {
  const navigate = useNavigate();
  const [roles, setRoles] = useState<Role[]>([]);
  const [fromRole, setFromRole] = useState('');
  const [toRole, setToRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PivotResult | null>(null);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/v1/roles');
      const data = await res.json();
      setRoles(data.roles);
    } catch (error) {
      console.error('Failed to fetch roles:', error);
      toast.error('Could not load career profiles');
    }
  };

  const handleSimulate = async () => {
    if (!fromRole || !toRole) {
      toast.error('Please select both roles');
      return;
    }

    if (fromRole === toRole) {
      toast.error("You're already there!");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/pivot-simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from_role: fromRole, to_role: toRole })
      });
      
      if (!res.ok) throw new Error('Simulation failed');
      
      const data = await res.json();
      setResult(data);
      toast.success('Pivot transformation map generated!');
    } catch (err) {
      console.error('Simulation error:', err);
      toast.error('Failed to generate simulation');
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyColor = (score: number) => {
    if (score < 30) return 'text-emerald-500 bg-emerald-50 border-emerald-100';
    if (score < 60) return 'text-amber-500 bg-amber-50 border-amber-100';
    return 'text-rose-500 bg-rose-50 border-rose-100';
  };

  const getDifficultyRing = (score: number) => {
    if (score < 30) return 'stroke-emerald-500';
    if (score < 60) return 'stroke-amber-500';
    return 'stroke-rose-500';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
      {/* Header Section */}
      <div className="text-center mb-16">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-blue-600 font-bold text-sm mb-4 border border-blue-100">
          <Sparkles className="w-4 h-4" />
          Career Transformation Engine
        </div>
        <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">
          Career <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Pivot Simulator</span>
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto">
          Don't just match your resume. Map your entire journey from where you are to where you want to be.
        </p>
      </div>

      {/* Simulator Inputs */}
      <Card className="p-8 mb-12 border-0 shadow-xl bg-white/70 backdrop-blur-md relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full blur-3xl -mr-32 -mt-32 transition-transform duration-1000 group-hover:scale-110" />
        
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-8 relative z-10">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500 uppercase tracking-widest pl-1">Starting Role</label>
            <select 
              value={fromRole}
              onChange={(e) => setFromRole(e.target.value)}
              className="w-full h-16 px-6 rounded-2xl bg-white border-2 border-slate-100 focus:border-blue-500 focus:ring-0 text-lg font-bold text-slate-700 transition-all cursor-pointer hover:shadow-lg"
            >
              <option value="">Select current role...</option>
              {roles.map(r => <option key={r.id + 'from'} value={r.role_name}>{r.role_name}</option>)}
            </select>
          </div>

          <div className="flex justify-center">
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <ArrowRight className="w-6 h-6" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500 uppercase tracking-widest pl-1">Goal Role</label>
            <select 
              value={toRole}
              onChange={(e) => setToRole(e.target.value)}
              className="w-full h-16 px-6 rounded-2xl bg-white border-2 border-slate-100 focus:border-blue-500 focus:ring-0 text-lg font-bold text-slate-700 transition-all cursor-pointer hover:shadow-lg"
            >
              <option value="">Select target role...</option>
              {roles.map(r => <option key={r.id + 'to'} value={r.role_name}>{r.role_name}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <Button 
            onClick={handleSimulate}
            disabled={loading}
            className="h-16 px-12 rounded-2xl bg-slate-900 hover:bg-black text-lg font-black group"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Computing Transformation...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Simulate Pivot Journey
                <Zap className="w-5 h-5 text-yellow-400 group-hover:scale-125 transition-transform" />
              </span>
            )}
          </Button>
        </div>
      </Card>

      {/* Result View */}
      {result && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Difficulty Gauge */}
            <Card className="p-8 flex flex-col items-center justify-center text-center">
              <h3 className="text-lg font-black text-slate-900 mb-8 uppercase tracking-widest">Pivot Difficulty</h3>
              <div className="relative w-48 h-48">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="96"
                    cy="96"
                    r="88"
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="transparent"
                    className="text-slate-100"
                  />
                  <circle
                    cx="96"
                    cy="96"
                    r="88"
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={552.92}
                    strokeDashoffset={552.92 - (552.92 * result.pivot_difficulty) / 100}
                    className={`${getDifficultyRing(result.pivot_difficulty)} transition-all duration-1000 ease-out`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-5xl font-black text-slate-900">{result.pivot_difficulty}</span>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Score</span>
                </div>
              </div>
              <div className={`mt-8 px-4 py-2 rounded-xl border font-bold text-sm ${getDifficultyColor(result.pivot_difficulty)}`}>
                {result.pivot_difficulty < 30 ? 'Low Difficulty Pivot' : result.pivot_difficulty < 60 ? 'Moderate Skill Gap' : 'Significant Career Shift'}
              </div>
            </Card>

            {/* Pivot Context */}
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="p-6 bg-blue-600 text-white flex flex-col justify-between">
                <div>
                  <Calendar className="w-8 h-8 opacity-50 mb-4" />
                  <p className="text-blue-100 text-sm font-bold uppercase tracking-widest">Estimated Timeline</p>
                </div>
                <div className="mt-4">
                  <h4 className="text-4xl font-black tracking-tight">
                    {result.timeline_months.min}–{result.timeline_months.max} <span className="text-xl opacity-70">Months</span>
                  </h4>
                  <p className="text-sm text-blue-100 mt-2">Based on 10-15 hours/week of active learning</p>
                </div>
              </Card>

              <Card className="p-6 bg-emerald-600 text-white flex flex-col justify-between">
                <div>
                  <TrendingUp className="w-8 h-8 opacity-50 mb-4" />
                  <p className="text-emerald-100 text-sm font-bold uppercase tracking-widest">Potential ROI</p>
                </div>
                <div className="mt-4">
                  <h4 className="text-4xl font-black tracking-tight">
                    +{result.salary_delta.percent}% <span className="text-xl opacity-70">Salary</span>
                  </h4>
                  <p className="text-sm text-emerald-100 mt-2">Increase in median target role salary</p>
                </div>
              </Card>

              <Card className="p-6 flex flex-col justify-between border-2 border-slate-100 hover:border-blue-200 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Knowledge Base</p>
                    <p className="text-xl font-black text-slate-900">{result.transferable_pct}% Transferable</p>
                  </div>
                </div>
                <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${result.transferable_pct}%` }} />
                </div>
              </Card>

              <Card className="p-6 flex flex-col justify-between border-2 border-slate-100 hover:border-blue-200 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Investment</p>
                    <p className="text-xl font-black text-slate-900">High Growth</p>
                  </div>
                </div>
                <p className="text-sm text-slate-500 mt-2">Requires focused upskilling in {result.skill_buckets.new_acquire.length} core areas.</p>
              </Card>
            </div>
          </div>

          {/* Skill Transformation Plan */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Transferable Bucket */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-2">
                <Layers className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Transferable Skills</h3>
              </div>
              <Card className="p-6 border-t-4 border-t-emerald-500 min-h-[300px]">
                <div className="space-y-3">
                  {result.skill_buckets.transfers.map(s => (
                    <div key={s} className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {s}
                    </div>
                  ))}
                  {result.skill_buckets.transfers.length === 0 && <p className="text-slate-400 text-sm">No direct overlap detected.</p>}
                </div>
              </Card>
            </div>

            {/* Amplify Bucket */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Amplify (Deepen)</h3>
              </div>
              <Card className="p-6 border-t-4 border-t-amber-500 min-h-[300px]">
                <div className="space-y-3">
                  {result.skill_buckets.amplify.map(s => (
                    <div key={s} className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 text-amber-700 font-bold text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {s}
                    </div>
                  ))}
                  {result.skill_buckets.amplify.length === 0 && <p className="text-slate-400 text-sm italic">Focus entirely on foundation skills.</p>}
                </div>
              </Card>
            </div>

            {/* Acquire Bucket */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-2">
                <Briefcase className="w-4 h-4 text-rose-500" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">New to Acquire</h3>
              </div>
              <Card className="p-6 border-t-4 border-t-rose-500 min-h-[300px]">
                <div className="space-y-3">
                  {result.skill_buckets.new_acquire.map(s => (
                    <div key={s} className="flex items-center gap-3 p-3 rounded-xl bg-rose-50 text-rose-700 font-bold text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      {s}
                    </div>
                  ))}
                  {result.skill_buckets.new_acquire.length === 0 && <p className="text-slate-400 text-sm">Roles are highly similar.</p>}
                </div>
              </Card>
            </div>
          </div>

          {/* Stepping Stones */}
          <Card className="p-8 bg-slate-900 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-12 opacity-10">
              <Layers className="w-64 h-64" />
            </div>
            
            <div className="relative z-10">
              <h3 className="text-2xl font-black mb-2">Bridge Recommended</h3>
              <p className="text-slate-400 mb-8 max-w-xl">
                A direct jump is challenging. Consider these intermediate roles to build credibility and reduce the skill gap faster.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {result.stepping_stones.map(stone => (
                  <div key={stone.role} className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-black uppercase tracking-widest">
                        Intermediate Bridge
                      </span>
                      <div className="text-right">
                        <span className="text-2xl font-black">{stone.difficulty}</span>
                        <p className="text-[10px] text-slate-500 font-bold uppercase">Gap Score</p>
                      </div>
                    </div>
                    <h4 className="text-xl font-black mb-2 flex items-center gap-2">
                      {stone.role}
                      <ChevronRight className="w-5 h-5 text-blue-500 group-hover:translate-x-1 transition-transform" />
                    </h4>
                    <p className="text-sm text-slate-400 font-medium">{stone.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Phase Journey */}
          <div className="space-y-6">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest text-center">Transformation Phase Plan</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {result.phase_plan.map((phase) => (
                <div key={phase.phase} className="relative group">
                  <div className="p-6 rounded-3xl bg-white border-2 border-slate-100 group-hover:border-blue-500 transition-all duration-300">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-black mb-4 group-hover:bg-blue-600 group-hover:text-white transition-all">
                      {idx + 1}
                    </div>
                    <h4 className="text-xl font-black text-slate-900 mb-2">{phase.phase}</h4>
                    <p className="text-sm font-bold text-blue-600 mb-3">{phase.duration}</p>
                    <p className="text-sm text-slate-500 font-medium leading-relaxed">{phase.focus}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* New CTA: Brand Architect */}
          <div className="flex flex-col items-center py-12 border-t border-slate-100 mt-12">
            <div className="flex items-center gap-2 text-indigo-600 font-black text-sm uppercase tracking-widest mb-4">
              <Sparkles className="w-4 h-4" />
              Accelerate Your Transition
            </div>
            <h3 className="text-3xl font-black text-slate-900 mb-2 text-center">Ready to apply as a {toRole}?</h3>
            <p className="text-slate-500 mb-8 text-center max-w-xl">
              Use our AI Brand Architect to rewrite your LinkedIn headline and experience in the language of {toRole} recruiters.
            </p>
            <Button 
              onClick={() => navigate(`/brand-architect?target=${encodeURIComponent(toRole)}`)}
              className="h-16 px-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-xl shadow-indigo-100 flex items-center gap-3 group"
            >
              Architect My {toRole} Brand
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!result && !loading && (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
          <div className="p-6 rounded-3xl bg-slate-50 text-slate-300 border-2 border-dashed border-slate-200">
            <Target className="w-12 h-12" />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-400">Select roles to generate your career bridge</p>
            <p className="text-sm text-slate-300">Analyze the gap, salary delta, and timeline in seconds</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PivotSimulatorPage;
