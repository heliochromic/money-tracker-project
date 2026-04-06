import base64
import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta


PASSWORD_ITERATIONS = 100_000


def utc_now() -> datetime:
    return datetime.now(UTC)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived_key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS)
    return (
        f"pbkdf2_sha256${PASSWORD_ITERATIONS}$"
        f"{base64.urlsafe_b64encode(salt).decode('utf-8')}$"
        f"{base64.urlsafe_b64encode(derived_key).decode('utf-8')}"
    )


def verify_password(password: str, hashed_password: str) -> bool:
    try:
        algorithm, iteration_value, salt_value, hash_value = hashed_password.split("$", 3)
    except ValueError:
        return False

    if algorithm != "pbkdf2_sha256":
        return False

    iterations = int(iteration_value)
    salt = base64.urlsafe_b64decode(salt_value.encode("utf-8"))
    expected_hash = base64.urlsafe_b64decode(hash_value.encode("utf-8"))
    candidate_hash = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return hmac.compare_digest(candidate_hash, expected_hash)


def create_session_token(user_id: str, secret_key: str, ttl_hours: int) -> str:
    expires_at = int((utc_now() + timedelta(hours=ttl_hours)).timestamp())
    payload = f"{user_id}:{expires_at}"
    signature = hmac.new(secret_key.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).digest()
    encoded_payload = base64.urlsafe_b64encode(payload.encode("utf-8")).decode("utf-8")
    encoded_signature = base64.urlsafe_b64encode(signature).decode("utf-8")
    return f"{encoded_payload}.{encoded_signature}"


def read_session_token(token: str, secret_key: str) -> str | None:
    try:
        encoded_payload, encoded_signature = token.split(".", 1)
        payload = base64.urlsafe_b64decode(encoded_payload.encode("utf-8")).decode("utf-8")
        provided_signature = base64.urlsafe_b64decode(encoded_signature.encode("utf-8"))
        expected_signature = hmac.new(
            secret_key.encode("utf-8"),
            payload.encode("utf-8"),
            hashlib.sha256,
        ).digest()
        if not hmac.compare_digest(provided_signature, expected_signature):
            return None
        user_id, expires_at_value = payload.rsplit(":", 1)
        if utc_now().timestamp() > int(expires_at_value):
            return None
    except (ValueError, TypeError):
        return None

    return user_id
