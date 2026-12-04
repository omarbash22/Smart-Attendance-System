"""Attendly API and static file server. Uses only the Python standard library."""

import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

import db

HOST = "127.0.0.1"
PORT = 8080
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _json(handler, status, payload):
    body = json.dumps(payload).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler._cors()
    handler.end_headers()
    handler.wfile.write(body)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self._api_get(parsed)
            return
        self._static(parsed.path)

    def do_POST(self):
        parsed = urlparse(self.path)
        if not parsed.path.startswith("/api/"):
            _json(self, 404, {"error": "Not found"})
            return
        self._api_post(parsed)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/auth/logout":
            token = self._token()
            db.transaction(lambda conn: db.delete_token(conn, token))
            _json(self, 200, {"ok": True})
            return
        _json(self, 404, {"error": "Not found"})

    def _token(self):
        header = self.headers.get("Authorization", "")
        if header.lower().startswith("bearer "):
            return header[7:].strip()
        return ""

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            data = json.loads(raw.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            data = None
        return data if isinstance(data, dict) else None

    def _user(self, conn):
        return db.user_for_token(conn, self._token())

    def _require_user(self, conn, role=None):
        user = self._user(conn)
        if not user:
            raise PermissionError("Sign in required.")
        if role and user["role"] != role:
            raise PermissionError("This action is not available for your account.")
        return user

    def _api_get(self, parsed):
        if parsed.path == "/api/health":
            _json(self, 200, {"ok": True, "service": "attendly"})
            return
        if parsed.path == "/api/state":
            def load(conn):
                return db.build_state(conn, self._user(conn))
            _json(self, 200, {"state": db.transaction(load)})
            return
        if parsed.path == "/api/reports":
            self._report(parsed, as_csv=False)
            return
        if parsed.path == "/api/reports.csv":
            self._report(parsed, as_csv=True)
            return
        _json(self, 404, {"error": "Not found"})

    def _report(self, parsed, as_csv):
        query = parse_qs(parsed.query)
        course = (query.get("course") or ["CS201 · software engineering"])[0]
        period = (query.get("period") or ["12 May 2025"])[0]
        student = (query.get("student") or ["All students"])[0]

        def run(conn):
            self._require_user(conn, "professor")
            return db.build_report(conn, course, period, student)

        try:
            report = db.transaction(run)
        except PermissionError as exc:
            _json(self, 401, {"error": str(exc)})
            return
        if as_csv:
            lines = ["Student ID,Student Name,Course,Date,Status,Check-in Time,Notes"]
            for row in report["rows"]:
                cells = [
                    row["id"],
                    row["name"],
                    f"{row['courseCode']} {row['courseTitle']}",
                    row["date"],
                    row["status"],
                    row["time"],
                    row["note"],
                ]
                lines.append(",".join('"' + str(cell).replace('"', '""') + '"' for cell in cells))
            body = ("\n".join(lines) + "\n").encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/csv; charset=utf-8")
            self.send_header("Content-Disposition", "attachment; filename=attendly-report.csv")
            self.send_header("Content-Length", str(len(body)))
            self._cors()
            self.end_headers()
            self.wfile.write(body)
            return
        _json(self, 200, {"report": report})

    def _api_post(self, parsed):
        payload = self._read_json()
        if payload is None:
            _json(self, 400, {"error": "Expected a JSON body."})
            return
        path = parsed.path
        try:
            if path == "/api/auth/login":
                self._login(payload)
            elif path == "/api/auth/signup":
                self._signup(payload)
            elif path == "/api/auth/forgot-password":
                self._forgot(payload)
            elif path == "/api/sessions":
                self._create_session(payload)
            elif path == "/api/sessions/status":
                self._session_status(payload)
            elif path == "/api/checkins":
                self._checkin(payload)
            elif path == "/api/roster/corrections":
                self._correct(payload)
            elif path == "/api/dev/reset":
                db.reset_database()
                _json(self, 200, {"ok": True, "state": db.transaction(lambda conn: db.build_state(conn, None))})
            else:
                _json(self, 404, {"error": "Not found"})
        except PermissionError as exc:
            _json(self, 401, {"error": str(exc)})
        except ValueError as exc:
            _json(self, 400, {"error": str(exc)})

    def _login(self, payload):
        email = str(payload.get("email") or "").strip()
        password = str(payload.get("password") or "")
        if "@" not in email or len(password) < 4:
            raise ValueError("Enter a valid email and password.")

        def run(conn):
            user = db.user_by_email(conn, email)
            if not user or not db.verify_password(password, user["password_hash"]):
                return None
            token = db.create_token(conn, user["id"])
            return {"token": token, "state": db.build_state(conn, user)}

        result = db.transaction(run)
        if not result:
            _json(self, 401, {"error": "Email or password is incorrect."})
            return
        _json(self, 200, result)

    def _signup(self, payload):
        full_name = str(payload.get("fullName") or "").strip()
        student_id = str(payload.get("studentId") or "").strip()
        email = str(payload.get("email") or "").strip()
        password = str(payload.get("password") or "")
        if not full_name or not student_id or "@" not in email:
            raise ValueError("Please enter your name, student ID, and valid university email.")
        if len(password) < 8:
            raise ValueError("Password must be at least 8 characters.")

        def run(conn):
            user = db.create_student(conn, full_name, student_id, email, password)
            token = db.create_token(conn, user["id"])
            return {"token": token, "state": db.build_state(conn, user)}

        _json(self, 201, db.transaction(run))

    def _forgot(self, payload):
        email = str(payload.get("email") or "").strip()
        if "@" not in email:
            raise ValueError("Enter a valid university email.")

        def run(conn):
            db.record_password_reset(conn, email)

        db.transaction(run)
        _json(self, 200, {"ok": True, "message": "If that email is registered, a reset request was saved."})

    def _create_session(self, payload):
        required = ("courseCode", "sessionTitle", "date", "startTime", "endTime", "location")
        if any(not str(payload.get(key) or "").strip() for key in required):
            raise ValueError("Fill in every session field.")

        def run(conn):
            professor = self._require_user(conn, "professor")
            session_id = db.create_session(conn, professor, payload)
            state = db.build_state(conn, professor)
            state["activeSessionId"] = session_id
            return state

        _json(self, 201, {"state": db.transaction(run)})

    def _session_status(self, payload):
        session_id = str(payload.get("sessionId") or "")
        status = str(payload.get("status") or "")

        def run(conn):
            professor = self._require_user(conn, "professor")
            db.set_session_status(conn, session_id, status)
            return db.build_state(conn, professor)

        _json(self, 200, {"state": db.transaction(run)})

    def _checkin(self, payload):
        def run(conn):
            student = self._require_user(conn, "student")
            db.check_in(conn, student, payload.get("sessionId"), payload.get("code"))
            return db.build_state(conn, student)

        _json(self, 200, {"state": db.transaction(run)})

    def _correct(self, payload):
        def run(conn):
            professor = self._require_user(conn, "professor")
            db.correct_roster(
                conn,
                professor,
                str(payload.get("sessionId") or ""),
                str(payload.get("studentId") or ""),
                str(payload.get("status") or ""),
                str(payload.get("reason") or "").strip(),
            )
            return db.build_state(conn, professor)

        _json(self, 200, {"state": db.transaction(run)})

    def _static(self, path):
        rel = unquote(path.split("?", 1)[0])
        if rel in ("", "/"):
            rel = "/index.html"
        target = os.path.realpath(os.path.join(PROJECT_ROOT, rel.lstrip("/")))
        root = os.path.realpath(PROJECT_ROOT)
        if not target.startswith(root):
            self.send_error(403)
            return
        relative = os.path.relpath(target, root)
        if relative == "backend" or relative.startswith("backend" + os.sep):
            self.send_error(404)
            return
        if not os.path.isfile(target):
            self.send_error(404)
            return
        mime, _ = mimetypes.guess_type(target)
        with open(target, "rb") as handle:
            body = handle.read()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)


def main():
    db.transaction(lambda conn: None)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Attendly is running at http://{HOST}:{PORT}")
    print("Student demo: omar@gmail.com / password123")
    print("Professor demo: aya@due.com / password123")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
        server.server_close()


if __name__ == "__main__":
    main()
