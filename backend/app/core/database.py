from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings
from app.models import Base


def create_engine(settings: Settings) -> AsyncEngine | None:
    if not settings.async_database_url:
        return None
    return create_async_engine(settings.async_database_url, pool_pre_ping=True)


def create_session_factory(
    engine: AsyncEngine | None,
) -> async_sessionmaker[AsyncSession] | None:
    if engine is None:
        return None
    return async_sessionmaker(engine, expire_on_commit=False)


async def create_schema(engine: AsyncEngine | None) -> None:
    if engine is None:
        return
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)


async def session_scope(
    factory: async_sessionmaker[AsyncSession] | None,
) -> AsyncIterator[AsyncSession | None]:
    if factory is None:
        yield None
        return
    async with factory() as session:
        yield session
