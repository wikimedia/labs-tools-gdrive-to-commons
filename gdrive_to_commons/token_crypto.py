"""Encrypt OAuth tokens before they are stored in ``extra_data``.

``social_django`` stores the MediaWiki OAuth access token (and its secret) in
plain text inside ``social_auth_usersocialauth.extra_data``.  Those tokens can
upload to Wikimedia Commons on behalf of the user, so they should not sit in
the database in the clear.

We wrap the ``access_token`` value in a Fernet token (AES-128-CBC + HMAC) using
a key derived from ``TOKEN_ENCRYPTION_KEY`` (falling back to ``SECRET_KEY``).
The ciphertext is prefixed with ``ENC_PREFIX`` so it can be told apart from
legacy plain-text tokens, which are still readable during the migration.
"""

import base64
import hashlib
import json

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings

ENC_PREFIX = "enc:v1:"


def _get_fernet() -> Fernet:
    secret = getattr(settings, "TOKEN_ENCRYPTION_KEY", "") or settings.SECRET_KEY
    # Fernet requires a 32-byte url-safe base64 key; derive it from the secret
    # so deployments don't need a new secret to get started.
    key = base64.urlsafe_b64encode(hashlib.sha256(secret.encode("utf-8")).digest())
    return Fernet(key)


def encrypt_value(value) -> str:
    """Serialize ``value`` to JSON and return a Fernet ciphertext string."""
    payload = json.dumps(value, separators=(",", ":")).encode("utf-8")
    return ENC_PREFIX + _get_fernet().encrypt(payload).decode("ascii")


def decrypt_value(value: str):
    """Decrypt a value produced by :func:`encrypt_value`."""
    token = value[len(ENC_PREFIX) :]
    payload = _get_fernet().decrypt(token.encode("ascii"))
    return json.loads(payload.decode("utf-8"))


def is_encrypted(value) -> bool:
    return isinstance(value, str) and value.startswith(ENC_PREFIX)


def encrypt_extra_data(extra_data: dict) -> dict:
    """Return a copy of ``extra_data`` with ``access_token`` encrypted."""
    if not isinstance(extra_data, dict) or "access_token" not in extra_data:
        return extra_data
    token = extra_data["access_token"]
    if token is None or is_encrypted(token):
        return extra_data
    encrypted = dict(extra_data)
    encrypted["access_token"] = encrypt_value(token)
    return encrypted


def decrypt_access_token(value):
    """Decrypt an ``access_token`` value, accepting legacy plain-text tokens."""
    if is_encrypted(value):
        try:
            return decrypt_value(value)
        except (InvalidToken, ValueError, UnicodeDecodeError):
            # A key rotation or corrupted value should fail closed instead of
            # silently sending garbage to the wiki.
            raise ValueError("Could not decrypt stored OAuth token")
    return value


def scrub_plaintext_token(extra_data: dict) -> dict:
    """Drop a stored token that cannot be decrypted (used by the purge task)."""
    if not isinstance(extra_data, dict):
        return extra_data
    cleaned = dict(extra_data)
    cleaned.pop("access_token", None)
    return cleaned
