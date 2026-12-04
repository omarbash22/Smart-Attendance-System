"""SQLite database for Attendly: schema, seed data, and queries."""

import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import threading
from datetime import datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(ROOT, "data", "attendly.db")

_lock = threading.Lock()
_conn = None


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return salt.hex() + ":" + digest.hex()


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split(":", 1)
        digest = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            n=2**14,
            r=8,
            p=1,
            dklen=32,
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except (ValueError, TypeError):
        return False


def _connect():
    global _conn
    if _conn is None:
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        _conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        _conn.row_factory = sqlite3.Row
        _conn.execute("PRAGMA foreign_keys = ON")
        _ensure_schema(_conn)
        if _conn.execute("SELECT COUNT(*) AS n FROM users").fetchone()["n"] == 0:
            _seed(_conn)
            _conn.commit()
    return _conn


def transaction(fn):
    with _lock:
        conn = _connect()
        try:
            result = fn(conn)
            conn.commit()
            return result
        except Exception:
            conn.rollback()
            raise


def reset_database():
    global _conn
    with _lock:
        if _conn is not None:
            _conn.close()
            _conn = None
        if os.path.exists(DB_PATH):
            os.remove(DB_PATH)
        _connect()


def _ensure_schema(conn):
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            role TEXT NOT NULL CHECK(role IN ('student', 'professor')),
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            student_id TEXT,
            badge_id TEXT UNIQUE,
            department TEXT,
            university TEXT NOT NULL DEFAULT 'Northbridge University'
        );

        CREATE TABLE IF NOT EXISTS courses (
            id INTEGER PRIMARY KEY,
            code TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            instructor TEXT NOT NULL,
            room TEXT NOT NULL,
            professor_id INTEGER REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS enrollments (
            student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
            PRIMARY KEY (student_id, course_id)
        );

        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            course_id INTEGER NOT NULL REFERENCES courses(id),
            professor_id INTEGER NOT NULL REFERENCES users(id),
            session_title TEXT NOT NULL,
            session_date TEXT NOT NULL,
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            closes_at TEXT NOT NULL,
            window_minutes INTEGER NOT NULL,
            location TEXT NOT NULL,
            code TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS roster (
            id INTEGER PRIMARY KEY,
            session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
            student_user_id INTEGER REFERENCES users(id),
            badge_id TEXT NOT NULL,
            name TEXT NOT NULL,
            status TEXT NOT NULL,
            check_in_time TEXT NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            UNIQUE(session_id, badge_id)
        );

        CREATE TABLE IF NOT EXISTS history (
            id TEXT PRIMARY KEY,
            student_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            session_id TEXT,
            date_label TEXT NOT NULL,
            month TEXT NOT NULL,
            course_code TEXT NOT NULL,
            course_title TEXT NOT NULL,
            time_label TEXT NOT NULL,
            status TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS attendance_baselines (
            student_user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            attended_offset INTEGER NOT NULL,
            total_offset INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS audit_log (
            id TEXT PRIMARY KEY,
            session_id TEXT,
            student_name TEXT NOT NULL,
            student_badge_id TEXT NOT NULL,
            from_status TEXT NOT NULL,
            to_status TEXT NOT NULL,
            reason TEXT NOT NULL,
            editor TEXT NOT NULL,
            timestamp TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            role TEXT NOT NULL,
            user_id INTEGER,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            time_label TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS auth_tokens (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS password_resets (
            id INTEGER PRIMARY KEY,
            email TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS course_trends (
            id INTEGER PRIMARY KEY,
            course_code TEXT NOT NULL,
            label TEXT NOT NULL,
            pct INTEGER NOT NULL,
            sort_order INTEGER NOT NULL
        );
        """
    )


def _roster_people():
    featured = [
        {"id": "ST-2024-0182", "name": "omar bash", "status": "Present", "time": "10:02 AM", "note": ""},
        {"id": "ST-2024-0196", "name": "mahmoud yousef", "status": "Present", "time": "10:01 AM", "note": ""},
        {"id": "ST-2024-0203", "name": "anas saleh", "status": "Present", "time": "10:03 AM", "note": ""},
        {"id": "ST-2024-0209", "name": "mohamed ehab", "status": "Pending", "time": "No check-in", "note": ""},
        {
            "id": "812747923",
            "name": "omar khairalla",
            "status": "Absent",
            "time": "No check-in",
            "note": "Arrived at 10:18 AM; confirmed in class.",
        },
    ]
    extra_first = [
        "Layla", "Nour", "Yassin", "Salma", "Karim", "Hana", "Ziad", "Mariam",
        "Tarek", "Dina", "Rami", "Farah", "Adel", "Jana", "Mostafa", "Reem",
        "Seif", "Lina", "Khaled", "Amina", "Hassan", "Nadine", "Badr", "Yara",
        "Fares", "Malak", "Sami", "Heba", "Ali", "Rana", "Wael", "Soraya",
        "Nabil", "Shaza", "Mazen", "Habiba", "Eslam", "Joud", "Ibrahim", "Maya",
        "Sherif", "Razan", "Amr",
    ]
    extra_last = [
        "Mansour", "Farouk", "Nassar", "Hegazy", "Shaker", "Samir", "Gamal", "Zaki",
        "Fathy", "Radwan", "Darwish", "Kamal", "Ashraf", "Soliman", "El-Sayed",
    ]
    people = list(featured)
    for i in range(43):
        idx = 210 + i
        name = f"{extra_first[i % len(extra_first)]} {extra_last[i % len(extra_last)]}"
        pending = i >= 39
        minute = f"{(i % 9) + 1:02d}"
        people.append(
            {
                "id": f"ST-2024-0{idx}",
                "name": name,
                "status": "Pending" if pending else "Present",
                "time": "No check-in" if pending else f"10:0{minute[-1]} AM",
                "note": "",
            }
        )
    return people


def _seed(conn):
    password = hash_password("password123")
    cur = conn.execute(
        """
        INSERT INTO users (role, full_name, email, password_hash, department, university)
        VALUES ('professor', 'Dr. Aya', 'aya@due.com', ?, 'Computer Science', 'Northbridge University')
        """,
        (password,),
    )
    professor_id = cur.lastrowid

    cur = conn.execute(
        """
        INSERT INTO users (role, full_name, email, password_hash, student_id, badge_id, university)
        VALUES ('student', 'omar bash', 'omar@gmail.com', ?, '81274723', 'ST-2024-0182', 'Northbridge University')
        """,
        (password,),
    )
    omar_id = cur.lastrowid

    people = _roster_people()
    badge_to_user = {"ST-2024-0182": omar_id}
    for person in people:
        if person["id"] == "ST-2024-0182":
            continue
        slug = re.sub(r"[^a-z0-9]+", ".", person["name"].lower()).strip(".")
        email = f"{slug}.{person['id'].lower()}@students.northbridge.edu"
        cur = conn.execute(
            """
            INSERT INTO users (role, full_name, email, password_hash, student_id, badge_id, university)
            VALUES ('student', ?, ?, ?, ?, ?, 'Northbridge University')
            """,
            (person["name"], email, password, person["id"], person["id"]),
        )
        badge_to_user[person["id"]] = cur.lastrowid

    courses = [
        ("CS201", "software engineering", "Dr. Maya Chen", "Room B204"),
        ("CS305", "Database Systems", "Dr. Aya", "Room A103"),
        ("CS312", "Computer Networks", "Prof. Tariq Adel", "Room C110"),
    ]
    course_ids = {}
    for code, title, instructor, room in courses:
        cur = conn.execute(
            """
            INSERT INTO courses (code, title, instructor, room, professor_id)
            VALUES (?, ?, ?, ?, ?)
            """,
            (code, title, instructor, room, professor_id),
        )
        course_ids[code] = cur.lastrowid

    for user_id in badge_to_user.values():
        for course_id in course_ids.values():
            conn.execute(
                "INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)",
                (user_id, course_id),
            )

    conn.execute(
        """
        INSERT INTO sessions (
            id, course_id, professor_id, session_title, session_date, start_time, end_time,
            closes_at, window_minutes, location, code, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            "sess-cs201-l12",
            course_ids["CS201"],
            professor_id,
            "Lecture 12 · Graph algorithms",
            "12 May 2025",
            "10:00 AM",
            "11:00 AM",
            "10:15 AM",
            15,
            "Room B204",
            "ALG-0512",
            "live",
        ),
    )
    conn.execute(
        """
        INSERT INTO sessions (
            id, course_id, professor_id, session_title, session_date, start_time, end_time,
            closes_at, window_minutes, location, code, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            "sess-cs305-l9",
            course_ids["CS305"],
            professor_id,
            "Lecture 9 · Indexing",
            "12 May 2025",
            "09:00 AM",
            "10:00 AM",
            "09:15 AM",
            15,
            "Room A103",
            "DBS-0509",
            "ended",
        ),
    )
    conn.execute(
        """
        INSERT INTO sessions (
            id, course_id, professor_id, session_title, session_date, start_time, end_time,
            closes_at, window_minutes, location, code, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            "sess-cs312-l4",
            course_ids["CS312"],
            professor_id,
            "Lecture 4 · Routing",
            "12 May 2025",
            "13:00 PM",
            "14:00 PM",
            "13:15 PM",
            15,
            "Room C110",
            "NET-0504",
            "scheduled",
        ),
    )

    for person in people:
        conn.execute(
            """
            INSERT INTO roster (session_id, student_user_id, badge_id, name, status, check_in_time, note)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "sess-cs201-l12",
                badge_to_user.get(person["id"]),
                person["id"],
                person["name"],
                person["status"],
                person["time"],
                person["note"],
            ),
        )

    for session_id, status, time in (
        ("sess-cs305-l9", "Present", "9:01 AM"),
        ("sess-cs312-l4", "Pending", "No check-in"),
    ):
        for person in people:
            row_status = status if person["id"] == "ST-2024-0182" or status == "Pending" else (
                "Present" if person["status"] == "Present" else "Pending"
            )
            row_time = time if row_status != "Pending" else "No check-in"
            if status == "Pending":
                row_status = "Pending"
                row_time = "No check-in"
            conn.execute(
                """
                INSERT INTO roster (session_id, student_user_id, badge_id, name, status, check_in_time, note)
                VALUES (?, ?, ?, ?, ?, ?, '')
                """,
                (session_id, badge_to_user.get(person["id"]), person["id"], person["name"], row_status, row_time),
            )

    history_rows = [
        ("hist-sess-cs201-l12", "sess-cs201-l12", "12 MAY", "May 2025", "CS201", "software engineering", "10:02 AM · Room B204", "Present"),
        ("hist-2", None, "09 MAY", "May 2025", "CS305", "Database Systems", "9:01 AM · Room A103", "Present"),
        ("hist-3", None, "07 MAY", "May 2025", "CS312", "Computer Networks", "No check-in recorded", "Absent"),
        ("hist-4", None, "05 MAY", "May 2025", "CS201", "Advanced Algorithms", "10:00 AM · Room B204", "Present"),
        ("hist-5", None, "28 APR", "April 2025", "CS201", "software engineering", "10:01 AM · Room B204", "Present"),
        ("hist-6", None, "24 APR", "April 2025", "CS305", "Database Systems", "9:04 AM · Room A103", "Present"),
        ("hist-7", None, "19 APR", "April 2025", "CS312", "Computer Networks", "No check-in recorded", "Absent"),
    ]
    for row in history_rows:
        conn.execute(
            """
            INSERT INTO history (
                id, student_user_id, session_id, date_label, month, course_code, course_title, time_label, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (row[0], omar_id, row[1], row[2], row[3], row[4], row[5], row[6], row[7]),
        )

    conn.execute(
        "INSERT INTO attendance_baselines (student_user_id, attended_offset, total_offset) VALUES (?, 20, 21)",
        (omar_id,),
    )

    conn.execute(
        """
        INSERT INTO audit_log (
            id, session_id, student_name, student_badge_id, from_status, to_status, reason, editor, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            "aud-1",
            "sess-cs201-l12",
            "omar khairalla",
            "812747923",
            "Absent",
            "Absent",
            "Pending review",
            "Dr. Aya",
            "12 May 2025, 10:18 AM",
        ),
    )

    notes = [
        ("n1", "student", omar_id, "CS201 check-in open", "software engineering · Room B204 closes at 10:15 AM.", "10:00 AM"),
        ("n2", "student", omar_id, "Attendance streak: 92%", "You are on track across all 3 courses this semester.", "Yesterday"),
        ("n3", "professor", professor_id, "42 of 48 checked in", "CS201 · Lecture 12 live check-in is active.", "10:04 AM"),
        ("n4", "professor", professor_id, "1 record flagged for review", "omar khairalla (812747923) reported late arrival.", "10:18 AM"),
    ]
    for note in notes:
        conn.execute(
            """
            INSERT INTO notifications (id, role, user_id, title, body, time_label)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            note,
        )

    trends = [("L8", 83), ("L9", 88), ("L10", 90), ("L11", 85)]
    for code in course_ids:
        for order, (label, pct) in enumerate(trends):
            conn.execute(
                "INSERT INTO course_trends (course_code, label, pct, sort_order) VALUES (?, ?, ?, ?)",
                (code, label, pct, order),
            )


def user_by_email(conn, email):
    return conn.execute("SELECT * FROM users WHERE email = ? COLLATE NOCASE", (email.strip(),)).fetchone()


def user_by_id(conn, user_id):
    return conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()


def create_token(conn, user_id):
    token = secrets.token_urlsafe(32)
    conn.execute(
        "INSERT INTO auth_tokens (token, user_id, created_at) VALUES (?, ?, ?)",
        (token, user_id, datetime.utcnow().isoformat(timespec="seconds") + "Z"),
    )
    return token


def user_for_token(conn, token):
    if not token:
        return None
    row = conn.execute(
        """
        SELECT users.* FROM auth_tokens
        JOIN users ON users.id = auth_tokens.user_id
        WHERE auth_tokens.token = ?
        """,
        (token,),
    ).fetchone()
    return row


def delete_token(conn, token):
    conn.execute("DELETE FROM auth_tokens WHERE token = ?", (token,))


def create_student(conn, full_name, student_id, email, password):
    existing = user_by_email(conn, email)
    if existing:
        raise ValueError("An account with that email already exists.")
    taken = conn.execute(
        "SELECT id FROM users WHERE student_id = ? OR badge_id = ?",
        (student_id, student_id),
    ).fetchone()
    if taken:
        raise ValueError("That student ID is already registered.")
    badge = student_id if student_id.upper().startswith("ST-") else f"ST-{student_id}"
    if conn.execute("SELECT id FROM users WHERE badge_id = ?", (badge,)).fetchone():
        badge = f"ST-{student_id}-{secrets.token_hex(2).upper()}"
    cur = conn.execute(
        """
        INSERT INTO users (role, full_name, email, password_hash, student_id, badge_id, university)
        VALUES ('student', ?, ?, ?, ?, ?, 'Northbridge University')
        """,
        (full_name, email.strip(), hash_password(password), student_id, badge),
    )
    user_id = cur.lastrowid
    courses = conn.execute("SELECT id FROM courses").fetchall()
    for course in courses:
        conn.execute(
            "INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)",
            (user_id, course["id"]),
        )
    live_sessions = conn.execute("SELECT id FROM sessions WHERE status = 'live'").fetchall()
    for session in live_sessions:
        conn.execute(
            """
            INSERT INTO roster (session_id, student_user_id, badge_id, name, status, check_in_time, note)
            VALUES (?, ?, ?, ?, 'Pending', 'No check-in', '')
            """,
            (session["id"], user_id, badge, full_name),
        )
    return user_by_id(conn, user_id)


def record_password_reset(conn, email):
    user = user_by_email(conn, email)
    if not user:
        return False
    conn.execute(
        "INSERT INTO password_resets (email, created_at) VALUES (?, ?)",
        (email.strip(), datetime.utcnow().isoformat(timespec="seconds") + "Z"),
    )
    return True


def _courses(conn):
    rows = conn.execute("SELECT * FROM courses ORDER BY code").fetchall()
    return [
        {"code": r["code"], "title": r["title"], "instructor": r["instructor"], "room": r["room"]}
        for r in rows
    ]


def _roster_for_session(conn, session_id, only_user_id=None):
    sql = "SELECT * FROM roster WHERE session_id = ?"
    params = [session_id]
    if only_user_id is not None:
        sql += " AND student_user_id = ?"
        params.append(only_user_id)
    sql += " ORDER BY CASE status WHEN 'Present' THEN 0 WHEN 'Late' THEN 1 WHEN 'Absent' THEN 2 ELSE 3 END, name"
    rows = conn.execute(sql, params).fetchall()
    return [
        {
            "id": r["badge_id"],
            "name": r["name"],
            "status": r["status"],
            "time": r["check_in_time"],
            "note": r["note"] or "",
        }
        for r in rows
    ]


def _sessions(conn, roster_user_id=None, full_roster=True):
    rows = conn.execute(
        """
        SELECT sessions.*, courses.code AS course_code, courses.title AS course_title
        FROM sessions
        JOIN courses ON courses.id = sessions.course_id
        ORDER BY CASE sessions.status WHEN 'live' THEN 0 WHEN 'scheduled' THEN 1 ELSE 2 END,
                 sessions.session_date, sessions.start_time
        """
    ).fetchall()
    result = []
    for r in rows:
        roster = _roster_for_session(conn, r["id"], None if full_roster else roster_user_id)
        result.append(
            {
                "id": r["id"],
                "courseCode": r["course_code"],
                "courseTitle": r["course_title"],
                "sessionTitle": r["session_title"],
                "date": r["session_date"],
                "startTime": r["start_time"],
                "endTime": r["end_time"],
                "closesAt": r["closes_at"],
                "windowMinutes": r["window_minutes"],
                "location": r["location"],
                "code": r["code"],
                "status": r["status"],
                "roster": roster,
            }
        )
    return result


def _history(conn, user_id):
    rows = conn.execute(
        """
        SELECT * FROM history
        WHERE student_user_id = ?
        ORDER BY id DESC
        """,
        (user_id,),
    ).fetchall()
    return [
        {
            "id": r["id"],
            "dateLabel": r["date_label"],
            "month": r["month"],
            "courseCode": r["course_code"],
            "courseTitle": r["course_title"],
            "timeLabel": r["time_label"],
            "status": r["status"],
        }
        for r in rows
    ]


def student_stats(conn, user_id):
    history = _history(conn, user_id)
    may = [h for h in history if h["month"] == "May 2025"]
    present = sum(1 for h in may if h["status"] in ("Present", "Late"))
    baseline = conn.execute(
        "SELECT attended_offset, total_offset FROM attendance_baselines WHERE student_user_id = ?",
        (user_id,),
    ).fetchone()
    attended_offset = baseline["attended_offset"] if baseline else 0
    total_offset = baseline["total_offset"] if baseline else 0
    attended = attended_offset + present
    total = total_offset + len(may)
    rate = round((attended / total) * 100) if total else 0
    return {"attended": attended, "total": total, "absent": total - attended, "rate": rate}


def _profile_student(user):
    first = user["full_name"].split()[0] if user and user["full_name"] else ""
    return {
        "firstName": first,
        "fullName": user["full_name"] if user else "",
        "studentId": user["student_id"] or "" if user else "",
        "displayBadgeId": user["badge_id"] or "" if user else "",
        "email": user["email"] if user else "",
        "university": user["university"] if user else "Northbridge University",
    }


def _profile_professor(user):
    if not user:
        return {"name": "", "email": "", "department": "", "university": "Northbridge University"}
    return {
        "name": user["full_name"],
        "email": user["email"],
        "department": user["department"] or "",
        "university": user["university"],
    }


def _campus_date(sessions):
    raw = "12 May 2025"
    for session in sessions:
        if session["status"] == "live" and session["date"]:
            raw = session["date"]
            break
    else:
        if sessions and sessions[0]["date"]:
            raw = sessions[0]["date"]
    try:
        parsed = datetime.strptime(raw, "%d %B %Y")
        return parsed.strftime("%A, %d %b").upper()
    except ValueError:
        return raw.upper()


def _receipt(conn, user_id):
    row = conn.execute(
        """
        SELECT history.*, sessions.location, sessions.session_date
        FROM history
        LEFT JOIN sessions ON sessions.id = history.session_id
        WHERE history.student_user_id = ? AND history.status IN ('Present', 'Late')
        ORDER BY history.rowid DESC
        LIMIT 1
        """,
        (user_id,),
    ).fetchone()
    if not row:
        return None
    room = row["location"]
    if not room and "·" in row["time_label"]:
        room = row["time_label"].split("·", 1)[1].strip()
    recorded_time = row["time_label"].split("·")[0].strip()
    date_part = row["session_date"] or row["month"]
    return {
        "courseTitle": row["course_title"],
        "courseCode": row["course_code"],
        "room": room or "",
        "recordedAt": f"{date_part}, {recorded_time}",
        "identityStatus": "Verified",
    }


def _dashboard(conn):
    sessions_today = conn.execute(
        "SELECT COUNT(*) AS n FROM sessions WHERE session_date = (SELECT session_date FROM sessions WHERE status = 'live' LIMIT 1)"
    ).fetchone()["n"]
    enrolled = conn.execute("SELECT COUNT(*) AS n FROM users WHERE role = 'student'").fetchone()["n"]
    return {"sessionsToday": sessions_today, "enrolledStudents": enrolled}


def _trend(conn, course_code, live_rate):
    rows = conn.execute(
        """
        SELECT label, pct FROM course_trends
        WHERE course_code = ?
        ORDER BY sort_order
        """,
        (course_code,),
    ).fetchall()
    trend = [{"label": r["label"], "pct": r["pct"]} for r in rows]
    trend.append({"label": "L12", "pct": live_rate, "latest": True})
    return trend


def empty_state():
    return {
        "role": None,
        "student": _profile_student(None),
        "professor": _profile_professor(None),
        "courses": [],
        "sessions": [],
        "activeSessionId": None,
        "studentHistory": [],
        "studentStats": {"attended": 0, "total": 0, "absent": 0, "rate": 0},
        "auditLog": [],
        "notifications": [],
        "dashboard": {"sessionsToday": 0, "enrolledStudents": 0},
        "trend": [],
        "campusDate": "MONDAY, 12 MAY",
        "lastCheckInReceipt": None,
    }


def build_state(conn, user=None):
    courses = _courses(conn)
    if user is None:
        state = empty_state()
        state["courses"] = courses
        return state

    full_roster = user["role"] == "professor"
    sessions = _sessions(conn, roster_user_id=user["id"], full_roster=full_roster)
    active = next((s["id"] for s in sessions if s["status"] == "live"), sessions[0]["id"] if sessions else None)
    notifications = conn.execute(
        """
        SELECT * FROM notifications
        WHERE role = ? AND (user_id IS NULL OR user_id = ?)
        ORDER BY rowid DESC
        """,
        (user["role"], user["id"]),
    ).fetchall()
    audit = []
    if user["role"] == "professor":
        audit_rows = conn.execute("SELECT * FROM audit_log ORDER BY rowid DESC").fetchall()
        audit = [
            {
                "id": r["id"],
                "studentName": r["student_name"],
                "studentId": r["student_badge_id"],
                "fromStatus": r["from_status"],
                "toStatus": r["to_status"],
                "reason": r["reason"],
                "editor": r["editor"],
                "timestamp": r["timestamp"],
            }
            for r in audit_rows
        ]

    student_user = user if user["role"] == "student" else None
    professor_user = user if user["role"] == "professor" else None
    stats = student_stats(conn, user["id"]) if student_user else {"attended": 0, "total": 0, "absent": 0, "rate": 0}
    live = next((s for s in sessions if s["id"] == active), None)
    live_rate = 0
    if live and live["roster"]:
        checked = sum(1 for r in live["roster"] if r["status"] in ("Present", "Late"))
        live_rate = round((checked / len(live["roster"])) * 100)
    course_code = live["courseCode"] if live else "CS201"

    return {
        "role": user["role"],
        "student": _profile_student(student_user),
        "professor": _profile_professor(professor_user),
        "courses": courses,
        "sessions": sessions,
        "activeSessionId": active,
        "studentHistory": _history(conn, user["id"]) if student_user else [],
        "studentStats": stats,
        "auditLog": audit,
        "notifications": [
            {"id": n["id"], "role": n["role"], "title": n["title"], "body": n["body"], "time": n["time_label"]}
            for n in notifications
        ],
        "dashboard": _dashboard(conn),
        "trend": _trend(conn, course_code, live_rate) if user["role"] == "professor" else [],
        "campusDate": _campus_date(sessions),
        "lastCheckInReceipt": _receipt(conn, user["id"]) if student_user else None,
    }


def add_minutes(start_time, minutes):
    match = re.match(r"(\d{1,2}):(\d{2})\s*(AM|PM)", start_time.strip(), re.I)
    if not match:
        return start_time
    hour = int(match.group(1)) % 12
    if match.group(3).upper() == "PM":
        hour += 12
    total = hour * 60 + int(match.group(2)) + int(minutes)
    total %= 24 * 60
    hour24, mins = divmod(total, 60)
    suffix = "AM" if hour24 < 12 else "PM"
    hour12 = hour24 % 12 or 12
    return f"{hour12}:{mins:02d} {suffix}"


def create_session(conn, professor, payload):
    course = conn.execute("SELECT * FROM courses WHERE code = ?", (payload["courseCode"],)).fetchone()
    if not course:
        raise ValueError("Unknown course.")
    window = int(payload.get("windowMinutes") or 15)
    start = payload["startTime"].strip()
    prefix = course["code"][:3].upper()
    code = f"{prefix}-{secrets.randbelow(9000) + 1000}"
    session_id = f"sess-{secrets.token_hex(6)}"
    conn.execute(
        """
        INSERT INTO sessions (
            id, course_id, professor_id, session_title, session_date, start_time, end_time,
            closes_at, window_minutes, location, code, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'live')
        """,
        (
            session_id,
            course["id"],
            professor["id"],
            payload["sessionTitle"].strip() or "Lecture Session",
            payload["date"].strip(),
            start,
            payload["endTime"].strip(),
            add_minutes(start, window),
            window,
            payload["location"].strip() or course["room"],
            code,
        ),
    )
    enrolled = conn.execute(
        """
        SELECT users.* FROM enrollments
        JOIN users ON users.id = enrollments.student_id
        WHERE enrollments.course_id = ?
        ORDER BY users.full_name
        """,
        (course["id"],),
    ).fetchall()
    for student in enrolled:
        conn.execute(
            """
            INSERT INTO roster (session_id, student_user_id, badge_id, name, status, check_in_time, note)
            VALUES (?, ?, ?, ?, 'Pending', 'No check-in', '')
            """,
            (session_id, student["id"], student["badge_id"], student["full_name"]),
        )
    conn.execute(
        """
        INSERT INTO notifications (id, role, user_id, title, body, time_label)
        VALUES (?, 'professor', ?, ?, ?, ?)
        """,
        (
            f"n-{secrets.token_hex(4)}",
            professor["id"],
            f"Session {code} is live",
            f"{course['code']} · {course['title']} check-in is open.",
            datetime.now().strftime("%I:%M %p").lstrip("0"),
        ),
    )
    return session_id


def set_session_status(conn, session_id, status):
    if status not in ("live", "ended", "scheduled"):
        raise ValueError("Invalid session status.")
    updated = conn.execute("UPDATE sessions SET status = ? WHERE id = ?", (status, session_id)).rowcount
    if not updated:
        raise ValueError("Session not found.")


def check_in(conn, student, session_id=None, code=None):
    if code:
        session = conn.execute("SELECT * FROM sessions WHERE code = ? COLLATE NOCASE", (code.strip(),)).fetchone()
    else:
        session = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
    if not session:
        raise ValueError("No session found for that code.")
    if session["status"] != "live":
        raise ValueError("This session is not open for check-in.")
    course = conn.execute("SELECT * FROM courses WHERE id = ?", (session["course_id"],)).fetchone()
    enrolled = conn.execute(
        "SELECT 1 FROM enrollments WHERE student_id = ? AND course_id = ?",
        (student["id"], course["id"]),
    ).fetchone()
    if not enrolled:
        raise ValueError("You are not enrolled in this course.")
    now = datetime.now().strftime("%I:%M %p").lstrip("0")
    existing = conn.execute(
        "SELECT * FROM roster WHERE session_id = ? AND student_user_id = ?",
        (session["id"], student["id"]),
    ).fetchone()
    if existing:
        conn.execute(
            """
            UPDATE roster SET status = 'Present', check_in_time = ?, note = ''
            WHERE id = ?
            """,
            (now, existing["id"]),
        )
    else:
        conn.execute(
            """
            INSERT INTO roster (session_id, student_user_id, badge_id, name, status, check_in_time, note)
            VALUES (?, ?, ?, ?, 'Present', ?, '')
            """,
            (session["id"], student["id"], student["badge_id"], student["full_name"], now),
        )
    month_parts = session["session_date"].split()
    month = " ".join(month_parts[1:]) if len(month_parts) >= 3 else session["session_date"]
    day = month_parts[0] if month_parts else ""
    date_label = f"{int(day):02d} {month_parts[1][:3].upper()}" if len(month_parts) >= 2 and day.isdigit() else session["session_date"]
    found = conn.execute(
        "SELECT id FROM history WHERE student_user_id = ? AND session_id = ?",
        (student["id"], session["id"]),
    ).fetchone()
    hist_id = found["id"] if found else f"hist-{session['id']}-{student['id']}"
    time_label = f"{now} · {session['location']}"
    if found:
        conn.execute(
            "UPDATE history SET status = 'Present', time_label = ? WHERE id = ?",
            (time_label, hist_id),
        )
    else:
        conn.execute(
            """
            INSERT INTO history (
                id, student_user_id, session_id, date_label, month, course_code, course_title, time_label, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Present')
            """,
            (
                hist_id,
                student["id"],
                session["id"],
                date_label,
                month,
                course["code"],
                course["title"],
                time_label,
            ),
        )
    conn.execute(
        """
        INSERT INTO notifications (id, role, user_id, title, body, time_label)
        VALUES (?, 'student', ?, ?, ?, ?)
        """,
        (
            f"n-{secrets.token_hex(4)}",
            student["id"],
            f"{course['code']} check-in recorded",
            f"{course['title']} · {session['location']}",
            now,
        ),
    )
    return session["id"]


def correct_roster(conn, professor, session_id, badge_id, status, reason):
    if status not in ("Present", "Late", "Absent"):
        raise ValueError("Status must be Present, Late, or Absent.")
    row = conn.execute(
        "SELECT * FROM roster WHERE session_id = ? AND badge_id = ?",
        (session_id, badge_id),
    ).fetchone()
    if not row:
        raise ValueError("Student record not found.")
    prev = row["status"]
    now = datetime.now().strftime("%I:%M %p").lstrip("0")
    check_time = "No check-in" if status == "Absent" else now
    conn.execute(
        "UPDATE roster SET status = ?, note = ?, check_in_time = ? WHERE id = ?",
        (status, reason or "Manual correction", check_time, row["id"]),
    )
    session = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
    conn.execute(
        """
        INSERT INTO audit_log (
            id, session_id, student_name, student_badge_id, from_status, to_status, reason, editor, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            f"aud-{secrets.token_hex(4)}",
            session_id,
            row["name"],
            row["badge_id"],
            prev,
            status,
            reason or "Manual correction",
            professor["full_name"],
            f"{session['session_date']}, {now}",
        ),
    )
    if row["student_user_id"]:
        course = conn.execute("SELECT * FROM courses WHERE id = ?", (session["course_id"],)).fetchone()
        month_parts = session["session_date"].split()
        month = " ".join(month_parts[1:]) if len(month_parts) >= 3 else session["session_date"]
        day = month_parts[0] if month_parts else ""
        date_label = (
            f"{int(day):02d} {month_parts[1][:3].upper()}"
            if len(month_parts) >= 2 and day.isdigit()
            else session["session_date"]
        )
        time_label = "No check-in recorded" if status == "Absent" else f"{now} · {session['location']}"
        existing = conn.execute(
            "SELECT id FROM history WHERE student_user_id = ? AND session_id = ?",
            (row["student_user_id"], session_id),
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE history SET status = ?, time_label = ? WHERE id = ?",
                (status, time_label, existing["id"]),
            )
        else:
            conn.execute(
                """
                INSERT INTO history (
                    id, student_user_id, session_id, date_label, month, course_code, course_title, time_label, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"hist-{session_id}-{row['student_user_id']}",
                    row["student_user_id"],
                    session_id,
                    date_label,
                    month,
                    course["code"],
                    course["title"],
                    time_label,
                    status,
                ),
            )


def _period_matches(session_date, period):
    if period in ("Spring 2025", "May 2025 (All)"):
        if period == "Spring 2025":
            return True
        return "May" in session_date
    return session_date == period


def build_report(conn, course_label, period, student_name):
    code = course_label.split("·")[0].strip()
    sessions = conn.execute(
        """
        SELECT sessions.*, courses.code AS course_code, courses.title AS course_title
        FROM sessions JOIN courses ON courses.id = sessions.course_id
        WHERE courses.code = ?
        """,
        (code,),
    ).fetchall()
    matched = [s for s in sessions if _period_matches(s["session_date"], period)]
    if not matched:
        matched = list(sessions)
    rows = []
    for session in matched:
        roster = conn.execute(
            "SELECT * FROM roster WHERE session_id = ? ORDER BY name",
            (session["id"],),
        ).fetchall()
        for person in roster:
            if student_name and student_name != "All students" and person["name"] != student_name:
                continue
            rows.append(
                {
                    "id": person["badge_id"],
                    "name": person["name"],
                    "status": person["status"],
                    "time": person["check_in_time"],
                    "note": person["note"] or "",
                    "courseCode": session["course_code"],
                    "courseTitle": session["course_title"],
                    "date": session["session_date"],
                }
            )
    present = sum(1 for r in rows if r["status"] == "Present")
    late = sum(1 for r in rows if r["status"] == "Late")
    absent = sum(1 for r in rows if r["status"] not in ("Present", "Late"))
    total = len(rows)
    attended = present + late
    rate = round((attended / total) * 100) if total else 0
    live = next((s for s in sessions if s["status"] == "live"), sessions[0] if sessions else None)
    live_rate = rate
    if live:
        live_roster = conn.execute("SELECT status FROM roster WHERE session_id = ?", (live["id"],)).fetchall()
        if live_roster:
            checked = sum(1 for r in live_roster if r["status"] in ("Present", "Late"))
            live_rate = round((checked / len(live_roster)) * 100)
    return {
        "present": present,
        "late": late,
        "absent": absent,
        "total": total,
        "attended": attended,
        "rate": rate,
        "rows": rows,
        "trend": _trend(conn, code or "CS201", live_rate),
        "course": course_label,
        "period": period,
        "student": student_name or "All students",
    }
