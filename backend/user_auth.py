import sqlite3
import pandas as pd
from fastapi import FastAPI, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import hashlib

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "users.db"
EXCEL_PATH = "users.xlsx"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

# Create table if not exists
with get_db() as conn:
    conn.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        fullName TEXT,
        targetRole TEXT
    )
    """)
    conn.commit()

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    fullName: str = ""
    targetRole: str = ""

class UserLogin(BaseModel):
    username: str
    password: str

class PasswordReset(BaseModel):
    email: str
    new_password: str

@app.post("/register")
def register(user: UserCreate):
    with get_db() as conn:
        try:
            conn.execute(
                "INSERT INTO users (username, email, password, fullName, targetRole) VALUES (?, ?, ?, ?, ?)",
                (user.username, user.email, hash_password(user.password), user.fullName, user.targetRole)
            )
            conn.commit()
        except sqlite3.IntegrityError:
            raise HTTPException(status_code=400, detail="Username or email already exists.")
    export_to_excel()
    return {"message": "User registered successfully."}

@app.post("/login")
def login(user: UserLogin):
    with get_db() as conn:
        cur = conn.execute(
            "SELECT * FROM users WHERE username=? AND password=?",
            (user.username, hash_password(user.password))
        )
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=401, detail="Invalid credentials.")
    return {"message": "Login successful."}

@app.post("/reset-password")
def reset_password(data: PasswordReset):
    with get_db() as conn:
        cur = conn.execute("SELECT * FROM users WHERE email=?", (data.email,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="Email not found.")
        conn.execute(
            "UPDATE users SET password=? WHERE email=?",
            (hash_password(data.new_password), data.email)
        )
        conn.commit()
    export_to_excel()
    return {"message": "Password reset successful."}

@app.get("/users")
def get_users():
    with get_db() as conn:
        cur = conn.execute("SELECT id, username, email, fullName, targetRole FROM users")
        users = [dict(row) for row in cur.fetchall()]
    return {"users": users}

@app.get("/export-excel")
def export_to_excel():
    with get_db() as conn:
        df = pd.read_sql_query("SELECT id, username, email, fullName, targetRole FROM users", conn)
        df.to_excel(EXCEL_PATH, index=False)
    return {"message": "Exported to Excel."}

@app.post("/import-excel")
def import_from_excel():
    df = pd.read_excel(EXCEL_PATH)
    with get_db() as conn:
        for _, row in df.iterrows():
            try:
                conn.execute(
                    "INSERT OR IGNORE INTO users (id, username, email, password, fullName, targetRole) VALUES (?, ?, ?, '', ?, ?)",
                    (row['id'], row['username'], row['email'], row.get('fullName', ''), row.get('targetRole', ''))
                )
            except Exception:
                continue
        conn.commit()
    return {"message": "Imported from Excel."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)

# Activate the virtual environment and install pandas
# & C:\Users\Amrutha\Desktop\AIML\.venv\Scripts\Activate.ps1
# pip install pandas
