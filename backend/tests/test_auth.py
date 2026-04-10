import pytest
from httpx import AsyncClient

from tests.conftest import REGISTER_URL, USER_ONE

LOGIN_URL = "/api/v1/auth/login"
ME_URL = "/api/v1/auth/me"
LOGOUT_URL = "/api/v1/auth/logout"


async def test_register_success(client: AsyncClient):
    response = await client.post(REGISTER_URL, json=USER_ONE)
    assert response.status_code == 201
    data = response.json()
    assert data["user"]["email"] == USER_ONE["email"]
    assert data["user"]["name"] == USER_ONE["name"]
    assert "hashed_password" not in data["user"]


async def test_register_duplicate_email(client: AsyncClient):
    await client.post(REGISTER_URL, json=USER_ONE)
    response = await client.post(REGISTER_URL, json=USER_ONE)
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "email_already_registered"


async def test_register_invalid_payload(client: AsyncClient):
    response = await client.post(REGISTER_URL, json={"email": "bad", "password": "short"})
    assert response.status_code == 422


async def test_login_success(client: AsyncClient):
    await client.post(REGISTER_URL, json=USER_ONE)
    client.cookies.clear()

    response = await client.post(LOGIN_URL, json={"email": USER_ONE["email"], "password": USER_ONE["password"]})
    assert response.status_code == 200
    assert response.json()["user"]["email"] == USER_ONE["email"]


async def test_login_wrong_password(client: AsyncClient):
    await client.post(REGISTER_URL, json=USER_ONE)
    response = await client.post(LOGIN_URL, json={"email": USER_ONE["email"], "password": "wrongpass"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


async def test_login_unknown_email(client: AsyncClient):
    response = await client.post(LOGIN_URL, json={"email": "nobody@example.com", "password": "password123"})
    assert response.status_code == 401


async def test_get_me_authenticated(auth_client: AsyncClient):
    response = await auth_client.get(ME_URL)
    assert response.status_code == 200
    assert response.json()["user"]["email"] == USER_ONE["email"]


async def test_get_me_unauthenticated(client: AsyncClient):
    response = await client.get(ME_URL)
    assert response.status_code == 401


async def test_logout(auth_client: AsyncClient):
    response = await auth_client.post(LOGOUT_URL)
    assert response.status_code == 204

    # Cookie is cleared — subsequent request should be 401
    response = await auth_client.get(ME_URL)
    assert response.status_code == 401


async def test_delete_me(auth_client: AsyncClient):
    response = await auth_client.delete(ME_URL)
    assert response.status_code == 204

    # User is gone — login should fail
    response = await auth_client.post(LOGIN_URL, json={"email": USER_ONE["email"], "password": USER_ONE["password"]})
    assert response.status_code == 401
