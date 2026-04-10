import time

from app.core.security import create_session_token, hash_password, read_session_token, verify_password

SECRET = "test-secret"


def test_hash_and_verify_password():
    hashed = hash_password("mysecret")
    assert verify_password("mysecret", hashed)


def test_wrong_password_fails():
    hashed = hash_password("mysecret")
    assert not verify_password("wrong", hashed)


def test_different_hashes_for_same_password():
    # Salt must be random — two hashes of the same password should differ
    assert hash_password("pass") != hash_password("pass")


def test_verify_invalid_hash_format():
    assert not verify_password("any", "not-a-valid-hash")


def test_create_and_read_session_token():
    token = create_session_token("user123", SECRET, ttl_hours=1)
    user_id = read_session_token(token, SECRET)
    assert user_id == "user123"


def test_expired_token_returns_none():
    token = create_session_token("user123", SECRET, ttl_hours=0)
    # ttl_hours=0 sets expiry to exactly now; sleep not needed since timestamp will be in the past
    time.sleep(1)
    assert read_session_token(token, SECRET) is None


def test_tampered_token_returns_none():
    token = create_session_token("user123", SECRET, ttl_hours=1)
    tampered = token[:-4] + "XXXX"
    assert read_session_token(tampered, SECRET) is None


def test_wrong_secret_returns_none():
    token = create_session_token("user123", SECRET, ttl_hours=1)
    assert read_session_token(token, "wrong-secret") is None


def test_malformed_token_returns_none():
    assert read_session_token("not.a.valid.token", SECRET) is None
    assert read_session_token("", SECRET) is None
