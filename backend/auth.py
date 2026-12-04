"""Portfolio DB — auth helpers (PBKDF2 password hashing, session tokens)."""

import hashlib
import hmac
import secrets

PBKDF2_ITERATIONS = 120_000


def random_token(nbytes=32):
    return secrets.token_hex(nbytes)


def hash_password(password, salt):
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS
    ).hex()


def verify_password(password, salt, expected_hash):
    return hmac.compare_digest(hash_password(password, salt), expected_hash or "")
