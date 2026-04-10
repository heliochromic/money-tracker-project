from datetime import datetime
from decimal import Decimal

from app.models.stats_schemas import CategoryBreakdownItem, Granularity, SummaryResponse, TimeSeriesPoint
from app.models.transaction_schemas import TransactionType
from app.repositories.stats import StatsRepository


class StatsService:
    def __init__(self, repository: StatsRepository) -> None:
        self.repository = repository

    async def get_summary(
        self,
        user_id: str,
        *,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> SummaryResponse:
        totals = await self.repository.get_totals_by_type(user_id, date_from=date_from, date_to=date_to)
        income = totals.get(TransactionType.income, Decimal("0"))
        expenses = totals.get(TransactionType.expense, Decimal("0"))
        investments = totals.get(TransactionType.investment, Decimal("0"))
        return SummaryResponse(
            total_income=income,
            total_expenses=expenses,
            total_investments=investments,
            net_balance=income - expenses - investments,
        )

    async def get_by_category(
        self,
        user_id: str,
        *,
        type: TransactionType | None,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> list[CategoryBreakdownItem]:
        rows = await self.repository.get_totals_by_category(
            user_id, type=type, date_from=date_from, date_to=date_to
        )
        return [CategoryBreakdownItem(category=cat, type=t, amount=amount) for cat, t, amount in rows]

    async def get_time_series(
        self,
        user_id: str,
        *,
        granularity: Granularity,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> list[TimeSeriesPoint]:
        rows = await self.repository.get_time_series(
            user_id, granularity=granularity, date_from=date_from, date_to=date_to
        )

        # Merge rows by period — each period has one row per type, combine into one point
        points: dict[datetime, dict[str, Decimal]] = {}
        for period, t, amount in rows:
            if period not in points:
                points[period] = {TransactionType.income: Decimal("0"), TransactionType.expense: Decimal("0"), TransactionType.investment: Decimal("0")}
            points[period][t] = amount

        return [
            TimeSeriesPoint(
                period=period,
                income=buckets[TransactionType.income],
                expenses=buckets[TransactionType.expense],
                investments=buckets[TransactionType.investment],
            )
            for period, buckets in sorted(points.items())
        ]
