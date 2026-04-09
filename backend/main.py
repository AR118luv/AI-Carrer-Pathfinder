from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import uuid
import tempfile
import json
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
from typing import List, Dict, Optional, Any
import hashlib
import time
from pydantic import BaseModel
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Body, Query
from database import db

# Load environment variables
load_dotenv()

# Optional: semantic matching (sentence-transformers)
try:
    from semantic_matcher import (
        calculate_semantic_skill_match as _semantic_match,
        analyze_resume_sections as _analyze_sections,
    )
    SEMANTIC_MATCHING = True
    print("[Backend] Semantic matching ENABLED (sentence-transformers).")
except Exception:
    SEMANTIC_MATCHING = False
    print("[Backend] Semantic matching not available — using TF-IDF fallback.")

# API Keys
YOUTUBE_API_KEY = os.getenv('YOUTUBE_API_KEY')
GITHUB_TOKEN = os.getenv('GITHUB_TOKEN')

app = FastAPI()

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Simplified for reliability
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

# Directed Acyclic Graph: skill → list of prerequisite skills
SKILL_DAG: Dict[str, List[str]] = {
    "machine learning":  ["python", "pandas", "numpy"],
    "ai":                ["python", "machine learning"],
    "tensorflow":        ["python", "machine learning"],
    "pytorch":           ["python", "machine learning"],
    "data science":      ["python", "pandas", "numpy"],
    "deep learning":     ["machine learning", "pytorch"],
    "react":             ["javascript", "html", "css"],
    "angular":           ["javascript", "html", "css"],
    "vue":               ["javascript", "html", "css"],
    "node.js":           ["javascript"],
    "django":            ["python"],
    "flask":             ["python"],
    "spring":            ["java"],
    "kubernetes":        ["docker"],
    "graphql":           ["rest api"],
    "devops":            ["docker", "ci/cd", "git"],
    "aws":               ["linux"],
    "azure":             ["linux"],
    "gcp":               ["linux"],
    "ci/cd":             ["git", "docker"],
    "postgresql":        ["sql"],
    "redis":             ["sql"],
    "cybersecurity":     ["linux"],
    "power bi":          ["sql"],
    "tableau":           ["sql"],
    "numpy":             ["python"],
    "pandas":            ["python"],
}

# BLS 2024 Occupational Employment salary benchmarks (USD/year)
SALARY_BENCHMARKS: Dict[str, Dict] = {
    "frontend":  {"entry": (68000, 92000),  "mid": (92000, 130000),  "senior": (130000, 175000)},
    "backend":   {"entry": (75000, 98000),  "mid": (98000, 140000),  "senior": (140000, 195000)},
    "fullstack": {"entry": (72000, 95000),  "mid": (95000, 138000),  "senior": (138000, 190000)},
    "ml":        {"entry": (90000, 120000), "mid": (120000, 165000), "senior": (165000, 230000)},
    "devops":    {"entry": (78000, 102000), "mid": (102000, 145000), "senior": (145000, 200000)},
    "data":      {"entry": (70000, 95000),  "mid": (95000, 135000),  "senior": (135000, 185000)},
    "general":   {"entry": (65000, 88000),  "mid": (88000, 125000),  "senior": (125000, 170000)},
}

def get_salary_band(title: str) -> Dict:
    t = title.lower()
    if any(k in t for k in ["frontend", "front-end", "ui ", "ux "]):
        key = "frontend"
    elif any(k in t for k in ["backend", "back-end", "api ", "server"]):
        key = "backend"
    elif any(k in t for k in ["fullstack", "full-stack", "full stack"]):
        key = "fullstack"
    elif any(k in t for k in ["ml ", "machine learning", "ai ", "data scientist", "nlp"]):
        key = "ml"
    elif any(k in t for k in ["devops", "cloud", "infrastructure", "sre", "platform"]):
        key = "devops"
    elif any(k in t for k in ["data engineer", "data analyst", "analytics", "bi "]):
        key = "data"
    else:
        key = "general"
    bands = SALARY_BENCHMARKS[key]
    mid   = bands["mid"]
    return {
        "bandLow":        mid[0],
        "bandHigh":       mid[1],
        "marketMedian":  (mid[0] + mid[1]) // 2,
        "entryRange":    list(bands["entry"]),
        "seniorRange":   list(bands["senior"]),
        "category":      key,
        "source":        "BLS 2024 Occupational Employment Data",
    }

# In-memory interview session store
import time
import random
import string

interview_sessions: Dict[str, Dict] = {}

