"""
Semantic Matching Module — uses sentence-transformers for embedding-based
skill similarity. Falls back gracefully if package is not installed.
"""
import re
from typing import List, Dict

# ── Lazy-load the sentence-transformer model ────────────────────────────────
_model = None
SEMANTIC_AVAILABLE = False

try:
    from sentence_transformers import SentenceTransformer
    from sklearn.metrics.pairwise import cosine_similarity as _cosine_sim
    import numpy as np
    SEMANTIC_AVAILABLE = True
except ImportError:
    pass

def _get_model():
    global _model
    if _model is None and SEMANTIC_AVAILABLE:
        print("[SemanticMatcher] Loading all-MiniLM-L6-v2 model (first request only)...")
        _model = SentenceTransformer("all-MiniLM-L6-v2")
        print("[SemanticMatcher] Model ready.")
    return _model


# ── Semantic similarity score ────────────────────────────────────────────────

def _cosine(a, b) -> float:
    if not SEMANTIC_AVAILABLE:
        return 0.0
    import numpy as np
    from sklearn.metrics.pairwise import cosine_similarity
    score = cosine_similarity([a], [b])[0][0]
    return float(max(0.0, min(1.0, score)))


def calculate_semantic_skill_match(
    resume_skills: List[str],
    job_skills: List[str],
    resume_text: str,
    job_text: str,
) -> int:
    """
    Blended score (0-100):
      40% Jaccard (exact keyword overlap)
      60% Semantic cosine similarity of full text embeddings
    Catches 'led cross-functional teams' ↔ 'team leadership' without
    requiring exact token overlap.
    """
    if not job_skills:
        return 0

    # Jaccard
    rs = set(s.strip().lower() for s in resume_skills)
    js = set(s.strip().lower() for s in job_skills)
    union = len(rs | js)
    jaccard = len(rs & js) / union if union > 0 else 0.0

    if not SEMANTIC_AVAILABLE:
        # TF-IDF fallback (same as original implementation)
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity
        try:
            vec = TfidfVectorizer(ngram_range=(1, 2), lowercase=True)
            mat = vec.fit_transform([" ".join(sorted(rs)), " ".join(sorted(js))])
            tfidf = float(cosine_similarity(mat[0:1], mat[1:2])[0][0])
        except Exception:
            tfidf = 0.0
        blended = 0.7 * jaccard + 0.3 * tfidf
        return min(100, int(round(blended * 100)))

    # Semantic embedding similarity
    model = _get_model()
    chunk_r = (resume_text[:2500]).strip() or " ".join(resume_skills)
    chunk_j = (job_text[:2500]).strip() or " ".join(job_skills)
    embeds = model.encode([chunk_r, chunk_j])
    semantic = _cosine(embeds[0], embeds[1])

    blended = 0.40 * jaccard + 0.60 * semantic
    return min(100, int(round(blended * 100)))


# ── Section-level score analysis ────────────────────────────────────────────

_EXP_PATTERNS = [
    r'\b(experience|work history|employment|career|professional)\b',
    r'\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{4}\b',
    r'\b20\d{2}\s*[-–]\s*(20\d{2}|present|current|now)\b',
    r'\b(engineer|developer|manager|analyst|designer|consultant|lead|architect)\b',
    r'\b(worked|employed|joined|promoted|responsible|managed|led)\b',
]

_EDU_PATTERNS = [
    r'\b(education|academic|degree|university|college|institute|school)\b',
    r'\b(bachelor|master|phd|b\.tech|m\.tech|b\.sc|m\.sc|mba|b\.e|m\.e)\b',
    r'\b(graduated|graduation|gpa|cgpa|honours|honors)\b',
    r'\b(computer science|information technology|engineering)\b',
]

_SKILLS_PATTERNS = [
    r'\b(skills|technologies|tech stack|tools|frameworks|languages|expertise|competencies|proficiencies)\b',
    r'\b(proficient|experienced|familiar|knowledgeable|expertise|adept)\b',
]

_FORMATTING_KW = [
    'summary', 'objective', 'profile', 'contact', 'phone', 'email',
    'linkedin', 'certifications', 'projects', 'awards', 'publications',
    'volunteer', 'hobbies', 'references', 'languages',
]

_TECH_RE = re.compile(
    r'\b(python|javascript|java|react|node|sql|aws|docker|kubernetes|css|html|'
    r'git|api|machine learning|tensorflow|pytorch|pandas|numpy|cloud|linux|'
    r'typescript|angular|vue|mongodb|postgresql|redis|spring|django|flask)\b',
    re.IGNORECASE
)

_SOFT_RE = re.compile(
    r'\b(communication|leadership|teamwork|problem.solving|collaboration|'
    r'mentored|trained|coordinated|negotiated|presented|coached)\b',
    re.IGNORECASE
)


def analyze_resume_sections(resume_text: str) -> Dict[str, int]:
    """
    Return per-section scores (0-100) for:
    experience, education, skills, formatting
    """
    text_low = resume_text.lower()
    word_count = len(resume_text.split())

    # —— Experience ——
    exp_hits = sum(
        len(re.findall(p, text_low, re.IGNORECASE))
        for p in _EXP_PATTERNS
    )
    exp_score = min(100, 45 + exp_hits * 4)

    # —— Education ——
    edu_hits = sum(
        len(re.findall(p, text_low, re.IGNORECASE))
        for p in _EDU_PATTERNS
    )
    # Bonus if a specific degree keyword found
    degree_bonus = 15 if re.search(
        r'\b(bachelor|master|phd|b\.tech|m\.tech|b\.sc|m\.sc|mba)\b',
        text_low
    ) else 0
    edu_score = min(100, 35 + edu_hits * 7 + degree_bonus)

    # —— Skills ——
    skills_section_hits = sum(
        len(re.findall(p, text_low, re.IGNORECASE))
        for p in _SKILLS_PATTERNS
    )
    tech_count = len(_TECH_RE.findall(text_low))
    soft_count = len(_SOFT_RE.findall(text_low))
    skills_score = min(100, 30 + skills_section_hits * 5 + tech_count * 2 + soft_count * 3)

    # —— Formatting ——
    fmt_hits = sum(1 for kw in _FORMATTING_KW if kw in text_low)
    length_bonus = 25 if 150 < word_count < 900 else (10 if word_count >= 900 else 5)
    contact_bonus = 10 if re.search(r'\b[\w.+-]+@[\w-]+\.[a-z]{2,}\b', resume_text) else 0
    fmt_score = min(100, 25 + fmt_hits * 5 + length_bonus + contact_bonus)

    return {
        "experience":  int(exp_score),
        "education":   int(edu_score),
        "skills":      int(skills_score),
        "formatting":  int(fmt_score),
    }
