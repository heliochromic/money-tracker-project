import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.database import session_scope
from app.core.dependencies import get_db_session
from app.main import app
from app.models import Base

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

REGISTER_URL = "/api/v1/auth/register"

USER_ONE = {"name": "Alice", "email": "alice@example.com", "password": "password123"}
USER_TWO = {"name": "Bob", "email": "bob@example.com", "password": "password123"}


@pytest_asyncio.fixture
async def client():
    engine = create_async_engine(TEST_DATABASE_URL)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_get_db_session():
        async for session in session_scope(factory):
            yield session

    app.dependency_overrides[get_db_session] = override_get_db_session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture
async def auth_client(client: AsyncClient):
    """Client with USER_ONE already registered and authenticated."""
    await client.post(REGISTER_URL, json=USER_ONE)
    return client


@pytest_asyncio.fixture
async def two_clients():
    """Returns (client_a, client_b) — two independent authenticated async clients."""
    engine = create_async_engine(TEST_DATABASE_URL)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_get_db_session():
        async for session in session_scope(factory):
            yield session

    app.dependency_overrides[get_db_session] = override_get_db_session
    async with (
        AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client_a,
        AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client_b,
    ):
        await client_a.post(REGISTER_URL, json=USER_ONE)
        await client_b.post(REGISTER_URL, json=USER_TWO)
        yield client_a, client_b
    app.dependency_overrides.clear()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()