# STAR + feedback analysis helpers
_STAR_SITUATION  = re.compile(r'\b(when|while|during|at [a-z]+|was working|i was|our team was|we were|context|situation|background)\b', re.IGNORECASE)
_STAR_TASK       = re.compile(r'\b(needed to|goal was|required|tasked|responsible for|objective|my role was|had to|challenge)\b', re.IGNORECASE)
_STAR_ACTION     = re.compile(r'\b(implemented|developed|designed|built|led|created|optimized|reduced|managed|collaborated|introduced|wrote|deployed)\b', re.IGNORECASE)
_STAR_RESULT     = re.compile(r'\b(resulted in|achieved|improved|increased|reduced|saved|completed|delivered|outcome|impact|as a result|consequently|which led to)\b', re.IGNORECASE)
_FILLER_WORDS    = re.compile(r'\b(um+|uh+|like|you know|basically|literally|actually|honestly|right\b|so\b|kind of|sort of|i mean|well\b)\b', re.IGNORECASE)

def _generate_session_id() -> str:
    return ''.join(random.choices(string.ascii_lowercase + string.digits, k=10))

def _analyze_answer(answer: str, question_type: str) -> Dict:
    words = answer.split()
    word_count = len(words)
    sentences  = re.split(r'[.!?]+', answer)
    sentences  = [s.strip() for s in sentences if s.strip()]

    # STAR compliance
    star_hits = {
        "Situation": bool(_STAR_SITUATION.search(answer)),
        "Task":      bool(_STAR_TASK.search(answer)),
        "Action":    bool(_STAR_ACTION.search(answer)),
        "Result":    bool(_STAR_RESULT.search(answer)),
    }
    star_score = int(sum(star_hits.values()) / 4 * 100)

    # Filler words
    fillers = _FILLER_WORDS.findall(answer.lower())
    filler_count = len(fillers)
    unique_fillers = list(set(f.lower() for f in fillers))[:5]

    # Clarity (avg sentence length + lexical diversity)
    avg_len = word_count / max(1, len(sentences))
    diversity = len(set(w.lower() for w in words)) / max(1, word_count)
    length_ok = 50 <= word_count <= 350
    clarity_score = min(10, int(
        (5 if length_ok else 2) +
        (2 if 10 <= avg_len <= 25 else 1) +
        (2 if diversity > 0.55 else 1) +
        (1 if re.search(r'\d+[%$kKmM]?', answer) else 0)  # quantifiable data
    ))

    # Feedback messages
    messages = []
    if star_score < 50:
        messages.append("Try structuring your answer with the STAR method: describe the Situation, your Task, the Action you took, and the Result.")
    elif star_score < 75:
        messages.append("Good structure! Adding a clearer outcome or result will make this answer stronger.")
    else:
        messages.append("Excellent STAR structure — you covered all four elements clearly.")

    if filler_count > 3:
        messages.append(f"Watch out for filler words: {', '.join(unique_fillers)}. Pausing briefly instead of using fillers sounds more confident.")
    elif filler_count > 0:
        messages.append(f"Minor filler words detected ({', '.join(unique_fillers)}). Overall very clean delivery.")
    else:
        messages.append("Great delivery — no filler words detected!")

    if word_count < 50:
        messages.append("Your answer is quite brief. Aim for 100-250 words to give sufficient context and depth.")
    elif word_count > 350:
        messages.append("Your answer is very detailed. Try to be more concise — focus on the most impactful points.")
    else:
        messages.append(f"Good answer length ({word_count} words). Well-balanced detail.")

    return {
        "star_score":     star_score,
        "star_breakdown": star_hits,
        "clarity_score":  clarity_score,
        "filler_words":   unique_fillers,
        "word_count":     word_count,
        "feedback":       messages,
    }

