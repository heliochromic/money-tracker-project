from app.core.config import Settings
from app.models.health import HealthResponse
from app.repositories.health import HealthRepository


class HealthService:
    def __init__(self, repository: HealthRepository, settings: Settings) -> None:
        self.repository = repository
        self.settings = settings

    async def get_health(self) -> HealthResponse:
        database = await self.repository.get_database_status()
        return HealthResponse(
            status="ok",
            app_name=self.settings.app_name,
            version=self.settings.app_version,
            environment=self.settings.environment,
            database=database,
        )
