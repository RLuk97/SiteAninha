from datetime import timedelta
import hmac
import os
import uuid
from urllib.parse import urlsplit

from flask import Flask, request, jsonify, send_from_directory, session
from flask_cors import CORS
from werkzeug.utils import secure_filename

APP_PORT = int(os.getenv("PORT", "5000"))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ADMIN_USER = os.getenv("ADMIN_USER")
ADMIN_PASS = os.getenv("ADMIN_PASS")
ADMIN_SESSION_SECRET = os.getenv("ADMIN_SESSION_SECRET")

app = Flask(__name__)
app.secret_key = ADMIN_SESSION_SECRET
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Strict",
    SESSION_COOKIE_SECURE=os.getenv("FLASK_ENV") == "production",
    PERMANENT_SESSION_LIFETIME=timedelta(hours=8),
)
CORS(app)

@app.get("/api/health")
def health():
    return jsonify(ok=True, status="healthy")

@app.post("/api/auth/login")
def login():
    if not ADMIN_USER or not ADMIN_PASS or not ADMIN_SESSION_SECRET or len(ADMIN_SESSION_SECRET.encode("utf-8")) < 32:
        return jsonify(ok=False, message="Autenticação administrativa não configurada"), 503
    data = request.get_json(silent=True) or {}
    if not isinstance(data, dict):
        return jsonify(ok=False, message="Corpo da requisição inválido"), 400
    user = data.get("user", "")
    password = data.get("pass", "")
    if (
        isinstance(user, str)
        and isinstance(password, str)
        and hmac.compare_digest(user.encode("utf-8"), ADMIN_USER.encode("utf-8"))
        and hmac.compare_digest(password.encode("utf-8"), ADMIN_PASS.encode("utf-8"))
    ):
        session["admin_authenticated"] = True
        session.permanent = True
        return jsonify(ok=True, message="Login realizado"), 200
    return jsonify(ok=False, message="Usuário ou senha incorretos"), 401

@app.get("/api/auth/session")
def admin_session():
    if not ADMIN_SESSION_SECRET or len(ADMIN_SESSION_SECRET.encode("utf-8")) < 32:
        return jsonify(ok=False, message="Autenticação administrativa não configurada"), 503
    if not session.get("admin_authenticated"):
        return jsonify(ok=False, authenticated=False), 401
    return jsonify(ok=True, authenticated=True), 200

@app.post("/api/auth/logout")
def logout():
    if not ADMIN_SESSION_SECRET or len(ADMIN_SESSION_SECRET.encode("utf-8")) < 32:
        return jsonify(ok=False, message="Autenticação administrativa não configurada"), 503
    session.clear()
    return jsonify(ok=True, message="Sessão encerrada"), 200

@app.post("/api/upload")
def upload():
    if not ADMIN_SESSION_SECRET or len(ADMIN_SESSION_SECRET.encode("utf-8")) < 32:
        return jsonify(ok=False, message="Autenticação administrativa não configurada"), 503
    if not session.get("admin_authenticated"):
        return jsonify(ok=False, message="Sessão administrativa inválida ou expirada"), 401
    origin = request.headers.get("Origin")
    if origin:
        parsed_origin = urlsplit(origin)
        if parsed_origin.scheme not in ("http", "https") or parsed_origin.netloc.lower() != request.host.lower():
            return jsonify(ok=False, message="Origem da requisição não autorizada"), 403
    if "file" not in request.files:
        return jsonify(ok=False, message="Arquivo não enviado"), 400
    file = request.files["file"]
    if file.filename == "":
        return jsonify(ok=False, message="Nome de arquivo vazio"), 400
    filename = secure_filename(file.filename)
    name, ext = os.path.splitext(filename)
    unique = f"{name}-{uuid.uuid4().hex[:8]}{ext or '.png'}"
    save_path = os.path.join(UPLOAD_DIR, unique)
    file.save(save_path)
    url = f"http://localhost:{APP_PORT}/uploads/{unique}"
    return jsonify(ok=True, url=url, filename=unique), 200

@app.get("/uploads/<path:filename>")
def serve_upload(filename):
    return send_from_directory(UPLOAD_DIR, filename)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=APP_PORT, debug=False)
