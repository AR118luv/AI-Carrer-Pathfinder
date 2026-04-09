import sqlite3
import json
import os
from datetime import datetime
from typing import List, Dict, Any, Optional
import uuid

class Database:
    def __init__(self, db_path: str = None):
        if db_path is None:
            # Use absolute path to ensure data persists regardless of CWD
            base_dir = os.path.dirname(os.path.abspath(__file__))
            self.db_path = os.path.join(base_dir, "analysis.db")
        else:
            self.db_path = db_path
        self.init_db()

    def init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS analysis_reports (
                    id TEXT PRIMARY KEY,
                    user_id TEXT,
                    job_title TEXT,
                    company TEXT,
                    skill_match_score INTEGER,
                    resume_score INTEGER,
                    resume_skills TEXT,
                    job_skills TEXT,
                    missing_skills TEXT,
                    roadmap TEXT,
                    resume_insights TEXT,
                    created_at TEXT
                )
            ''')
            
            # Migration for existing databases
            try:
                cursor.execute('ALTER TABLE analysis_reports ADD COLUMN resume_score INTEGER')
            except sqlite3.OperationalError:
                pass  # Column already exists

            try:
                cursor.execute('ALTER TABLE analysis_reports ADD COLUMN section_scores TEXT')
            except sqlite3.OperationalError:
                pass  # Column already exists

            cursor.execute('''
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    username TEXT UNIQUE,
                    email TEXT UNIQUE,
                    password TEXT,
                    fullName TEXT,
                    targetRole TEXT,
                    bio TEXT,
                    location TEXT,
                    experience_level TEXT
                )
            ''')

            cursor.execute('''
                CREATE TABLE IF NOT EXISTS role_profiles (
                    id TEXT PRIMARY KEY,
                    role_name TEXT UNIQUE,
                    skills TEXT,
                    category TEXT,
                    salary_mid INTEGER
                )
            ''')
            conn.commit()

    def save_analysis(self, user_id: str, job_title: str, company: str,
                     skill_match_score: int, resume_score: int,
                     resume_skills: List[str], job_skills: List[str],
                     missing_skills: List[str], roadmap: List[Dict],
                     resume_insights: List[Dict], section_scores: Dict = None) -> str:
        analysis_id = str(uuid.uuid4())
        created_at = datetime.now().isoformat()

        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO analysis_reports
                (id, user_id, job_title, company, skill_match_score, resume_score,
                 resume_skills, job_skills, missing_skills, roadmap,
                 resume_insights, created_at, section_scores)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                analysis_id, user_id, job_title, company, skill_match_score, resume_score,
                json.dumps(resume_skills), json.dumps(job_skills),
                json.dumps(missing_skills), json.dumps(roadmap),
                json.dumps(resume_insights), created_at, json.dumps(section_scores or {})
            ))
            conn.commit()

        return analysis_id

    def get_analysis(self, analysis_id: str) -> Optional[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute('SELECT * FROM analysis_reports WHERE id = ?', (analysis_id,))
            row = cursor.fetchone()
            if row:
                res = {
                    'id': row['id'],
                    'user_id': row['user_id'],
                    'job_title': row['job_title'],
                    'company': row['company'],
                    'skillMatchScore': row['skill_match_score'],
                    'resume_skills': json.loads(row['resume_skills'] or '[]'),
                    'job_skills': json.loads(row['job_skills'] or '[]'),
                    'missing_skills': json.loads(row['missing_skills'] or '[]'),
                    'roadmap': json.loads(row['roadmap'] or '[]'),
                    'resume_insights': json.loads(row['resume_insights'] or '[]'),
                    'created_at': row['created_at'],
                    'resumeScore': row['resume_score'] or 0,
                    'sectionScores': json.loads(row['section_scores'] or '{}')
                }
                return res
            return None

    def get_user_analyses(self, user_id: str) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute('SELECT * FROM analysis_reports WHERE user_id = ? ORDER BY created_at DESC', (user_id,))
            rows = cursor.fetchall()

            return [{
                'id': row['id'],
                'user_id': row['user_id'],
                'job_title': row['job_title'],
                'company': row['company'],
                'skillMatchScore': row['skill_match_score'],
                'resume_skills': json.loads(row['resume_skills'] or '[]'),
                'job_skills': json.loads(row['job_skills'] or '[]'),
                'missing_skills': json.loads(row['missing_skills'] or '[]'),
                'roadmap': json.loads(row['roadmap'] or '[]'),
                'resume_insights': json.loads(row['resume_insights'] or '[]'),
                'created_at': row['created_at'],
                'resumeScore': row['resume_score'] or 0,
                'sectionScores': json.loads(row['section_scores'] or '{}')
            } for row in rows]

    def get_all_analyses(self) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute('SELECT * FROM analysis_reports ORDER BY created_at DESC')
            rows = cursor.fetchall()

            return [{
                'id': row['id'],
                'user_id': row['user_id'],
                'job_title': row['job_title'],
                'company': row['company'],
                'skillMatchScore': row['skill_match_score'],
                'resume_skills': json.loads(row['resume_skills'] or '[]'),
                'job_skills': json.loads(row['job_skills'] or '[]'),
                'missing_skills': json.loads(row['missing_skills'] or '[]'),
                'roadmap': json.loads(row['roadmap'] or '[]'),
                'resume_insights': json.loads(row['resume_insights'] or '[]'),
                'created_at': row['created_at'],
                'resumeScore': row['resume_score'] or 0,
                'sectionScores': json.loads(row['section_scores'] or '{}')
            } for row in rows]

    # --- User Management Methods ---
    def create_user(self, username, email, hashed_password, full_name="", target_role=""):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            try:
                cursor.execute(
                    "INSERT INTO users (username, email, password, fullName, targetRole) VALUES (?, ?, ?, ?, ?)",
                    (username, email, hashed_password, full_name, target_role)
                )
                conn.commit()
                return True
            except sqlite3.IntegrityError:
                return False

    def get_user_by_username(self, username):
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE username=?", (username,))
            row = cursor.fetchone()
            return dict(row) if row else None

    def get_user_profile(self, email: str) -> Optional[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
            row = cursor.fetchone()
            if row:
                return {
                    "id": row["id"],
                    "fullName": row["fullName"],
                    "email": row["email"],
                    "targetRole": row["targetRole"],
                    "bio": row["bio"] or "",
                    "location": row["location"] or "",
                    "experience_level": row["experience_level"] or "",
                }
            return None

    def update_user_profile(self, email: str, profile_data: Dict[str, Any]) -> bool:
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            try:
                cursor.execute("""
                    UPDATE users 
                    SET fullName = ?, targetRole = ?, bio = ?, location = ?, experience_level = ?
                    WHERE email = ?
                """, (
                    profile_data.get("full_name"),
                    profile_data.get("target_role"),
                    profile_data.get("bio"),
                    profile_data.get("location"),
                    profile_data.get("experience_level"),
                    email
                ))
                conn.commit()
                return True
            except Exception as e:
                print(f"Error updating profile: {e}")
                return False

    def get_user_by_email(self, email):
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE email=?", (email,))
            row = cursor.fetchone()
            return dict(row) if row else None

    def update_password(self, email, hashed_password):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE users SET password=? WHERE email=?", (hashed_password, email))
            conn.commit()
            return cursor.rowcount > 0

    def get_all_users(self):
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT id, username, email, fullName, targetRole FROM users")
            return [dict(row) for row in cursor.fetchall()]

    # --- Role Profile Methods ---
    def get_role_profiles(self) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM role_profiles ORDER BY role_name")
            return [dict(row) for row in cursor.fetchall()]

    def get_role_profile(self, role_name: str) -> Optional[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM role_profiles WHERE role_name = ?", (role_name,))
            row = cursor.fetchone()
            if row:
                data = dict(row)
                data['skills'] = json.loads(data['skills'])
                return data
            return None

    def seed_role_profiles(self, profiles: List[Dict[str, Any]]):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            for p in profiles:
                cursor.execute('''
                    INSERT OR REPLACE INTO role_profiles (id, role_name, skills, category, salary_mid)
                    VALUES (?, ?, ?, ?, ?)
                ''', (
                    str(uuid.uuid4()), p['role_name'], json.dumps(p['skills']), 
                    p['category'], p['salary_mid']
                ))
            conn.commit()

# Global database instance
db = Database()
