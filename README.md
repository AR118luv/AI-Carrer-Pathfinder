# AI Career Pathfinder v2.0 🚀

> **The ultimate professional transformation suite. Don't just find a job—architect a brand-new career.**

AI Career Pathfinder is a premium, AI-driven ecosystem designed for career pivots and professional rebranding. Beyond simple resume parsing, it leverages NLP and transition logic to map the exact distance between who you are and who you want to become.

---

## ✨ Core Pillars of Transformation

### 🏎️ Career Pivot Simulator
**Move from Y to X with zero guesswork.**
Our proprietary gap-diff engine computes the distance between roles.
- **Transferable Skill Analysis**: Identifies exactly which 10% of your experience validates your move.
- **Role-to-Role Mapping**: Provides a 6-month, 3-phase transformation plan for any target industry.
- **Salary Benchmarking**: Real-time delta calculations to quantify your pivot’s ROI.

### 🎭 AI Brand Architect
**Translate your past into their future.** 
A professional "Studio" UI that rewrites your professional identity.
- **LinkedIn Studio**: SEO-optimized headlines and "About" summaries generated for recruiter priority.
- **Experience Translator**: Automatically re-phrases legacy context using target role keywords.
- **Photo Advisor**: Contextual tips for role-specific professional headshots.

### 🗺️ Adaptive Learning Roadmaps
**Dynamic growth paths that evolve with you.**
- **Project-Based Learning**: Get GitHub project recommendations tailored to your specific skill gaps.
- **Video Learning**: Curated YouTube resources for rapid upskilling.
- **Skill-Match Gages**: Visual feedback on your readiness for high-stakes interviews.

---

## 🛠️ Tech Stack & Architecture

### Frontend
- **System**: React 18 + Vite (SPA Architecture)
- **Styling**: Vanilla CSS + Tailwind (Premium Glassmorphic Design)
- **Navigation**: Client-side React Router (Zero-reload transitions)
- **Visuals**: Lucide Icons & Multi-tier Tabbed Interfaces

### Backend
- **Engine**: FastAPI (High-performance Python)
- **AI/NLP**: Scikit-Learn (Semantic Matching) & Roll-based Transition Logic
- **Data**: SQLite (Role Profiles & User Analytics)
- **Extraction**: PDFPlumber & Python-Docx

---

## 🚀 Quick Start

### 1. Requirements
- Node.js 18+
- Python 3.9+
- [Optional] YouTube Data API Key

### 2. Frontend Installation
```bash
# Install dependencies
npm install

# Start development server
npm run dev -- --port 5176
```

### 3. Backend Installation
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --port 8000 --reload
```

---

## 📁 Project Structure

| Component | Responsibility |
|-----------|----------------|
| `PivotSimulatorPage` | Role-to-role gap analysis & roadmap generation |
| `BrandArchitectPage` | Professional studio for LinkedIn & Resume rebranding |
| `AnalysisPage` | Deep-dive resume/job description semantic matching |
| `semantic_matcher` | Core NLP logic for skill similarity & gap detection |

---

## 🔌 API Summary

| Endpoint | Method | Result |
|----------|--------|--------|
| `/api/v1/pivot-simulate` | POST | 3-Phase Transformation Roadmap |
| `/api/v1/brand-architect` | POST | LinkedIn Header, Summary, & Experience Suite |
| `/api/v1/analyze` | POST | Resume-to-Job Match Score & Insights |

---

## 👤 Author
- **GitHub**: [@AR118luv](https://github.com/AR118luv)

---
*Developed with ❤️ to empower the next generation of domain-experts.*
