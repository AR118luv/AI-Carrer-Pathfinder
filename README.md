# AI Career Pathfinder 🚀

An AI-powered career development platform that helps professionals analyze their resumes, match with job requirements, and create personalized learning roadmaps to land their dream jobs.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.x-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109.x-009688)

## ✨ Features

- **AI-Powered Resume Analysis** - Advanced AI analyzes your resume against job requirements to identify skill gaps and strengths
- **Job Description Matching** - Paste any job description and get instant compatibility analysis
- **Personalized Learning Roadmaps** - Receive custom learning paths with courses, projects, and resources tailored to your career goals
- **Skill Matching Score** - Get precise compatibility scores with detailed insights to optimize your applications
- **Progress Tracking** - Monitor your growth with comprehensive analytics and historical performance data
- **Multi-Format Support** - Supports PDF and DOCX resume uploads

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Supabase** - Authentication & database
- **Lucide React** - Icons

### Backend
- **FastAPI** - Python web framework
- **PDFPlumber** - PDF text extraction
- **python-docx** - DOCX text extraction
- **TextBlob** - NLP processing
- **scikit-learn** - ML algorithms
- **YouTube Data API** - Video resources
- **GitHub API** - Project recommendations

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Python 3.9+
- npm or yarn

### Frontend Setup

```
bash
# Navigate to project directory
cd "AI Carrer Pathfinder"

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Backend Setup

```
bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the backend server
python main.py
```

The backend API will be available at `http://localhost:8000`

### Environment Variables

Create a `.env` file in the backend directory:

```
env
# Required for YouTube video recommendations
YOUTUBE_API_KEY=your_youtube_api_key

# Required for GitHub project recommendations  
GITHUB_TOKEN=your_github_token
```

## 📁 Project Structure

```
AI Career Pathfinder/
├── src/                      # Frontend source code
│   ├── components/          # React components
│   │   ├── analysis/       # Analysis components
│   │   ├── auth/           # Authentication components
│   │   ├── layout/         # Layout components
│   │   ├── results/        # Results display components
│   │   └── ui/             # UI components
│   ├── contexts/           # React contexts
│   ├── lib/                # Utility libraries
│   ├── pages/              # Page components
│   └── App.tsx             # Main app component
├── backend/                 # Backend source code
│   ├── main.py             # FastAPI application
│   ├── database.py         # Database operations
│   ├── user_auth.py        # User authentication
│   └── requirements.txt    # Python dependencies
└── README.md               # This file
```

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/analyze` | POST | Analyze resume against job description |
| `/api/v1/history/{user_id}` | GET | Get user's analysis history |
| `/api/v1/analysis/{analysis_id}` | GET | Get specific analysis |
| `/api/v1/save-analysis` | POST | Save analysis to database |

## 📊 How It Works

1. **Upload Your Resume** - Simply drag and drop your resume (PDF or DOCX)
2. **Add Job Description** - Paste the job posting you're interested in
3. **Get Your Roadmap** - Receive detailed insights, skill gaps, and a personalized learning plan

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 👤 Author

- GitHub: [@AR118luv](https://github.com/AR118luv)

---

Made with ❤️ using AI
