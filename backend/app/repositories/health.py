from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings


class HealthRepository:
    def __init__(self, session: AsyncSession | None, settings: Settings) -> None:
        self.session = session
        self.settings = settings

    async def get_database_status(self) -> str:
        if self.settings.database_url is None:
            return "not_configured"
        return "configured"
