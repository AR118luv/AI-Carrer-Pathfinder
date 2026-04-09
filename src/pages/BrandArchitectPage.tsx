import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  User, 
  Copy, 
  Check, 
  ArrowRight, 
  Zap, 
  MessageSquare,
  Layout,
  Star,
  Camera,
  Layers
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { toast } from '../components/ui/Toast';

interface Role {
  id: string;
  role_name: string;
  category: string;
}

interface BrandSuite {
  headline: string;
  summary: string;
  experience_bullets: string[];
  tips: string[];
}

const BrandArchitectPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [roles, setRoles] = useState<Role[]>([]);
  const [targetRole, setTargetRole] = useState(searchParams.get('target') || '');
  const [experience, setExperience] = useState('');
  const [tone, setTone] = useState('Professional');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BrandSuite | null>(null);
  const [activeTab, setActiveTab] = useState<'headline' | 'summary' | 'experience'>('headline');
  const [copied, setCopied] = useState<string | null>(null);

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
    }
  };

  const handleGenerate = async () => {
    if (!targetRole || !experience) {
      toast.error('Please provide your experience and target role');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/brand-architect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          current_experience: experience, 
          target_role: targetRole,
          tone: tone
        })
      });
      
      const data = await res.json();
      setResult(data);
      toast.success('Professional brand transformation complete!');
    } catch (err) {
      toast.error('Failed to architect your brand');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-600 font-bold text-sm mb-4 border border-indigo-100 italic">
          <Sparkles className="w-4 h-4" />
          The Art of the Pivot
        </div>
        <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">
          AI <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Brand Architect</span>
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Translate your past into their future. We rewrite your professional story to bridge the gap between where you've been and where you're going.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-8 items-start">
        {/* Left Aspect: The Input Studio */}
        <div className="space-y-6 sticky top-8">
          <Card className="p-8 border-0 shadow-2xl bg-white relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500" />
            
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                  <User className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-slate-900">Brand Context</h3>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Current Background / Pitch</label>
                <textarea 
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="Paste your current LinkedIn summary or list your top achievements..."
                  className="w-full h-40 px-6 py-4 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-indigo-500 focus:bg-white focus:ring-0 text-slate-600 font-medium transition-all resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Target Role</label>
                  <select 
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full h-14 px-4 rounded-xl bg-slate-50 border-2 border-slate-100 focus:border-indigo-500 focus:bg-white text-slate-700 font-bold appearance-none cursor-pointer"
                  >
                    <option value="">Choose Goal...</option>
                    {roles.map(r => <option key={r.id} value={r.role_name}>{r.role_name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Brand Tone</label>
                  <select 
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full h-14 px-4 rounded-xl bg-slate-50 border-2 border-slate-100 focus:border-indigo-500 focus:bg-white text-slate-700 font-bold appearance-none cursor-pointer"
                  >
                    <option value="Professional">Professional</option>
                    <option value="Bold">Bold / Disruptive</option>
                    <option value="Creative">Creative Narrative</option>
                  </select>
                </div>
              </div>

              <Button 
                onClick={handleGenerate}
                disabled={loading}
                className="w-full h-16 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-lg font-black shadow-xl shadow-indigo-100 group"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Architecting Profile...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Generate My Brand Suite
                    <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  </span>
                )}
              </Button>
            </div>
          </Card>

          {/* Quick Tips Card */}
          <Card className="p-6 bg-slate-900 text-white border-0">
             <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-white/10 rounded-lg text-indigo-400">
                  <Camera className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm uppercase tracking-widest text-slate-300">Photo Advisor</h4>
             </div>
             <p className="text-sm text-slate-400 leading-relaxed italic border-l-2 border-indigo-500 pl-4 py-1">
                "For a {targetRole || 'new'} role, prioritize a high-contrast headshot with 
                {targetRole?.includes('Engineer') ? ' neutral background and modern attire.' : ' warm lighting and a confident, approachable posture.'}"
             </p>
          </Card>
        </div>

        {/* Right Aspect: The Transformation Suit */}
        <div className="space-y-6 min-h-[600px]">
          {!result && !loading ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 border-4 border-dashed border-slate-100 rounded-[3rem] bg-slate-50/50">
              <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-300 mb-6">
                <Layout className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-black text-slate-300">Your Future Brand Awaits</h3>
              <p className="text-slate-400 max-w-sm mt-2">Enter your background to see your professional story reimagined for your goal role.</p>
            </div>
          ) : result && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700">
              {/* Magic Mirror Comparison */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 opacity-50 flex items-center gap-3 grayscale">
                  <div className="w-8 h-8 rounded-full bg-slate-300" />
                  <div className="space-y-1 overflow-hidden">
                    <p className="text-[10px] font-black uppercase text-slate-500 tracking-tighter">Current Profile</p>
                    <p className="text-[11px] font-bold text-slate-400 truncate">Traditional Resume Verbiage...</p>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center gap-3 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-1 opacity-20 text-indigo-500">
                     <Star className="w-12 h-12 fill-current" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-indigo-600 shadow-lg shadow-indigo-200" />
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-indigo-500 tracking-tighter">Architected Brand</p>
                    <p className="text-[11px] font-bold text-indigo-800">Bridging {targetRole} Vision</p>
                  </div>
                </div>
              </div>

              {/* Transformation Suite Card */}
              <Card className="p-0 border-0 shadow-2xl overflow-hidden bg-white">
                 {/* Tabs Nav */}
                 <div className="flex border-b border-slate-100 bg-slate-50/50">
                    {[
                      { id: 'headline', label: 'Headline', icon: Zap },
                      { id: 'summary', label: 'About Summary', icon: MessageSquare },
                      { id: 'experience', label: 'Skill Match', icon: Layers },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as 'headline' | 'summary' | 'experience')}
                        className={`flex-1 flex items-center justify-center gap-2 py-5 text-sm font-black uppercase tracking-widest transition-all ${
                          activeTab === tab.id 
                            ? 'bg-white text-indigo-600 border-b-4 border-indigo-600' 
                            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100/50'
                        }`}
                      >
                        <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-indigo-600' : 'text-slate-300'}`} />
                        {tab.label}
                      </button>
                    ))}
                 </div>

                 {/* Tab Content */}
                 <div className="p-8">
                    {activeTab === 'headline' && (
                      <div className="space-y-6">
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">LinkedIn Optimization</h4>
                          <button 
                            onClick={() => copyToClipboard(result.headline, 'h')}
                            className="p-2 hover:bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors"
                          >
                            {copied === 'h' ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                          </button>
                        </div>
                        <div className="p-8 rounded-[2rem] bg-indigo-50 border-2 border-indigo-100 relative">
                           <div className="absolute top-4 right-4 animate-pulse">
                              <Sparkles className="w-6 h-6 text-indigo-300" />
                           </div>
                           <p className="text-2xl font-black text-indigo-900 leading-tight">
                              {result.headline}
                           </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 px-2">
                          <Check className="w-4 h-4 text-emerald-500" />
                          Contains SEO keywords for {targetRole} search priority
                        </div>
                      </div>
                    )}

                    {activeTab === 'summary' && (
                      <div className="space-y-6">
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">The Career Bridge Narrative</h4>
                          <button 
                            onClick={() => copyToClipboard(result.summary, 's')}
                            className="p-2 hover:bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors"
                          >
                            {copied === 's' ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                          </button>
                        </div>
                        <div className="p-8 rounded-[2rem] bg-slate-50 border-2 border-slate-100">
                           <p className="text-slate-600 font-medium leading-[1.8] whitespace-pre-wrap">
                              {result.summary}
                           </p>
                        </div>
                      </div>
                    )}

                    {activeTab === 'experience' && (
                      <div className="space-y-6">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Experience Translator (Translated Bullets)</h4>
                        <div className="space-y-4">
                           {result.experience_bullets.map((bullet, idx) => (
                             <div key={idx} className="group relative">
                                <Card className="p-6 transition-all hover:shadow-lg border-2 border-slate-50 hover:border-indigo-100 hover:bg-indigo-50/20">
                                   <div className="flex gap-4">
                                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-black text-xs flex-shrink-0">
                                        {idx + 1}
                                      </div>
                                      <p className="text-slate-700 font-bold leading-relaxed">{bullet}</p>
                                      <button 
                                        onClick={() => copyToClipboard(bullet, `b${idx}`)}
                                        className="opacity-0 group-hover:opacity-100 p-2 hover:bg-white text-slate-400 hover:text-indigo-600 rounded-lg transition-all flex-shrink-0 self-start"
                                      >
                                        {copied === `b${idx}` ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                                      </button>
                                   </div>
                                </Card>
                             </div>
                           ))}
                        </div>
                      </div>
                    )}
                 </div>

                 {/* Tips Footer */}
                 <div className="bg-indigo-600 p-8 text-white">
                    <h5 className="text-xs font-black uppercase tracking-[0.2em] text-indigo-200 mb-4">Architect's Action Tips</h5>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                       {result.tips.map((tip, idx) => (
                         <div key={idx} className="flex gap-3 text-sm font-bold leading-snug">
                            <div className="p-1 bg-indigo-500 rounded-md h-fit">
                               <ArrowRight className="w-3 h-3 text-white" />
                            </div>
                            {tip}
                         </div>
                       ))}
                    </div>
                 </div>
              </Card>

              {/* Pivot Simulator Cross-Link */}
              <div className="flex justify-center pt-8">
                <Button 
                  onClick={() => navigate('/pivot-simulator')}
                  className="bg-white text-slate-900 border-2 border-slate-100 hover:border-indigo-600 px-8 rounded-2xl font-black transition-all"
                >
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Adjust My Transformation Map
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BrandArchitectPage;