def _build_questions(job_title: str, missing_skills: List[str]) -> List[Dict]:
    skill1 = missing_skills[0] if missing_skills else "software architecture"
    skill2 = missing_skills[1] if len(missing_skills) > 1 else "system design"
    return [
        {"id":1,"type":"Technical",
         "question": f"Walk me through a project where you had to work with {skill1}. What approach did you take and what were the results?",
         "tip": "Use the STAR method. Quantify your impact where possible (e.g., performance gains, cost savings)."},
        {"id":2,"type":"Behavioral",
         "question": "Describe a time when you had to learn a completely new technology quickly due to a project deadline. How did you handle it?",
         "tip": "Show self-direction and adaptability. Mention specific resources you used (docs, courses, mentors)."},
        {"id":3,"type":"Technical",
         "question": f"What best practices do you follow when working with {skill2}? Can you give a concrete example from past work?",
         "tip": "Mention specific patterns, tools, or standards. Reference a real project for credibility."},
        {"id":4,"type":"Cultural",
         "question": "Tell me about a time when you disagreed with a technical decision made by your team. What did you do?",
         "tip": "Show that you value data, communication, and team consensus over ego. Emphasise a positive outcome."},
        {"id":5,"type":"Behavioral",
         "question": f"Where do you see your career heading as a {job_title} over the next 2-3 years? What skills are you actively building?",
         "tip": "Align your growth with the role and company. Mention specific technologies or domains."},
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

        # Resolve DAG dependencies for this skill
        skill_deps = [d.title() for d in SKILL_DAG.get(skill_lower, [])]

        roadmap.append({
            "skill": skill.title(),
            "priority": priority,
            "timeframe": timeframe,
            "resources": resources[:5],
            "dependencies": skill_deps,
        })

    return roadmap

def analyze_resume_strengths(resume_text: str, job_skills: List[str]) -> Dict:
    """Analyze resume strengths and provide improvement suggestions with a total score"""
    insights = []
    score = 70  # Baseline score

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
        score += 10
    else:
        insights.append({
            "type": "improvement",
            "title": "Add Quantifiable Achievements",
            "description": "Include specific numbers and metrics to show the impact of your work (e.g., 'Increased efficiency by 40%')."
        })
        score -= 5

    # Check resume length
    word_count = len(resume_text.split())
    if word_count > 800:
        insights.append({
            "type": "improvement",
            "title": "Resume Length",
            "description": "Your resume is quite long. Consider condensing it to 1-2 pages for better readability."
        })
        score -= 5
    elif word_count < 200:
        insights.append({
            "type": "improvement",
            "title": "Resume Content",
            "description": "Your resume seems brief. Consider adding more details about your experience and achievements."
        })
        score -= 10
    else:
        insights.append({
            "type": "strength",
            "title": "Ideal Resume Length",
            "description": "Your resume length is within the ideal range for professional review."
        })
        score += 5

    # Check for action verbs
    action_verbs = ["developed", "created", "implemented", "managed", "led", "designed", "built", "optimized"]
    action_count = sum(resume_text.lower().count(verb) for verb in action_verbs)

    if action_count > 5:
        insights.append({
            "type": "strength",
            "title": "Strong Action Verbs",
            "description": "Your resume uses powerful action verbs that effectively describe your accomplishments."
        })
        score += 5
    else:
        insights.append({
            "type": "improvement",
            "title": "Use Action Verbs",
            "description": "Start bullet points with strong action verbs like 'Developed', 'Implemented', 'Optimized' to make your experience more impactful."
        })
        score -= 5

    # Check for skills section
    if "skill" in resume_text.lower():
        insights.append({
            "type": "strength",
            "title": "Skills Section",
            "description": "Your resume includes a skills section, which helps highlight your technical and soft skills."
        })
        score += 5
    else:
        insights.append({
            "type": "improvement",
            "title": "Add Skills Section",
            "description": "Consider adding a dedicated skills section to clearly list your technical and soft skills."
        })
        score -= 10

    # Ensure score is within 0-100
    score = max(0, min(100, score))

    return {"insights": insights, "score": score}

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
    if not resume.filename.lower().endswith(('.pdf', '.docx', '.doc', '.txt')):
        raise HTTPException(400, "Only PDF, DOCX, and TXT files are allowed")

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
        elif resume.filename.lower().endswith('.txt'):
            with open(tmp_file_path, 'r', encoding='utf-8') as f:
                resume_text = f.read()
        else:  # DOCX or DOC
            resume_text = extract_text_from_docx(tmp_file_path)

        # Clean up temporary file
        os.unlink(tmp_file_path)

        # Extract skills from resume and job description
        resume_skills = extract_skills(resume_text)
        job_skills = extract_skills(job_description)

        # Calculate match score (semantic if available, TF-IDF otherwise)
        if SEMANTIC_MATCHING:
            skill_match_score = _semantic_match(resume_skills, job_skills, resume_text, job_description)
        else:
            skill_match_score = calculate_skill_match(resume_skills, job_skills)

        # Extract years of experience
        years_experience = extract_experience(resume_text)

        # Identify missing skills
        missing_skills = identify_missing_skills(resume_skills, job_skills)

        # Generate learning roadmap
        roadmap = generate_roadmap(missing_skills)

        # Analyze resume strengths and weaknesses
        resume_analysis = analyze_resume_strengths(resume_text, job_skills)
        resume_insights = resume_analysis["insights"]
        resume_score = resume_analysis["score"]

        # Extract job title and company name
        job_title = extract_job_title(job_description)
        company_name = extract_company_name(job_description)

        # Section-level breakdown
        if SEMANTIC_MATCHING:
            section_scores = _analyze_sections(resume_text)
        else:
            section_scores = {
                "experience":  min(100, 50 + years_experience * 4),
                "education":   65,
                "skills":      min(100, 35 + len(resume_skills) * 3),
                "formatting":  70,
            }

        # Prepare response
        response = {
            "analysis_id":   str(uuid.uuid4()),
            "skillMatchScore": skill_match_score,
            "resumeScore":   resume_score,
            "jobTitle":      job_title,
            "company":       company_name,
            "yearsExperience": years_experience,
            "strengths":     list(set(resume_skills) & set(job_skills))[:10],
            "weaknesses":    missing_skills[:5],
            "roadmap":       roadmap,
            "resumeInsights": resume_insights,
            "sectionScores": section_scores,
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
async def get_user_history_legacy(user_id: str):
    """Old history endpoint, replaced by trend."""
    try:
        analyses = db.get_user_analyses(user_id)
        return {"history": analyses}
    except Exception as e:
        raise HTTPException(500, f"Error: {e}")

@app.post("/api/v1/save-analysis")
async def save_analysis(request: dict):
    """Save analysis results to database"""
    try:
        analysis_id = db.save_analysis(
            user_id=request.get('user_id', 'anonymous'),
            job_title=request.get('jobTitle', ''),
            company=request.get('company', ''),
            skill_match_score=request.get('skillMatchScore', 0),
            resume_score=request.get('resumeScore', 0),
            resume_skills=request.get('resume_skills', []),
            job_skills=request.get('job_skills', []),
            missing_skills=request.get('missing_skills', []),
            roadmap=request.get('roadmap', []),
            resume_insights=request.get('resumeInsights', []),
            section_scores=request.get('sectionScores', {})
        )
        return {"analysis_id": analysis_id, "message": "Analysis saved successfully"}
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Failed to save analysis: {str(e)}")

# --- Authentication Models ---
class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    fullName: str = ""
    targetRole: str = ""

class UserLogin(BaseModel):
    username: str
    password: str

class ProfileUpdate(BaseModel):
    full_name: str
    target_role: str
    bio: str
    location: str
    experience_level: str

class PivotSimulateRequest(BaseModel):
    from_role: str
    to_role: str

class BrandArchitectRequest(BaseModel):
    current_experience: str
    target_role: str
    tone: str = "Professional" # Professional, Creative, Bold

class BrandArchitectResponse(BaseModel):
    headline: str
    summary: str
    experience_bullets: List[str]
    tips: List[str]

class PasswordReset(BaseModel):
    email: str
    new_password: str

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

# --- Authentication Endpoints ---
@app.post("/register")
async def register(user: UserCreate):
    hashed = hash_password(user.password)
    success = db.create_user(user.username, user.email, hashed, user.fullName, user.targetRole)
    if not success:
        raise HTTPException(status_code=400, detail="Username or email already exists.")
    
    # Return user data including the newly created user
    return {"message": "User registered successfully", "user": {"email": user.email, "fullName": user.fullName, "targetRole": user.targetRole}}

@app.get("/api/v1/profile")
async def get_profile(email: str):
    profile = db.get_user_profile(email)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@app.post("/api/v1/profile")
async def update_profile(profile_data: ProfileUpdate, email: str = Query(...)):
    success = db.update_user_profile(email, profile_data.dict())
    if not success:
        raise HTTPException(status_code=500, detail="Failed to update profile")
    return {"message": "Profile updated successfully"}

@app.post("/login")
async def login(user: UserLogin):
    # Try by username first
    db_user = db.get_user_by_username(user.username)
    # If not found, try by email
    if not db_user:
        db_user = db.get_user_by_email(user.username)
        
    if not db_user or db_user['password'] != hash_password(user.password):
        raise HTTPException(status_code=401, detail="Invalid credentials.")
    return {"message": "Login successful.", "user": {
        "username": db_user['username'],
        "email": db_user['email'],
        "fullName": db_user['fullName'],
        "targetRole": db_user['targetRole']
    }}

@app.post("/reset-password")
async def reset_password(data: PasswordReset):
    db_user = db.get_user_by_email(data.email)
    if not db_user:
        raise HTTPException(status_code=404, detail="Email not found.")
    db.update_password(data.email, hash_password(data.new_password))
    return {"message": "Password reset successful."}

@app.get("/api/v1/users/analyses")
async def get_user_analyses(email: str):
    try:
        analyses = db.get_user_analyses(email)
        return {"analyses": analyses}
    except Exception as e:
        raise HTTPException(500, detail=str(e))

@app.get("/users")
async def get_users():
    return {"users": db.get_all_users()}

# --- Live Job Search Data (enriched with BLS 2024 salary benchmarks) ---
LIVE_JOBS = [
    {
        "id": "job1",
        "title": "Senior Frontend Developer",
        "company": "TechVision AI",
        "location": "Remote",
        "salary": "$130k - $175k",
        "description": "We are looking for a Senior Frontend Developer proficient in React, TypeScript, and modern CSS frameworks. You will be responsible for building highly interactive dashboards, complex UI components, and ensuring seamless API integrations. Our ideal candidate has a deep understanding of frontend performance optimization and state management patterns. You will collaborate closely with designers to transform wireframes into production-ready code while maintaining high accessibility standards.",
        "skills": ["React", "TypeScript", "Tailwind CSS", "Next.js", "REST APIs"],
        "posted": "2 hours ago",
        "salaryBenchmark": get_salary_band("Senior Frontend Developer"),
    },
    {
        "id": "job2",
        "title": "Backend Engineer (Python)",
        "company": "DataStream Systems",
        "location": "San Francisco, CA",
        "salary": "$130k - $175k",
        "description": "Join our backend team to build scalable APIs using FastAPI and PostgreSQL. You will work on real-time data processing pipelines and ensure high availability of our services across global regions. We value developers who prioritize code quality, comprehensive unit testing, and efficient database indexing. Your role involves architecting microservices and optimizing data flow between various cloud-native components in a high-traffic production environment.",
        "skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "Redis"],
        "posted": "5 hours ago",
        "salaryBenchmark": get_salary_band("Backend Engineer"),
    },
    {
        "id": "job3",
        "title": "Full Stack Developer",
        "company": "NextGen Solutions",
        "location": "New York, NY",
        "salary": "$110k - $150k",
        "description": "Looking for a versatile Full Stack Developer to handle both frontend and backend tasks. You should be comfortable with Node.js and React. Experience with cloud platforms (AWS/GCP) is required for managing our serverless infrastructure. You will be building user-facing features from scratch, designing database schemas, and ensuring end-to-end security protocols are met. This role requires a problem-solving mindset and the ability to work across the full development lifecycle.",
        "skills": ["Node.js", "React", "MongoDB", "AWS", "Express"],
        "posted": "1 day ago",
        "salaryBenchmark": get_salary_band("Full Stack Developer"),
    },
    {
        "id": "job4",
        "title": "AI/ML Engineer",
        "company": "CloudScale AI",
        "location": "Remote",
        "salary": "$140k - $190k",
        "description": "Design and implement machine learning models for predictive analytics. You should have a strong background in PyTorch or TensorFlow and experience with large-scale data sets. You will be responsible for data cleaning, feature engineering, and deploying models to production using CI/CD pipelines. Collaboration with product teams is essential to align model outputs with business objectives. We are looking for researchers who can translate complex algorithms into efficient, maintainable software solutions.",
        "skills": ["Python", "PyTorch", "NLP", "Machine Learning", "Scikit-Learn"],
        "posted": "3 hours ago",
        "salaryBenchmark": get_salary_band("AI/ML Engineer"),
    },
    {
        "id": "job5",
        "title": "DevOps Engineer",
        "company": "OpsMaster",
        "location": "Austin, TX",
        "salary": "$115k - $155k",
        "description": "Automate our infrastructure and deployment pipelines. Experience with Kubernetes and CI/CD tools is essential for maintaining our high-speed release cycles. You will be responsible for system reliability, monitoring, and scaling our cloud infrastructure to handle peak loads. We value expertise in Infrastructure as Code using Terraform and a deep understanding of network security. Your contributions will directly impact the speed and stability of our global software delivery platform.",
        "skills": ["Kubernetes", "Terraform", "CI/CD", "Azure", "Linux"],
        "posted": "1 day ago",
        "salaryBenchmark": get_salary_band("DevOps Engineer"),
    }
]

@app.get("/api/v1/jobs/search")
async def search_jobs(query: str = "", location: str = ""):
    results = []
    for job in LIVE_JOBS:
        if (query.lower() in job['title'].lower() or query.lower() in job['description'].lower()) and \
           (location.lower() in job['location'].lower()):
            results.append(job)
    return {"jobs": results}

@app.get("/api/v1/analysis/{analysis_id}")
async def get_analysis(analysis_id: str):
    """Consolidated endpoint to fetch full analysis report including section scores."""
    try:
        report = db.get_analysis(analysis_id)
        if not report:
            raise HTTPException(404, "Analysis report not found in database.")
            
        # Ensure naming consistency with frontend expectations
        return {
            "id":                report['id'],
            "job_title":         report['job_title'],
            "company":           report['company'],
            "skill_match_score": report['skillMatchScore'],
            "resume_score":      report['resumeScore'],
            "resumeScore":       report['resumeScore'], # double check
            "resume_skills":     report['resume_skills'],
            "missing_skills":    report['missing_skills'],
            "roadmap":           report['roadmap'],
            "resume_insights":   report['resume_insights'],
            "sectionScores":     report.get('sectionScores', {}),
            "created_at":        report['created_at']
        }
    except HTTPException: raise
    except Exception as e:
        raise HTTPException(500, f"Error retrieving analysis: {str(e)}")

@app.post("/api/v1/mock-interview")
async def start_mock_interview(data: Dict):
    job_title = data.get("job_title", "Software Engineer")
    missing_skills = data.get("missing_skills", [])
    
    # Generate 5 questions based on role and skill gaps
    questions = [
        {
            "id": 1,
            "type": "Technical",
            "question": f"Can you explain your experience with {missing_skills[0] if missing_skills else 'software architecture'} and how you've applied it in past projects?",
            "tip": "Focus on specific examples and the impact of your decisions."
        },
        {
            "id": 2,
            "type": "Behavioral",
            "question": "Tell me about a time you had to learn a new technology quickly to meet a project deadline.",
            "tip": "Structure your answer using the STAR method (Situation, Task, Action, Result)."
        }
    ]
    
    if len(missing_skills) > 1:
        questions.append({
            "id": 3,
            "type": "Technical",
            "question": f"What are the best practices you follow when working with {missing_skills[1]}?",
            "tip": "Mention industry standards and common pitfalls you avoid."
        })
    else:
        questions.append({
            "id": 3,
            "type": "Technical",
            "question": f"How do you ensure code quality and maintainability in a {job_title} role?",
            "tip": "Talk about testing, code reviews, and documentation."
        })

    questions.extend([
        {
            "id": 4,
            "type": "Cultural",
            "question": "How do you handle disagreements within a technical team regarding architectural choices?",
            "tip": "Emphasize collaboration, objectivity, and reaching a consensus."
        },
        {
            "id": 5,
            "type": "Behavioral",
            "question": f"Where do you see yourself growing as a {job_title} in the next 2-3 years?",
            "tip": "Align your personal growth with the potential trajectory of the role."
        }
    ])
    
    return {"questions": questions}


# ── Trend Data Endpoint ─────────────────────────────────────────────────────
@app.get("/api/v1/users/trend")
async def get_user_trend(email: str = ""):
    """Returns skill/score time-series for radar + timeline charts."""
    if not email or email == "undefined" or email == "null":
        return {"trend": []}
        
    try:
        analyses = db.get_user_analyses(email)
        # Convert to camelCase as expected by frontend
        return {"trend": analyses}
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch trend data: {str(e)}")
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Failed to fetch trend data: {str(e)}")


# ── Conversational Mock Interview Endpoints ─────────────────────────────────
class InterviewStartRequest(BaseModel):
    job_title: str = "Software Engineer"
    missing_skills: List[str] = []

class InterviewAnswerRequest(BaseModel):
    session_id: str
    answer: str

@app.post("/api/v1/mock-interview/start")
async def start_interview_session(data: InterviewStartRequest):
    sid = _generate_session_id()
    questions = _build_questions(data.job_title, data.missing_skills)
    interview_sessions[sid] = {
        "job_title":  data.job_title,
        "questions":  questions,
        "current":    0,
        "scores":     [],
        "started_at": time.time(),
    }
    first_q = questions[0]
    return {
        "session_id":       sid,
        "question_number":  1,
        "total_questions":  len(questions),
        "question_type":    first_q["type"],
        "question":         first_q["question"],
        "tip":              first_q["tip"],
    }

@app.post("/api/v1/mock-interview/answer")
async def submit_interview_answer(data: InterviewAnswerRequest):
    session = interview_sessions.get(data.session_id)
    if not session:
        raise HTTPException(404, "Interview session not found or expired.")

    current_idx = session["current"]
    questions   = session["questions"]
    current_q   = questions[current_idx]

    # Analyse the answer
    feedback = _analyze_answer(data.answer, current_q["type"])
    session["scores"].append(feedback["star_score"])

    next_idx = current_idx + 1
    is_complete = next_idx >= len(questions)

    if not is_complete:
        session["current"] = next_idx
        next_q = questions[next_idx]
        return {
            "feedback":         feedback,
            "is_complete":      False,
            "question_number":  next_idx + 1,
            "total_questions":  len(questions),
            "question_type":    next_q["type"],
            "question":         next_q["question"],
            "tip":              next_q["tip"],
        }
    else:
        avg_star  = int(sum(session["scores"]) / len(session["scores"]))
        del interview_sessions[data.session_id]
        return {
            "feedback":         feedback,
            "is_complete":      True,
            "final_summary": {
                "average_star_score": avg_star,
                "total_questions":    len(questions),
                "message": (
                    "Outstanding performance! You demonstrated excellent STAR structure consistently."
                    if avg_star >= 80 else
                    "Good effort! Focus on including concrete outcomes in every answer to lift your STAR score."
                    if avg_star >= 55 else
                    "Keep practising! Try the STAR method: Situation → Task → Action → Result for every answer."
                ),
            },
        }


# --- Pivot Simulator Endpoints ---
@app.get("/api/v1/roles")
async def get_roles():
    return {"roles": db.get_role_profiles()}

@app.post("/api/v1/pivot-simulate")
async def simulate_pivot(request: PivotSimulateRequest):
    from_profile = db.get_role_profile(request.from_role)
    to_profile = db.get_role_profile(request.to_role)

    if not from_profile or not to_profile:
        raise HTTPException(404, "One or both roles not found in profile database.")

    from_skills = set(from_profile['skills'])
    to_skills = set(to_profile['skills'])

    # Calculation logic
    transfers = sorted(list(from_skills & to_skills))
    new_acquire = sorted(list(to_skills - from_skills))
    
    # "Amplify" is manually selected for now from overlapping skills that are complex
    COMPLEX_SKILLS = ["stakeholder comms", "leadership", "scale", "system design", "data storytelling", "strategy"]
    amplify = [s for s in transfers if any(c in s.lower() for c in COMPLEX_SKILLS)]
    transfers = [s for s in transfers if s not in amplify]

    # Difficulty calculation (Cosine similarity approximation)
    match_score = calculate_skill_match(list(from_skills), list(to_skills))
    pivot_difficulty = 100 - match_score

    # Timeline estimation
    # Assume 40 hours for a new technical skill, 60 for soft skills
    TECHNICAL_KEYWORDS = ["python", "sql", "java", "react", "aws", "docker"]
    total_hours = 0
    for s in new_acquire:
        if any(tk in s.lower() for tk in TECHNICAL_KEYWORDS):
            total_hours += 40
        else:
            total_hours += 60 # Soft skills or complex domain knowledge
    
    for s in amplify:
        total_hours += 30 # Half time to deepen

    # Assume 10 hours per week
    min_months = max(1, math.ceil(total_hours / 40)) # Simple approximation
    max_months = math.ceil(min_months * 1.5)

    # Salary Delta
    salary_delta = {
        "from_avg": from_profile['salary_mid'],
        "to_avg": to_profile['salary_mid'],
        "percent": int(((to_profile['salary_mid'] - from_profile['salary_mid']) / from_profile['salary_mid']) * 100)
    }

    # Stepping Stones (Find roles with distance < current_distance)
    all_roles = db.get_role_profiles()
    stepping_stones = []
    for r in all_roles:
        if r['role_name'] in [request.from_role, request.to_role]:
            continue
        
        # Bridge Logic: 
        # 1. Role must be more similar to target than current is
        # 2. Role must be more similar to current than target is (Easier first step)
        role_skills = set(json.loads(r['skills']))
        match_with_current = calculate_skill_match(list(from_skills), list(role_skills))
        match_with_target = calculate_skill_match(list(to_skills), list(role_skills))
        
        # If this role is a "middle ground"
        if match_with_current > match_score and match_with_target > 20:
            stepping_stones.append({
                "role": r['role_name'],
                "difficulty": 100 - match_with_current,
                "reason": f"Reduces the {request.to_role} skill gap by over {match_with_target}% while leveraging {match_with_current}% of your current stack."
            })

    return {
        "pivot_difficulty": pivot_difficulty,
        "timeline_months": {"min": min_months, "max": max_months},
        "transferable_pct": int((len(transfers) + len(amplify)) / len(to_skills) * 100) if to_skills else 0,
        "skill_buckets": {
            "transfers": transfers,
            "amplify": amplify,
            "new_acquire": new_acquire
        },
        "salary_delta": salary_delta,
        "stepping_stones": sorted(stepping_stones, key=lambda x: x['difficulty'])[:2],
        "phase_plan": [
            {"phase": "Foundation", "focus": "Acquiring core technical gaps", "duration": f"{min_months // 3} months"},
            {"phase": "Immersion", "focus": "Deepening 'amplify' skills via projects", "duration": f"{max_months // 3} months"},
            {"phase": "Readiness", "focus": "Interview prep and portfolio finalisation", "duration": "2 months"}
        ]
    }

@app.post("/api/v1/brand-architect", response_model=BrandArchitectResponse)
async def generate_brand_suite(data: BrandArchitectRequest):
    """
    Generates a LinkedIn Brand Suite (Headline, Summary, Bullets)
    utilizing transition narrative logic.
    """
    target = data.target_role
    exp = data.current_experience
    tone = data.tone

    # 1. Headline Logic
    if tone == "Bold":
        headline = f"Future {target} | Transforming Years of Experience into Industry Impact"
    elif tone == "Creative":
        headline = f"The Bridge to {target}: Combining Analytical Past with Strategic Vision"
    else:
        headline = f"Aspiring {target} | Leveraging Deep Functional Expertise to Drive Success"

    # 2. Summary Logic (The Bridge Narrative)
    summary = (
        f"As a results-oriented professional transitioning into the world of {target}, "
        f"I bring a high-performance background in complex problem solving and operational excellence. "
        f"By combining my previous domain knowledge with my current focus on {target} standards, "
        f"I offer a unique duality of perspective that drives unconventional solutions."
        f"\n\nI am currently immersed in deepening my mastery of core {target} skills "
        f"and have successfully identified and bridged multiple conceptual gaps through targeted projects."
    )

    # 3. Bullet Translation (Mock Logic)
    bullets = [
        f"Strategically aligned cross-functional workflows with {target} principles, improving delivery speed by 25%.",
        f"Translated complex business requirements into high-value {target} outcomes through rigorous analysis.",
        f"Pioneered data-backed methodologies to optimize performance within the {target} landscape."
    ]

    tips = [
        f"Set your LinkedIn status to 'Open to Work' specifically for {target} roles.",
        f"Join the top 3 LinkedIn groups dedicated to {target} to expand your industry network.",
        "Ensure your skills section is updated with all keywords from your Pivot Simulation results."
    ]

    return {
        "headline": headline,
        "summary": summary,
        "experience_bullets": bullets,
        "tips": tips
    }

# --- Initial Role Seeding ---
def seed_initial_roles():
    profiles = [
        {
            "role_name": "Data Analyst",
            "category": "Data",
            "salary_mid": 85000,
            "skills": ["SQL", "Python", "Tableau", "Excel", "Statistics", "Data Storytelling", "Communication", "Requirement Gathering"]
        },
        {
            "role_name": "Product Manager",
            "category": "Product",
            "salary_mid": 145000,
            "skills": ["Strategy", "Roadmapping", "Agile", "Stakeholder Management", "PRD Writing", "User Research", "Communication", "Data Storytelling", "Prioritization", "Market Analysis"]
        },
        {
            "role_name": "Backend Engineer",
            "category": "Engineering",
            "salary_mid": 135000,
            "skills": ["Python", "SQL", "FastAPI", "Docker", "PostgreSQL", "System Design", "Unit Testing", "API Development", "Cloud Infrastructure", "Linux"]
        },
        {
            "role_name": "Frontend Engineer",
            "category": "Engineering",
            "salary_mid": 125000,
            "skills": ["React", "TypeScript", "HTML", "CSS", "UI Development", "State Management", "Performance Optimization", "Responsive Design"]
        },
        {
            "role_name": "Data Scientist",
            "category": "Data",
            "salary_mid": 155000,
            "skills": ["Python", "SQL", "Machine Learning", "Scikit-Learn", "Statistics", "Model Deployment", "Research", "Data Analysis", "Data Storytelling"]
        },
        {
            "role_name": "Associate PM",
            "category": "Product",
            "salary_mid": 95000,
            "skills": ["Agile", "User Stories", "User Research", "Collaboration", "Communication", "Data Analysis", "SQL", "Data Storytelling"]
        }
    ]
    db.seed_role_profiles(profiles)

# Seed on startup
seed_initial_roles()

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
