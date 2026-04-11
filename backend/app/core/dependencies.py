from collections.abc import AsyncIterator

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import session_scope
from app.core.security import read_session_token
from app.models.user import User
from app.repositories.health import HealthRepository
from app.repositories.stats import StatsRepository
from app.repositories.transactions import TransactionRepository
from app.repositories.users import UserRepository
from app.services.assistant import AssistantService
from app.services.auth import AuthService
from app.services.health import HealthService
from app.services.stats import StatsService
from app.services.transactions import TransactionService


def get_app_settings() -> Settings:
    return get_settings()


async def get_db_session(request: Request) -> AsyncIterator[AsyncSession | None]:
    factory = request.app.state.session_factory
    async for session in session_scope(factory):
        yield session


async def get_health_repository(
    session: AsyncSession | None = Depends(get_db_session),
    settings: Settings = Depends(get_app_settings),
) -> HealthRepository:
    return HealthRepository(session=session, settings=settings)


async def get_health_service(
    repository: HealthRepository = Depends(get_health_repository),
    settings: Settings = Depends(get_app_settings),
) -> HealthService:
    return HealthService(repository=repository, settings=settings)


async def get_user_repository(
    session: AsyncSession | None = Depends(get_db_session),
) -> UserRepository:
    return UserRepository(session=session)


async def get_auth_service(
    repository: UserRepository = Depends(get_user_repository),
    settings: Settings = Depends(get_app_settings),
) -> AuthService:
    return AuthService(repository=repository, settings=settings)


def get_current_user_id(
    request: Request,
    settings: Settings = Depends(get_app_settings),
) -> str | None:
    token = request.cookies.get(settings.auth_cookie_name)
    if token is None:
        return None
    return read_session_token(token, settings.auth_secret_key)


async def get_current_user(
    user_id: str | None = Depends(get_current_user_id),
    service: AuthService = Depends(get_auth_service),
) -> User:
    return await service.get_current_user(user_id)


async def get_transaction_repository(
    session: AsyncSession | None = Depends(get_db_session),
) -> TransactionRepository:
    return TransactionRepository(session=session)


async def get_transaction_service(
    repository: TransactionRepository = Depends(get_transaction_repository),
) -> TransactionService:
    return TransactionService(repository=repository)


async def get_stats_repository(
    session: AsyncSession | None = Depends(get_db_session),
) -> StatsRepository:
    return StatsRepository(session=session)


async def get_stats_service(
    repository: StatsRepository = Depends(get_stats_repository),
) -> StatsService:
    return StatsService(repository=repository)


async def get_assistant_service(
    transaction_service: TransactionService = Depends(get_transaction_service),
    stats_service: StatsService = Depends(get_stats_service),
    settings: Settings = Depends(get_app_settings),
) -> AssistantService:
    return AssistantService(settings=settings, transaction_service=transaction_service, stats_service=stats_service)
