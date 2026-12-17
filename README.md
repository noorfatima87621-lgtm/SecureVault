# SecureVault

**Secure File Encryption & Decryption System**: an Information Security project built with Python and Flask.

SecureVault locks any file with a password using authenticated AES-256-GCM encryption. Everything runs on your own computer: files are processed in memory, never stored on the server, and the password is never saved.

## Features

- **AES-256-GCM encryption** that hides the data and detects any tampering
- **Password-based keys** using Scrypt with a random salt, so the password is never used directly as the key
- **Random nonce for every file**, so encrypting the same file twice gives different output
- **Armored text output** (Base64 between header and footer lines, similar to PGP), so `.enc` files are plain ASCII and easy to share
- **Wrong-password and tamper detection** with clear error messages
- **SHA-256 fingerprint** shown after each operation
- **Password strength meter** and show/hide password
- **File history** with search and filter (metadata only: name, size, time, status; never contents or passwords)
- **Animated, responsive web interface** with dashboard, encrypt, decrypt, history, security overview and settings pages
- **50 MB** upload limit per file

## Run it

You need Python 3.10 or newer.

```bash
git clone https://github.com/noorfatima87621-lgtm/SecureVault.git
cd SecureVault/secure_file_encryptor_web
pip install -r requirements.txt
python app.py
```

Then open **http://127.0.0.1:5000** in your browser. Press `Ctrl + C` in the terminal to stop the server.

On Windows, use `py` instead of `python` if the first command is not recognized.

## How to use

**Encrypt**
1. Open **Encrypt Files** in the sidebar.
2. Drag in a file or click to browse.
3. Enter a password and click **Encrypt File**.
4. Click **Download Encrypted File** to get your `.enc` file.

**Decrypt**
1. Open **Decrypt Files**.
2. Upload the `.enc` file and enter the same password.
3. Click **Decrypt File**, then **Download Original File**.

If you forget the password, the file cannot be recovered.

## How it works

```
Password + random salt --> Scrypt --> 256-bit key
File + key + random nonce --> AES-256-GCM --> ciphertext + authentication tag
salt + nonce + ciphertext --> Base64 --> armored .enc file
```

An encrypted file looks like this:

```
-----BEGIN SECUREVAULT ENCRYPTED FILE-----
Version: SecureVault 1.0
Cipher: AES-256-GCM
KDF: Scrypt

U0ZFUzGLj9eccfGD3NPm0c6wgrydTE1/T65fSNHs2mPpnnwSisaQr74ByDHCNuVk
...
-----END SECUREVAULT ENCRYPTED FILE-----
```

On decryption, the salt and nonce are read from the file, the key is rebuilt from the password, and AES-GCM verifies the authentication tag. A wrong password or even a one-character change makes decryption fail instead of returning corrupted data.

## Technologies

| Part | Technology |
|---|---|
| Language | Python |
| Web framework | Flask |
| Encryption | AES-256-GCM (`cryptography` library) |
| Key derivation | Scrypt (N=2^15, r=8, p=1), 16-byte random salt |
| Nonce | 12-byte random value per encryption |
| Output format | Base64 armored text |
| Integrity | GCM authentication tag, SHA-256 fingerprint |
| Frontend | HTML, CSS, JavaScript, SVG animations |
| Storage | JSON file for history metadata only |

## Project structure

```
secure_file_encryptor_web/
├── app.py              # Flask server and API endpoints
├── crypto_engine.py    # Encryption, decryption and armor/dearmor
├── requirements.txt
├── static/
│   ├── style.css       # Design system
│   ├── anim.css        # Animations
│   └── app.js          # Frontend logic
└── templates/
    └── index.html      # Pages
```

## Security notes and limitations

- Security depends on your password. A weak password is the weakest link, so use a long, unique one.
- The app is designed to run locally. If you deploy it on a network, serve it over HTTPS, because files and passwords are sent to the server.
- Files are processed fully in memory, which is why the upload size is limited.
- This is a learning project and has not had an independent security audit.

