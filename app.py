from flask import Flask, render_template, request, redirect, url_for
import sqlite3
from pathlib import Path

app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "notes.db"


def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)


@app.route("/", methods=["GET", "POST"])
def index():

    if request.method == "POST":
        note = request.form.get("note", "").strip()

        if note and len(note) <= 5000:
            with get_db_connection() as conn:
                conn.execute(
                    "INSERT INTO notes (content) VALUES (?)",
                    (note,)
                )

        return redirect(url_for("index"))

    with get_db_connection() as conn:
        notes = conn.execute(
            "SELECT * FROM notes ORDER BY id DESC"
        ).fetchall()

    return render_template("index.html", notes=notes)


@app.route("/delete/<int:note_id>", methods=["POST"])
def delete_note(note_id):
    with get_db_connection() as conn:
        conn.execute(
            "DELETE FROM notes WHERE id = ?",
            (note_id,)
        )

    return redirect(url_for("index"))


if __name__ == "__main__":
    init_db()
    app.run(debug=True)