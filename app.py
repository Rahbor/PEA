"""
Flask-based backend for a Pinterest-inspired image gallery.

This application provides a simple content management system where a
registered user (admin) can log in, upload images with titles and optional
categories, and serve them to the public site. Images are stored in
`static/uploads` and metadata is persisted in a local SQLite database.

Features:
- User authentication (admin login) using a session cookie.
- Image upload with title and category (only image files allowed).
- API endpoint for infinite scroll: paginated JSON feed of images, with
  optional search by title or category.
- Masonry-style gallery front-end (implemented in templates/static).
"""

import os
import sqlite3
import hashlib
from flask import (
    Flask, render_template, request, redirect, url_for, session,
    g, jsonify, flash
)
from werkzeug.utils import secure_filename


# Configuration
DATABASE = 'database.db'
UPLOAD_FOLDER = os.path.join('static', 'uploads')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
SECRET_KEY = 'change_this_secret_key'


# Initialize Flask app
app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.secret_key = SECRET_KEY


def get_db():
    """Open a new database connection if none exists for the current context."""
    if 'db' not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(error=None):
    """Close the database at the end of the request."""
    db = g.pop('db', None)
    if db is not None:
        db.close()


def init_db():
    """Create tables and ensure a default admin user exists."""
    db = get_db()
    # Create tables if they do not exist
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        );
        
        CREATE TABLE IF NOT EXISTS images (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            title TEXT NOT NULL,
            category TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """
    )
    # Create a default admin account if it doesn't exist
    cur = db.execute('SELECT id FROM users WHERE username = ?', ('admin',))
    if cur.fetchone() is None:
        # The default password is 'admin'. Use a secure hash for storage.
        password_hash = hashlib.sha256('admin'.encode('utf-8')).hexdigest()
        db.execute('INSERT INTO users (username, password) VALUES (?, ?)',
                   ('admin', password_hash))
    db.commit()


def allowed_file(filename: str) -> bool:
    """Check if the file has an allowed extension."""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


# Removed use of Flask.before_first_request for compatibility with older versions of Flask.
def setup_environment():
    """Ensure the upload folder exists and the database is initialized."""
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    init_db()


@app.route('/api/delete/<int:image_id>', methods=['DELETE'])
def api_delete_image(image_id):
    """Delete an image by its ID. Requires the user to be logged in.

    Removes the file from disk and its record from the database. Returns
    JSON with success or error message.
    """
    # Only allow deletion if a user is logged in
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    db = get_db()
    # Look up the filename for the given image ID
    row = db.execute('SELECT filename FROM images WHERE id = ?', (image_id,)).fetchone()
    if row is None:
        return jsonify({'error': 'Image not found'}), 404
    filename = row['filename']
    # Delete record from database
    db.execute('DELETE FROM images WHERE id = ?', (image_id,))
    db.commit()
    # Delete file from disk
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    try:
        os.remove(file_path)
    except OSError:
        # If the file is already missing, ignore
        pass
    return jsonify({'success': True})


@app.route('/')
def index():
    """Render the main page. The gallery is populated via JavaScript using the API."""
    return render_template('index.html', user=session.get('user'))


@app.route('/api/images')
def api_images():
    """Return a paginated list of images in JSON format with optional search."""
    page = int(request.args.get('page', 1))
    q = request.args.get('q', '').strip()
    per_page = 20
    offset = (page - 1) * per_page
    db = get_db()
    base_query = "SELECT id, filename, title, category FROM images"
    params = []
    # Apply search filter if query provided
    if q:
        base_query += " WHERE title LIKE ? OR category LIKE ?"
        like = f'%{q}%'
        params.extend([like, like])
    total_query = f"SELECT COUNT(*) FROM ({base_query})"
    # Add ordering and pagination
    query = f"{base_query} ORDER BY id DESC LIMIT ? OFFSET ?"
    params_with_limit = params + [per_page, offset]
    images = db.execute(query, params_with_limit).fetchall()
    total = db.execute(total_query, params).fetchone()[0]
    has_more = (page * per_page) < total
    return jsonify({
        'images': [
            {
                'id': row['id'],
                'filename': row['filename'],
                'title': row['title'],
                'category': row['category']
            }
            for row in images
        ],
        'has_more': has_more
    })


@app.route('/login', methods=['GET', 'POST'])
def login():
    """Display the login form and handle credential verification."""
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '')
        db = get_db()
        user = db.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
        if user and user['password'] == hashlib.sha256(password.encode('utf-8')).hexdigest():
            session['user'] = user['username']
            return redirect(url_for('index'))
        flash('Invalid username or password.', 'error')
    return render_template('login.html')


@app.route('/logout')
def logout():
    """Logout the current user and redirect to login."""
    session.pop('user', None)
    return redirect(url_for('login'))


@app.route('/upload', methods=['GET', 'POST'])
def upload():
    """Render the upload form and handle file uploads. Accessible only to logged-in users."""
    if 'user' not in session:
        return redirect(url_for('login'))
    if request.method == 'POST':
        file = request.files.get('file')
        title = request.form.get('title', '').strip()
        category = request.form.get('category', '').strip()
        # Validate inputs
        if not title or not file or file.filename == '' or not allowed_file(file.filename):
            flash('Please provide a title and choose a valid image file.', 'error')
            return redirect(request.url)
        filename = secure_filename(file.filename)
        save_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        # Save file to disk
        file.save(save_path)
        # Insert record into database
        db = get_db()
        db.execute(
            'INSERT INTO images (filename, title, category) VALUES (?, ?, ?)',
            (filename, title, category)
        )
        db.commit()
        flash('Image uploaded successfully.', 'success')
        return redirect(url_for('index'))
    return render_template('upload.html', user=session.get('user'))


if __name__ == '__main__':
    # Prepare environment before starting the server
    with app.app_context():
        setup_environment()
    # Run the development server. In production, use a WSGI server instead.
    app.run(host='0.0.0.0', port=5000, debug=True)