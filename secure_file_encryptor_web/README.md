# Secure File Encryption & Decryption System (Web)

AES-256-GCM + Scrypt, Flask backend, HTML/CSS/JS frontend.

## Run in VS Code
1. Open this folder in VS Code (File > Open Folder).
2. Open the terminal (Ctrl + `) and run:
   ```
   python -m venv venv
   venv\Scripts\activate        (Windows)   |   source venv/bin/activate  (Mac/Linux)
   pip install -r requirements.txt
   python app.py
   ```
3. Open http://127.0.0.1:5000 in your browser.

## Structure
- crypto_engine.py  - encryption / decryption logic
- app.py            - Flask server
- templates/index.html - frontend
