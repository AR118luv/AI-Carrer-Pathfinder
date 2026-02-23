import sqlite3
import hashlib

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def init_database():
    # Create users.db
    conn = sqlite3.connect('users.db')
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

    # Add a test user
    test_users = [
        ('testuser', 'test@example.com', 'password123', 'Test User', 'Developer'),
        ('admin', 'admin@example.com', 'admin123', 'Admin User', 'Administrator'),
        ('demo', 'demo@example.com', 'demo123', 'Demo User', 'Student')
    ]

    for username, email, password, fullName, targetRole in test_users:
        try:
            conn.execute(
                "INSERT INTO users (username, email, password, fullName, targetRole) VALUES (?, ?, ?, ?, ?)",
                (username, email, hash_password(password), fullName, targetRole)
            )
        except sqlite3.IntegrityError:
            print(f"User {username} already exists")

    conn.commit()

    # Verify users
    cur = conn.execute("SELECT username, email, fullName FROM users")
    users = cur.fetchall()
    print("Created users:")
    for user in users:
        print(f"  - {user[0]} ({user[1]}) - {user[2]}")

    conn.close()

if __name__ == "__main__":
    init_database()
