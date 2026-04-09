import React, { useState, useEffect } from 'react';
import { Search, MapPin, Briefcase, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  description: string;
  posted: string;
  skills: string[];
  salaryBenchmark?: {
    bandLow: number;
    bandHigh: number;
    marketMedian: number;
    entryRange: number[];
    seniorRange: number[];
    category: string;
    source: string;
  };
}

const SalaryBandOverlay = ({ benchmark }: { benchmark?: Job['salaryBenchmark'] }) => {
  if (!benchmark) return null;
  
  const { bandLow: min, bandHigh: max, marketMedian: median, entryRange, seniorRange } = benchmark;
  
  // Calculate relative positions for visualization
  // We use a wider range (entry low to senior high) as the scale
  const scaleMin = entryRange[0];
  const scaleMax = seniorRange[1];
  const range = scaleMax - scaleMin;
  
  const getPos = (val: number) => Math.max(0, Math.min(100, ((val - scaleMin) / range) * 100));
  
  const medianPos = getPos(median);
  const bandStart = getPos(min);
  const bandEnd = getPos(max);
  
  return (
    <div className="mt-4 p-3 bg-blue-50/50 rounded-xl border border-blue-100/50 shadow-sm transition-all duration-300 hover:bg-blue-50">
      <div className="flex justify-between items-center mb-2">
        <span className="text-[10px] font-black text-blue-900/40 uppercase tracking-widest">Market Salary Benchmark</span>
        <span className="text-[10px] text-blue-600 font-bold bg-white px-2 py-0.5 rounded-full shadow-sm border border-blue-50">BLS 2024 Data</span>
      </div>
      
      <div className="relative h-1.5 bg-gray-200/50 rounded-full my-6">
        {/* Market Range (Light) */}
        <div 
          className="absolute top-0 h-full bg-blue-200 rounded-full opacity-20"
          style={{ left: '0%', right: '0%' }}
        />
        
        {/* Specific Band Range (Focused) */}
        <div 
          className="absolute top-0 h-full bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]"
          style={{ left: `${bandStart}%`, width: `${bandEnd - bandStart}%` }}
        />
        
        {/* Median Marker */}
        <div 
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-2 border-blue-600 z-20 rounded-full shadow-md"
          style={{ left: `${medianPos}%`, transform: 'translate(-50%, -50%)' }}
        >
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-black text-blue-600 whitespace-nowrap bg-white px-1.5 py-0.5 rounded shadow-sm border border-blue-50">
            MEDIAN
          </div>
        </div>
      </div>
      
      <div className="flex justify-between text-[10px] font-bold text-gray-400">
        <div className="flex flex-col">
          <span className="text-gray-900">${(min/1000).toFixed(0)}k</span>
          <span className="uppercase tracking-tighter opacity-50">Band Low</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-blue-700 font-black text-[11px]">${(median/1000).toFixed(0)}k</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-gray-900">${(max/1000).toFixed(0)}k</span>
          <span className="uppercase tracking-tighter opacity-50">Band High</span>
        </div>
      </div>
    </div>
  );
};

const JobSearchWidget = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:8000/api/v1/jobs/search?query=${query}&location=${location}`);
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs);
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobs();
  };

  const handleQuickAnalyze = (job: Job) => {
    // Store job details in sessionStorage to pre-fill the analysis page
    sessionStorage.setItem('prefill_job', JSON.stringify({
      title: job.title,
      company: job.company,
      description: job.description
    }));
    navigate('/analysis');
  };

  return (
    <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm shadow-xl overflow-hidden relative">
      <div className="absolute top-0 right-0 p-4 opacity-10">
        <Briefcase className="w-24 h-24 text-blue-600" />
      </div>
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-gray-900">Live Job Search</h3>
            <p className="text-sm text-gray-600">Find real-time opportunities to analyze</p>
          </div>
          <div className="flex items-center space-x-2 bg-blue-50 px-3 py-1 rounded-full">
            <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse"></span>
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Live</span>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Job title or keywords"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all duration-200"
            />
          </div>
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all duration-200"
            />
          </div>
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
            Search
          </Button>
        </form>

        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
          {loading ? (
            <div className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-500">Searching live database...</p>
            </div>
          ) : jobs.length > 0 ? (
            jobs.map((job) => (
              <div key={job.id} className="group p-4 bg-gray-50 rounded-xl hover:bg-white hover:shadow-md transition-all duration-300 border border-transparent hover:border-blue-100">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-200">{job.title}</h4>
                      <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">{job.posted}</span>
                    </div>
                    <div className="flex items-center space-x-3 text-sm text-gray-600 mb-2">
                      <span className="flex items-center"><Briefcase className="w-3 h-3 mr-1" /> {job.company}</span>
                      <span className="flex items-center"><MapPin className="w-3 h-3 mr-1" /> {job.location}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {job.skills.map(skill => (
                        <span key={skill} className="text-[11px] bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{skill}</span>
                      ))}
                    </div>
                    <SalaryBandOverlay benchmark={job.salaryBenchmark} />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right mr-3 hidden md:block">
                      <p className="text-sm font-bold text-gray-900">{job.salary}</p>
                      <p className="text-[10px] text-gray-500 uppercase font-medium">Salary Est.</p>
                    </div>
                    <Button 
                      onClick={() => handleQuickAnalyze(job)}
                      size="sm" 
                      className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 border-0"
                    >
                      <Zap className="w-3 h-3 mr-1" />
                      Analyze
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="py-12 text-center text-gray-500">
              <Search className="w-12 h-12 text-gray-200 mx-auto mb-4" />
              <p>No jobs found matching your criteria.</p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default JobSearchWidget;
