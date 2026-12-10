"""Crypto engine: AES-256-GCM + Scrypt key derivation."""
import os
import base64
import hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt
from cryptography.exceptions import InvalidTag

MAGIC = b"SFES1"
SALT_SIZE = 16
NONCE_SIZE = 12
EXT = ".enc"


def derive_key(password: str, salt: bytes) -> bytes:
    kdf = Scrypt(salt=salt, length=32, n=2**15, r=8, p=1)
    return kdf.derive(password.encode("utf-8"))


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _encrypt_raw(data: bytes, password: str) -> bytes:
    salt, nonce = os.urandom(SALT_SIZE), os.urandom(NONCE_SIZE)
    key = derive_key(password, salt)
    return MAGIC + salt + nonce + AESGCM(key).encrypt(nonce, data, MAGIC)


def _decrypt_raw(blob: bytes, password: str) -> bytes:
    header = len(MAGIC) + SALT_SIZE + NONCE_SIZE
    if len(blob) < header or blob[:len(MAGIC)] != MAGIC:
        raise ValueError("This is not a file created by this program.")
    salt = blob[len(MAGIC):len(MAGIC) + SALT_SIZE]
    nonce = blob[len(MAGIC) + SALT_SIZE:header]
    key = derive_key(password, salt)
    try:
        return AESGCM(key).decrypt(nonce, blob[header:], MAGIC)
    except InvalidTag:
        raise ValueError("Wrong password, or the file was changed/corrupted.")


# ---- Armored text format (like PGP): Base64 between header and footer ----
HEAD = "-----BEGIN SECUREVAULT ENCRYPTED FILE-----"
FOOT = "-----END SECUREVAULT ENCRYPTED FILE-----"


def armor(raw: bytes) -> bytes:
    b64 = base64.b64encode(raw).decode("ascii")
    lines = [b64[i:i + 64] for i in range(0, len(b64), 64)]
    head = [HEAD, "Version: SecureVault 1.0", "Cipher: AES-256-GCM", "KDF: Scrypt", ""]
    return ("\n".join(head + lines + [FOOT]) + "\n").encode("ascii")


def dearmor(blob: bytes) -> bytes:
    """Accepts armored text; raw binary (older files) is passed through unchanged."""
    if HEAD.encode() not in blob[:200]:
        return blob
    try:
        lines = blob.decode("ascii").replace("\r", "").split("\n")
        body = "".join(l.strip() for l in lines[lines.index(HEAD) + 1:lines.index(FOOT)]
                       if l.strip() and ":" not in l)
        return base64.b64decode(body, validate=True)
    except Exception:
        raise ValueError("The encrypted file is damaged or incomplete.")


def encrypt_bytes(data: bytes, password: str) -> bytes:
    return armor(_encrypt_raw(data, password))


def decrypt_bytes(blob: bytes, password: str) -> bytes:
    return _decrypt_raw(dearmor(blob), password)
