"""SecureVault - Flask backend. Files are processed in memory; only metadata is logged."""
import io, json, os, time, threading
from flask import Flask, render_template, request, send_file, jsonify, abort
from werkzeug.utils import secure_filename
from crypto_engine import encrypt_bytes, decrypt_bytes, sha256_hex, EXT

MAX_MB = 50
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_MB * 1024 * 1024
HIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "history.json")
lock = threading.Lock()
PAGES = {"dashboard": "Dashboard", "encrypt": "Encrypt Files", "decrypt": "Decrypt Files",
         "history": "File History", "security": "Security Overview", "settings": "Settings"}


def load():
    try:
        with open(HIST) as f:
            return json.load(f)
    except Exception:
        return []


def log(name, op, size, ok):
    with lock:
        h = load()
        h.insert(0, {"name": name, "op": op, "size": size, "ok": ok,
                     "time": time.strftime("%Y-%m-%d %H:%M:%S")})
        with open(HIST, "w") as f:
            json.dump(h[:500], f)


@app.route("/")
@app.route("/<page>")
def view(page="dashboard"):
    if page not in PAGES:
        abort(404)
    return render_template("index.html", page=page, title=PAGES[page], pages=PAGES, max_mb=MAX_MB)


@app.route("/api/process", methods=["POST"])
def process():
    mode, pw, f = request.form.get("mode"), request.form.get("password", ""), request.files.get("file")
    if mode not in ("encrypt", "decrypt"):
        return jsonify(error="Invalid operation."), 400
    if not f or not f.filename:
        return jsonify(error="Please choose a file."), 400
    if not pw:
        return jsonify(error="Please enter a password."), 400
    name, data = secure_filename(f.filename) or "file", f.read()
    try:
        if mode == "encrypt":
            out, oname = encrypt_bytes(data, pw), name + EXT
        else:
            out = decrypt_bytes(data, pw)
            oname = name[:-len(EXT)] if name.endswith(EXT) else name + ".decrypted"
    except ValueError as e:
        log(name, mode, len(data), False)
        return jsonify(error=str(e)), 400
    log(name, mode, len(data), True)
    r = send_file(io.BytesIO(out), as_attachment=True, download_name=oname, mimetype="application/octet-stream")
    r.headers.update({"X-Filename": oname, "X-Output-SHA256": sha256_hex(out)})
    return r


@app.route("/api/history", methods=["GET", "DELETE"])
def history():
    if request.method == "DELETE":
        with lock:
            with open(HIST, "w") as f:
                json.dump([], f)
        return jsonify(ok=True)
    return jsonify(load())


@app.route("/api/stats")
def stats():
    h = load()
    ok = [x for x in h if x["ok"]]
    return jsonify(enc=sum(x["op"] == "encrypt" for x in ok), dec=sum(x["op"] == "decrypt" for x in ok),
                   ok=len(ok), total=len(h), recent=h[:5])


@app.errorhandler(413)
def big(_):
    return jsonify(error=f"File too large (max {MAX_MB} MB)."), 413


if __name__ == "__main__":
    app.run(debug=True)
