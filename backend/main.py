from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import uuid
import tempfile
import os
import re
from typing import List, Dict
import pdfplumber
import docx
import nltk
from nltk.corpus import stopwords
import math
import requests
from github import Github
import googleapiclient.discovery
from dotenv import load_dotenv
from textblob import TextBlob
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from database import db

# Load environment variables
load_dotenv()

# API Keys
YOUTUBE_API_KEY = os.getenv('YOUTUBE_API_KEY')
GITHUB_TOKEN = os.getenv('GITHUB_TOKEN')

app = FastAPI()

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5176", "http://localhost:5173", "http://localhost:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Common technical skills database
TECH_SKILLS = [
    "python", "javascript", "java", "c++", "c#", "ruby", "php", "html", "css",
    "react", "angular", "vue", "node.js", "django", "flask", "spring", "laravel",
    "sql", "mongodb", "postgresql", "mysql", "redis", "aws", "azure", "gcp",
    "docker", "kubernetes", "jenkins", "git", "ci/cd", "rest api", "graphql",
    "machine learning", "ai", "data science", "tensorflow", "pytorch", "pandas",
    "numpy", "tableau", "power bi", "agile", "scrum", "devops", "cybersecurity"
]

# Soft skills database
SOFT_SKILLS = [
    "communication", "leadership", "teamwork", "problem solving", "critical thinking",
    "adaptability", "creativity", "time management", "collaboration", "negotiation",
    "decision making", "conflict resolution", "emotional intelligence", "mentoring"
]

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF file using pdfplumber"""
    text = ""
    try:
        with pdfplumber.open(file_path) as pdf:
            if not pdf.pages:
                raise Exception("PDF has no pages or is invalid")
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
    except Exception as e:
        raise Exception(f"Failed to extract text from PDF: {str(e)}")
    return text

def extract_text_from_docx(file_path: str) -> str:
    """Extract text from DOCX file"""
    try:
        doc = docx.Document(file_path)
        text = ""
        for paragraph in doc.paragraphs:
            text += paragraph.text + "\n"
        return text
    except Exception as e:
        raise Exception(f"Failed to extract text from DOCX: {str(e)}")

def extract_skills(text: str) -> List[str]:
    """Extract skills from text using pattern matching and TextBlob"""
    found_skills = []

    # Basic pattern matching
    text_lower = text.lower()
    for skill in TECH_SKILLS:
        if skill in text_lower:
            found_skills.append(skill)

    for skill in SOFT_SKILLS:
        if skill in text_lower:
            found_skills.append(skill)

    # Simple noun phrase extraction with TextBlob
    try:
        blob = TextBlob(text)
        for noun_phrase in blob.noun_phrases:
            if any(term in noun_phrase for term in ["experience", "knowledge", "skill"]) and len(noun_phrase.split()) <= 4:
                if noun_phrase not in found_skills and len(noun_phrase) > 3:
                    found_skills.append(noun_phrase)
    except:
        pass

    return list(set(found_skills))  # Remove duplicates

def calculate_skill_match(resume_skills: List[str], job_skills: List[str]) -> int:
    """Calculate skill match score using blended Jaccard + TF-IDF cosine similarity."""
    if not job_skills:
        return 0

    # Create skill sets
    resume_set = set(skill.strip().lower() for skill in resume_skills if skill.strip())
    job_set = set(skill.strip().lower() for skill in job_skills if skill.strip())

    # Calculate Jaccard similarity
    intersection = len(resume_set & job_set)
    union = len(resume_set | job_set)

    if union == 0:
        return 0

    jaccard_score = intersection / union

    # ML-based text similarity over extracted skill phrases
    tfidf_score = 0.0
    try:
        resume_doc = " ".join(sorted(resume_set))
        job_doc = " ".join(sorted(job_set))

        if resume_doc and job_doc:
            vectorizer = TfidfVectorizer(ngram_range=(1, 2), lowercase=True)
            matrix = vectorizer.fit_transform([resume_doc, job_doc])
            tfidf_score = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    except Exception:
        # Fall back to Jaccard-only if vectorization fails
        tfidf_score = 0.0

    # Blend scores to preserve stability while incorporating ML similarity
    blended_score = (0.7 * jaccard_score) + (0.3 * tfidf_score)
    return min(100, int(round(blended_score * 100)))

def extract_experience(text: str) -> int:
    """Extract years of experience from text"""
    # Simple pattern matching for experience
    patterns = [
        r'(\d+)\+?\s*years?\s*(?:of\s*)?experience',
        r'experience\s*(?:of\s*)?(\d+)\+?\s*years?',
        r'(\d+)\+?\s*years?\s*(?:of\s*)?(?:work|professional)\s*experience'
    ]

    for pattern in patterns:
        matches = re.findall(pattern, text, re.IGNORECASE)
        if matches:
            return max(int(match) for match in matches)

    # Fallback: count number of job entries or projects
    job_indicators = len(re.findall(r'\b(?:worked|employed|position|role|job)\b', text, re.IGNORECASE))
    if job_indicators > 0:
        return min(job_indicators * 2, 20)  # Assume 2 years per job

    return 0

def identify_missing_skills(resume_skills: List[str], job_skills: List[str]) -> List[str]:
    """Identify skills required by job but missing from resume"""
    resume_set = set(s.lower() for s in resume_skills)
    job_set = set(s.lower() for s in job_skills)

    missing = job_set - resume_set
    return list(missing)

def fetch_youtube_videos(skill: str, max_results: int = 3) -> List[Dict]:
    """Fetch YouTube videos for a skill using YouTube Data API"""
    if not YOUTUBE_API_KEY:
        return []

    try:
        youtube = googleapiclient.discovery.build('youtube', 'v3', developerKey=YOUTUBE_API_KEY)
        search_query = f"{skill} tutorial course"

        request = youtube.search().list(
            q=search_query,
            part='snippet',
            type='video',
            maxResults=max_results,
            order='relevance',
            videoDuration='medium'  # Prefer longer tutorials
        )
        response = request.execute()

        videos = []
        for item in response.get('items', []):
            video_id = item['id']['videoId']
            title = item['snippet']['title']
            channel = item['snippet']['channelTitle']
            url = f"https://www.youtube.com/watch?v={video_id}"

            videos.append({
                "title": title,
                "type": "Video",
                "provider": f"YouTube - {channel}",
                "url": url,
                "duration": "Varies"
            })

        return videos
    except Exception as e:
        print(f"YouTube API error: {e}")
        return []

def fetch_github_repos(skill: str, max_results: int = 2) -> List[Dict]:
    """Fetch GitHub repositories for a skill"""
    if not GITHUB_TOKEN:
        return []

    try:
        g = Github(GITHUB_TOKEN)
        query = f"{skill} tutorial project language:Python language:JavaScript language:Java"
        repos = g.search_repositories(query=query, sort='stars', order='desc')

        projects = []
        for repo in repos[:max_results]:
            projects.append({
                "title": repo.name,
                "type": "Project",
                "provider": f"GitHub - {repo.owner.login}",
                "url": repo.html_url,
                "duration": "Varies"
            })

        return projects
    except Exception as e:
        print(f"GitHub API error: {e}")
        return []

def generate_roadmap(missing_skills: List[str]) -> List[Dict]:
    """Generate learning roadmap for missing skills with real API integrations"""
    roadmap = []

    # Priority mapping
    high_priority = ["python", "javascript", "sql", "react", "aws", "docker"]
    medium_priority = ["kubernetes", "machine learning", "devops", "cybersecurity"]

    for skill in missing_skills[:5]:  # Limit to top 5
        skill_lower = skill.lower()

        # Determine priority
        if any(p in skill_lower for p in high_priority):
            priority = "High"
            timeframe = "2-3 months"
        elif any(p in skill_lower for p in medium_priority):
            priority = "Medium"
            timeframe = "3-6 months"
        else:
            priority = "Low"
            timeframe = "1-2 months"

        # Fetch real resources from APIs
        resources = []

        # Try YouTube videos
        youtube_videos = fetch_youtube_videos(skill)
        resources.extend(youtube_videos)

        # Try GitHub projects
        github_projects = fetch_github_repos(skill)
        resources.extend(github_projects)

        # Fallback to hardcoded resources if APIs fail
        if not resources:
            if "python" in skill_lower:
                resources = [
                    {
                        "title": "Python for Everybody",
                        "type": "Course",
                        "provider": "Coursera",
                        "url": "https://www.coursera.org/specializations/python",
                        "duration": "8 weeks"
                    }
                ]
            elif "javascript" in skill_lower:
                resources = [
                    {
                        "title": "JavaScript Algorithms and Data Structures",
                        "type": "Certification",
                        "provider": "freeCodeCamp",
                        "url": "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/",
                        "duration": "4 months"
                    }
                ]
            elif "react" in skill_lower:
                resources = [
                    {
                        "title": "React - The Complete Guide",
                        "type": "Course",
                        "provider": "Udemy",
                        "url": "https://www.udemy.com/course/react-the-complete-guide-incl-redux/",
                        "duration": "40 hours"
                    }
                ]
            elif "aws" in skill_lower or "azure" in skill_lower or "gcp" in skill_lower:
                resources = [
                    {
                        "title": "AWS Certified Cloud Practitioner",
                        "type": "Certification",
                        "provider": "AWS",
                        "url": "https://aws.amazon.com/certification/certified-cloud-practitioner/",
                        "duration": "3 months"
                    }
                ]
            elif "docker" in skill_lower:
                resources = [
                    {
                        "title": "Docker for Beginners",
                        "type": "Course",
                        "provider": "Docker",
                        "url": "https://docker-curriculum.com/",
                        "duration": "2 weeks"
                    }
                ]
            else:
                resources = [
                    {
                        "title": f"Learn {skill.title()}",
                        "type": "Course",
                        "provider": "Coursera/Udemy",
                        "url": "#",
                        "duration": timeframe
                    }
                ]

        roadmap.append({
            "skill": skill.title(),
            "priority": priority,
            "timeframe": timeframe,
            "resources": resources[:5]  # Limit to 5 resources per skill
        })

    return roadmap

def analyze_resume_strengths(resume_text: str, job_skills: List[str]) -> List[Dict]:
    """Analyze resume strengths and provide improvement suggestions"""
    insights = []

    # Check for quantifiable achievements
    quantifiable_patterns = [
        r'\b\d+%\b', r'\b\d+\s*(?:million|billion|thousand|M|B|K)\b',
        r'\b(?:increased|improved|reduced|enhanced|optimized)\b.*\b\d+\b'
    ]

    quantifiable_count = sum(len(re.findall(pattern, resume_text, re.IGNORECASE)) for pattern in quantifiable_patterns)

    if quantifiable_count > 2:
        insights.append({
            "type": "strength",
            "title": "Quantifiable Achievements",
            "description": "Your resume includes specific metrics and measurable results, which is excellent for demonstrating impact."
        })
    else:
        insights.append({
            "type": "improvement",
            "title": "Add Quantifiable Achievements",
            "description": "Include specific numbers and metrics to show the impact of your work (e.g., 'Increased efficiency by 40%')."
        })

    # Check resume length
    word_count = len(resume_text.split())
    if word_count > 600:
        insights.append({
            "type": "improvement",
            "title": "Resume Length",
            "description": "Your resume is quite long. Consider condensing it to 1-2 pages for better readability."
        })
    elif word_count < 200:
        insights.append({
            "type": "improvement",
            "title": "Resume Content",
            "description": "Your resume seems brief. Consider adding more details about your experience and achievements."
        })

    # Check for action verbs
    action_verbs = ["developed", "created", "implemented", "managed", "led", "designed", "built", "optimized"]
    action_count = sum(resume_text.lower().count(verb) for verb in action_verbs)

    if action_count > 5:
        insights.append({
            "type": "strength",
            "title": "Strong Action Verbs",
            "description": "Your resume uses powerful action verbs that effectively describe your accomplishments."
        })
    else:
        insights.append({
            "type": "improvement",
            "title": "Use Action Verbs",
            "description": "Start bullet points with strong action verbs like 'Developed', 'Implemented', 'Optimized' to make your experience more impactful."
        })

    # Check for skills section
    if "skill" in resume_text.lower():
        insights.append({
            "type": "strength",
            "title": "Skills Section",
            "description": "Your resume includes a skills section, which helps highlight your technical and soft skills."
        })
    else:
        insights.append({
            "type": "improvement",
            "title": "Add Skills Section",
            "description": "Consider adding a dedicated skills section to clearly list your technical and soft skills."
        })

    return insights

def extract_job_title(job_description: str) -> str:
    """Extract job title from job description"""
    # Common job title patterns
    patterns = [
        r'(?:job title|position|role)[\s:]*([^\n\r]{1,50})',
        r'^([^\n\r]{1,50})(?:\s*[-–]\s*|\s*at\s*|\s*for\s*)',
        r'we are looking for a ([^\n\r]{1,50})',
        r'hiring ([^\n\r]{1,50})'
    ]

    for pattern in patterns:
        matches = re.findall(pattern, job_description, re.IGNORECASE | re.MULTILINE)
        if matches:
            title = matches[0].strip()
            # Clean up the title
            title = re.sub(r'[^\w\s-]', '', title).strip()
            if len(title.split()) <= 5:  # Reasonable title length
                return title.title()

    # Fallback: take first line or first sentence
    lines = job_description.split('\n')
    for line in lines[:3]:
        line = line.strip()
        if line and len(line.split()) <= 8:
            return line.title()

    return "Software Engineer"  # Default fallback

def extract_company_name(job_description: str) -> str:
    """Extract company name from job description"""
    # Common company patterns
    patterns = [
        r'(?:at|for|with)\s+([A-Z][\w\s&.-]{1,30})',
        r'([A-Z][\w\s&.-]{1,30})\s+(?:is|are)\s+hiring',
        r'join\s+([A-Z][\w\s&.-]{1,30})',
        r'([A-Z][\w\s&.-]{1,30})\s+(?:team|company|organization)'
    ]

    for pattern in patterns:
        matches = re.findall(pattern, job_description, re.IGNORECASE)
        if matches:
            company = matches[0].strip()
            if len(company.split()) <= 4:  # Reasonable company name length
                return company.title()

    # Look for capitalized words that might be company names
    words = re.findall(r'\b[A-Z][a-zA-Z&\s.-]{2,}\b', job_description)
    potential_companies = [w for w in words if len(w.split()) <= 3 and w.lower() not in ['the', 'and', 'for', 'with', 'our', 'you', 'your']]

    if potential_companies:
        return potential_companies[0]

    return "Tech Company"  # Default fallback

@app.post("/api/v1/analyze")
async def analyze_career_kit(
    resume: UploadFile = File(...),
    job_description: str = Form(...)
):
    # Validate file type
    if not resume.filename.lower().endswith(('.pdf', '.docx', '.doc')):
        raise HTTPException(400, "Only PDF and DOCX files are allowed")

    # Validate job description length
    if len(job_description) < 50:
        raise HTTPException(400, "Job description must be at least 50 characters")

    # Save uploaded file temporarily
    ext = os.path.splitext(resume.filename)[1]
    if not ext.startswith('.'):
        ext = '.' + ext
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp_file:
        content = await resume.read()
        tmp_file.write(content)
        tmp_file_path = tmp_file.name

    try:
        # Extract text from resume based on file type
        if resume.filename.lower().endswith('.pdf'):
            resume_text = extract_text_from_pdf(tmp_file_path)
        else:  # DOCX or DOC
            resume_text = extract_text_from_docx(tmp_file_path)

        # Clean up temporary file
        os.unlink(tmp_file_path)

        # Extract skills from resume and job description
        resume_skills = extract_skills(resume_text)
        job_skills = extract_skills(job_description)

        # Calculate match score
        skill_match_score = calculate_skill_match(resume_skills, job_skills)

        # Extract years of experience
        years_experience = extract_experience(resume_text)

        # Identify missing skills
        missing_skills = identify_missing_skills(resume_skills, job_skills)

        # Generate learning roadmap
        roadmap = generate_roadmap(missing_skills)

        # Analyze resume strengths and weaknesses
        resume_insights = analyze_resume_strengths(resume_text, job_skills)

        # Extract job title and company name
        job_title = extract_job_title(job_description)
        company_name = extract_company_name(job_description)

        # Prepare response
        response = {
            "analysis_id": str(uuid.uuid4()),
            "skillMatchScore": skill_match_score,
            "jobTitle": job_title,
            "company": company_name,
            "yearsExperience": years_experience,
            "strengths": list(set(resume_skills) & set(job_skills))[:10],  # Common skills
            "weaknesses": missing_skills[:5],  # Top missing skills
            "roadmap": roadmap,
            "resumeInsights": resume_insights,
        }

        return JSONResponse(content=response)

    except Exception as e:
        # Clean up temporary file
        try:
            os.unlink(tmp_file_path)
        except:
            pass

        import traceback
        traceback.print_exc()

        # Check for specific file errors
        error_str = str(e)
        if "PDF" in error_str or "pdf" in error_str.lower():
            raise HTTPException(400, "Invalid PDF file. Please upload a valid PDF document.")
        elif "DOCX" in error_str or "docx" in error_str.lower():
            raise HTTPException(400, "Invalid DOCX file. Please upload a valid DOCX document.")
        else:
            raise HTTPException(500, f"Analysis failed: {error_str}")

@app.get("/api/v1/history/{user_id}")
async def get_user_history(user_id: str):
    """Get analysis history for a user"""
    try:
        analyses = db.get_user_analyses(user_id)
        return {"history": analyses}
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch history: {str(e)}")

@app.get("/api/v1/analysis/{analysis_id}")
async def get_analysis(analysis_id: str):
    """Get a specific analysis by ID"""
    try:
        analysis = db.get_analysis(analysis_id)
        if not analysis:
            raise HTTPException(404, "Analysis not found")
        return analysis
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch analysis: {str(e)}")

@app.post("/api/v1/save-analysis")
async def save_analysis(request: dict):
    """Save analysis results to database"""
    try:
        analysis_id = db.save_analysis(
            user_id=request.get('user_id', 'anonymous'),
            job_title=request.get('jobTitle', ''),
            company=request.get('company', ''),
            skill_match_score=request.get('skillMatchScore', 0),
            resume_skills=request.get('resume_skills', []),
            job_skills=request.get('job_skills', []),
            missing_skills=request.get('missing_skills', []),
            roadmap=request.get('roadmap', []),
            resume_insights=request.get('resumeInsights', [])
        )
        return {"analysis_id": analysis_id, "message": "Analysis saved successfully"}
    except Exception as e:
        raise HTTPException(500, f"Failed to save analysis: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
