from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_health_service
from app.models.health import HealthResponse
from app.services.health import HealthService

router = APIRouter(prefix="/health", tags=["health"])


@router.get("", response_model=HealthResponse, status_code=status.HTTP_200_OK)
async def read_health(
    service: HealthService = Depends(get_health_service),
) -> HealthResponse:
    return await service.get_health()
