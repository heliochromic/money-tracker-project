from fastapi import status

from app.core.config import Settings
from app.core.errors import AppException
from app.core.security import hash_password, verify_password
from app.models.auth import LoginRequest, RegisterRequest
from app.models.user import User
from app.repositories.users import UserRepository


class AuthService:
    def __init__(self, repository: UserRepository, settings: Settings) -> None:
        self.repository = repository
        self.settings = settings

    async def register(self, payload: RegisterRequest) -> User:
        normalized_email = payload.email.strip().lower()
        existing_user = await self.repository.get_by_email(normalized_email)
        if existing_user is not None:
            raise AppException(
                status_code=status.HTTP_409_CONFLICT,
                code="email_already_registered",
                detail="A user with that email already exists",
            )

        return await self.repository.create(
            name=payload.name.strip(),
            email=normalized_email,
            hashed_password=hash_password(payload.password),
        )

    async def login(self, payload: LoginRequest) -> User:
        normalized_email = payload.email.strip().lower()
        user = await self.repository.get_by_email(normalized_email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                code="invalid_credentials",
                detail="Invalid email or password",
            )
        return user

    async def get_current_user(self, user_id: str | None) -> User:
        if user_id is None:
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                code="not_authenticated",
                detail="Authentication required",
            )

        user = await self.repository.get_by_id(user_id)
        if user is None:
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                code="invalid_session",
                detail="Session is no longer valid",
            )
        return user

    async def delete_current_user(self, user_id: str | None) -> None:
        user = await self.get_current_user(user_id)
        await self.repository.delete(user)
