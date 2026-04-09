import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Zap, CheckCircle } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import FileUpload from '../components/analysis/FileUpload';
import JobDescriptionInput from '../components/analysis/JobDescriptionInput';
import AnalysisProgress from '../components/analysis/AnalysisProgress';
import { useAuth } from '../contexts/AuthContext';

const AnalysisPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    const prefill = sessionStorage.getItem('prefill_job');
    if (prefill) {
      const { title, company, description } = JSON.parse(prefill);
      // We can also prepend the title and company to the JD for better context
      setJobDescription(`${title} at ${company}\n\n${description}`);
      sessionStorage.removeItem('prefill_job');
      setStep(2); // Jump to JD step if we have pre-fill
    }
  }, []);

  const handleFileUpload = (file: File) => {
    setResumeFile(file);
  };

  const handleJobDescriptionChange = (value: string) => {
    setJobDescription(value);
  };

  const handleAnalysis = async () => {
    if (!resumeFile || !jobDescription.trim()) return;

    setAnalyzing(true);
    
    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);
      formData.append('job_description', jobDescription);
      
      console.log('Sending analysis request...');
      const response = await fetch('http://localhost:8000/api/v1/analyze', {
        method: 'POST',
        body: formData,
      });
      
      console.log('Response status:', response.status);
      if (!response.ok) {
        throw new Error('Failed to analyze career kit');
      }
      
      const data = await response.json();
      console.log('Response data:', data);

      // Save analysis data to Local Backend (SQLite)
      try {
        const saveResponse = await fetch('http://localhost:8000/api/v1/save-analysis', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
            body: JSON.stringify({
              user_id: user?.email || 'anonymous',
              jobTitle: data.jobTitle,
              company: data.company,
              skillMatchScore: data.skillMatchScore,
              resumeScore: data.resumeScore,
              sectionScores: data.sectionScores,
              resume_skills: data.strengths,
              job_skills: data.strengths.concat(data.weaknesses),
              missing_skills: data.weaknesses,
              roadmap: data.roadmap,
              resumeInsights: data.resumeInsights,
            }),
        });

        if (saveResponse.ok) {
          const saveData = await saveResponse.json();
          console.log('Analysis saved to database:', saveData);
          localStorage.setItem(`analysis_db_${saveData.analysis_id}`, JSON.stringify(data));
          const resultId = saveData.analysis_id;
          navigate(`/results/${resultId}`, { replace: true });
        } else {
          throw new Error('Failed to save analysis to backend');
        }
      } catch (saveError) {
        console.error('Error saving analysis:', saveError);
        // Fallback to localStorage using the data's analysis_id
        localStorage.setItem(`analysis_${data.analysis_id}`, JSON.stringify(data));
        navigate(`/results/${data.analysis_id}`, { replace: true });
      }
    } catch (error) {
      console.error('Analysis error:', error);
      setError('Failed to analyze career kit. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const getWordCount = (text: string) => text.trim().split(/\s+/).filter(word => word.length > 0).length;
  const canProceed = resumeFile && getWordCount(jobDescription) >= 50;

  if (analyzing) {
    return <AnalysisProgress />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            AI Career Analysis
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Upload your resume and job description to get personalized insights and career recommendations.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            {[
              { step: 1, title: 'Upload Resume', icon: Upload },
              { step: 2, title: 'Job Description', icon: FileText },
              { step: 3, title: 'Analysis', icon: Zap },
            ].map((item, index) => (
              <div key={index} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                  step > item.step ? 'bg-emerald-500' : step === item.step ? 'bg-blue-500' : 'bg-gray-300'
                } text-white transition-all duration-300`}>
                  {step > item.step ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <item.icon className="w-5 h-5" />
                  )}
                </div>
                <span className={`ml-2 text-sm font-medium ${
                  step >= item.step ? 'text-gray-900' : 'text-gray-500'
                }`}>
                  {item.title}
                </span>
                {index < 2 && (
                  <div className={`w-8 h-0.5 mx-4 ${
                    step > item.step + 1 ? 'bg-emerald-500' : 'bg-gray-300'
                  } transition-all duration-300`}></div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Resume Upload */}
          <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm shadow-lg">
            <div className="flex items-center mb-4">
              <div className="p-2 bg-blue-100 rounded-lg mr-3">
                <Upload className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Upload Resume</h3>
            </div>
            <FileUpload
              onFileUpload={handleFileUpload}
              uploadedFile={resumeFile}
            />
            <div className="mt-4">
              <Button
                variant="outline"
                className="w-full border-blue-200 text-blue-600 hover:bg-blue-50"
                onClick={() => {
                  const sampleText = "John Doe\nSoftware Engineer\nEmail: john@example.com\nSkills: React, TypeScript, Node.js, Python, SQL\nExperience: 5 years at TechCorp building scalable web apps. Advanced JavaScript and cloud infrastructure.";
                  const blob = new Blob([sampleText], { type: 'text/plain' });
                  const file = new File([blob], "sample_resume.txt", { type: 'text/plain' });
                  setResumeFile(file);
                }}
              >
                <FileText className="w-4 h-4 mr-2" />
                Use Sample Resume
              </Button>
            </div>
          </Card>

          {/* Job Description */}
          <Card className="p-6 border-0 bg-white/80 backdrop-blur-sm shadow-lg">
            <div className="flex items-center mb-4">
              <div className="p-2 bg-emerald-100 rounded-lg mr-3">
                <FileText className="w-5 h-5 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Job Description</h3>
            </div>
            <JobDescriptionInput
              value={jobDescription}
              onChange={handleJobDescriptionChange}
            />
          </Card>
        </div>

        {/* Analysis Button */}
        <div className="mt-8 text-center">
          <Button
            onClick={handleAnalysis}
            disabled={!canProceed}
            size="lg"
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-12 py-4 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Zap className="w-5 h-5 mr-2" />
            Analyze Career Fit
          </Button>
          
          {!canProceed && (
            <p className="text-sm text-gray-500 mt-2">
              Please upload your resume and provide a job description (minimum 50 characters)
            </p>
          )}
          {error && (
            <p className="text-sm text-red-500 mt-2">
              {error}
            </p>
          )}
        </div>

        {/* Tips */}
        <Card className="mt-8 p-6 bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200">
          <h4 className="font-semibold text-gray-900 mb-3">💡 Tips for Better Analysis</h4>
          <ul className="text-sm text-gray-700 space-y-2">
            <li>• Use a recent, well-formatted resume (PDF or DOCX)</li>
            <li>• Include the complete job posting for accurate matching</li>
            <li>• Ensure your resume highlights relevant skills and experience</li>
            <li>• The more detailed the job description, the better the insights</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default AnalysisPage;