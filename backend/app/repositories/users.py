from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ServiceUnavailableException
from app.models.user import User


class UserRepository:
    def __init__(self, session: AsyncSession | None) -> None:
        if session is None:
            raise ServiceUnavailableException("Database session is not available")
        self.session = session

    async def get_by_email(self, email: str) -> User | None:
        statement = select(User).where(User.email == email)
        return await self.session.scalar(statement)

    async def get_by_id(self, user_id: str) -> User | None:
        statement = select(User).where(User.id == user_id)
        return await self.session.scalar(statement)

    async def create(self, *, name: str, email: str, hashed_password: str) -> User:
        user = User(name=name, email=email, hashed_password=hashed_password)
        self.session.add(user)
        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def delete(self, user: User) -> None:
        await self.session.delete(user)
        await self.session.commit()
