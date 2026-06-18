import os
from flask import Flask, send_from_directory


app = Flask(__name__, static_url_path='', static_folder='.')


@app.route('/')
def index():
    if os.path.exists('index.html'):
        return app.send_static_file('index.html')
    else:
        return "Error: index.html file was not found in the root folder!", 404


@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory('.', filename)

if __name__ == '__main__':
    print("--------------------------------------------------")
    print("GlowPlay Music Player Single-Folder Server Ready!")
    print("Open in your browser: http://localhost:3000")
    print("--------------------------------------------------")
    app.run(host='127.0.0.1', port=3000, debug=True)