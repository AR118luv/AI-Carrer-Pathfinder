import sqlite3
import json
from datetime import datetime
from typing import List, Dict, Any
import uuid

class Database:
    def __init__(self, db_path: str = "analysis.db"):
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
                    resume_skills TEXT,
                    job_skills TEXT,
                    missing_skills TEXT,
                    roadmap TEXT,
                    resume_insights TEXT,
                    created_at TEXT
                )
            ''')
            conn.commit()

    def save_analysis(self, user_id: str, job_title: str, company: str,
                     skill_match_score: int, resume_skills: List[str],
                     job_skills: List[str], missing_skills: List[str],
                     roadmap: List[Dict], resume_insights: List[Dict]) -> str:
        analysis_id = str(uuid.uuid4())
        created_at = datetime.now().isoformat()

        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO analysis_reports
                (id, user_id, job_title, company, skill_match_score,
                 resume_skills, job_skills, missing_skills, roadmap,
                 resume_insights, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                analysis_id, user_id, job_title, company, skill_match_score,
                json.dumps(resume_skills), json.dumps(job_skills),
                json.dumps(missing_skills), json.dumps(roadmap),
                json.dumps(resume_insights), created_at
            ))
            conn.commit()

        return analysis_id

    def get_analysis(self, analysis_id: str) -> Dict[str, Any]:
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('SELECT * FROM analysis_reports WHERE id = ?', (analysis_id,))
            row = cursor.fetchone()

            if row:
                return {
                    'id': row[0],
                    'user_id': row[1],
                    'job_title': row[2],
                    'company': row[3],
                    'skill_match_score': row[4],
                    'resume_skills': json.loads(row[5]),
                    'job_skills': json.loads(row[6]),
                    'missing_skills': json.loads(row[7]),
                    'roadmap': json.loads(row[8]),
                    'resume_insights': json.loads(row[9]),
                    'created_at': row[10]
                }
            return None

    def get_user_analyses(self, user_id: str) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('SELECT * FROM analysis_reports WHERE user_id = ? ORDER BY created_at DESC', (user_id,))
            rows = cursor.fetchall()

            return [{
                'id': row[0],
                'user_id': row[1],
                'job_title': row[2],
                'company': row[3],
                'skill_match_score': row[4],
                'resume_skills': json.loads(row[5]),
                'job_skills': json.loads(row[6]),
                'missing_skills': json.loads(row[7]),
                'roadmap': json.loads(row[8]),
                'resume_insights': json.loads(row[9]),
                'created_at': row[10]
            } for row in rows]

    def get_all_analyses(self) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('SELECT * FROM analysis_reports ORDER BY created_at DESC')
            rows = cursor.fetchall()

            return [{
                'id': row[0],
                'user_id': row[1],
                'job_title': row[2],
                'company': row[3],
                'skill_match_score': row[4],
                'resume_skills': json.loads(row[5]),
                'job_skills': json.loads(row[6]),
                'missing_skills': json.loads(row[7]),
                'roadmap': json.loads(row[8]),
                'resume_insights': json.loads(row[9]),
                'created_at': row[10]
            } for row in rows]

# Global database instance
db = Database()
