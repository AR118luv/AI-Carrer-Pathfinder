import React from 'react';
import { Briefcase, Sparkles } from 'lucide-react';

interface JobDescriptionInputProps {
  value: string;
  onChange: (value: string) => void;
}

const JobDescriptionInput: React.FC<JobDescriptionInputProps> = ({ value, onChange }) => {
  const wordCount = value.trim().split(/\s+/).filter(word => word.length > 0).length;
  const minWords = 50;
  const isValid = wordCount >= minWords;

  const sampleJobDescription = `Software Engineer - Full Stack
Company: TechCorp Inc.

We are seeking a talented Full Stack Software Engineer to join our growing team. The ideal candidate will have experience in both front-end and back-end development.

Required Skills:
• 3+ years of experience in JavaScript/TypeScript
• Proficiency in React.js and Node.js
• Experience with databases (PostgreSQL, MongoDB)
• Knowledge of cloud platforms (AWS, Azure, or GCP)
• Understanding of RESTful APIs and microservices
• Experience with version control (Git)

Preferred Qualifications:
• Bachelor's degree in Computer Science or related field
• Experience with Docker and Kubernetes
• Knowledge of CI/CD pipelines
• Experience with agile development methodologies

Responsibilities:
• Develop and maintain web applications
• Collaborate with cross-functional teams
• Write clean, maintainable code
• Participate in code reviews and testing`;

  const handleSampleClick = () => {
    onChange(sampleJobDescription);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between relative z-30">
        <label className="block text-sm font-medium text-gray-700">
          Job Description *
        </label>
        <button
          type="button"
          onClick={handleSampleClick}
          className="flex items-center text-xs text-blue-600 hover:text-blue-800 transition-colors duration-200 bg-white px-2 py-1 rounded-md shadow-sm border border-blue-50"
        >
          <Sparkles className="w-3 h-3 mr-1" />
          Use Sample
        </button>
      </div>
      
      <div className="relative z-30">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste the complete job posting here, including requirements, responsibilities, and qualifications..."
          className="w-full h-64 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none bg-white/50 backdrop-blur-sm"
        />
        <Briefcase className="absolute top-3 right-3 w-5 h-5 text-gray-400 pointer-events-none" />
      </div>
      
      <div className="flex items-center justify-between text-sm">
        <span className={`${isValid ? 'text-emerald-600' : 'text-gray-500'}`}>
          {wordCount} words {isValid && '✓'}
        </span>
        <span className="text-gray-500">
          Minimum {minWords} words required
        </span>
      </div>
      
      {value.length > 0 && !isValid && (
        <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
          💡 Add more details for better analysis results. Include skills, requirements, and responsibilities.
        </div>
      )}
    </div>
  );
};

export default JobDescriptionInput;