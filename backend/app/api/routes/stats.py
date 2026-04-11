from datetime import datetime

from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user, get_stats_service
from app.models.stats_schemas import CategoryBreakdownItem, Granularity, SummaryResponse, TimeSeriesPoint
from app.models.transaction_schemas import TransactionType
from app.models.user import User
from app.services.stats import StatsService

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/summary", response_model=SummaryResponse, status_code=status.HTTP_200_OK)
async def get_summary(
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    current_user: User = Depends(get_current_user),
    service: StatsService = Depends(get_stats_service),
) -> SummaryResponse:
    return await service.get_summary(current_user.id, date_from=date_from, date_to=date_to)


@router.get("/by-category", response_model=list[CategoryBreakdownItem], status_code=status.HTTP_200_OK)
async def get_by_category(
    type: TransactionType | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    current_user: User = Depends(get_current_user),
    service: StatsService = Depends(get_stats_service),
) -> list[CategoryBreakdownItem]:
    return await service.get_by_category(current_user.id, type=type, date_from=date_from, date_to=date_to)


@router.get("/time-series", response_model=list[TimeSeriesPoint], status_code=status.HTTP_200_OK)
async def get_time_series(
    granularity: Granularity = Granularity.month,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    current_user: User = Depends(get_current_user),
    service: StatsService = Depends(get_stats_service),
) -> list[TimeSeriesPoint]:
    return await service.get_time_series(current_user.id, granularity=granularity, date_from=date_from, date_to=date_to)
