from datetime import datetime
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ServiceUnavailableException
from app.models.stats_schemas import Granularity
from app.models.transaction import Transaction
from app.models.transaction_schemas import TransactionType


class StatsRepository:
    def __init__(self, session: AsyncSession | None) -> None:
        if session is None:
            raise ServiceUnavailableException("Database session is not available")
        self.session = session

    async def get_totals_by_type(
        self,
        user_id: str,
        *,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> dict[str, Decimal]:
        statement = (
            select(Transaction.type, func.coalesce(func.sum(Transaction.amount), 0).label("total"))
            .where(Transaction.user_id == user_id)
            .group_by(Transaction.type)
        )
        if date_from is not None:
            statement = statement.where(Transaction.timestamp >= date_from)
        if date_to is not None:
            statement = statement.where(Transaction.timestamp <= date_to)

        result = await self.session.execute(statement)
        return {row.type: Decimal(str(row.total)) for row in result.all()}

    async def get_totals_by_category(
        self,
        user_id: str,
        *,
        type: TransactionType | None,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> list[tuple[str, str, Decimal]]:
        statement = (
            select(
                Transaction.category,
                Transaction.type,
                func.sum(Transaction.amount).label("total"),
            )
            .where(Transaction.user_id == user_id)
            .group_by(Transaction.category, Transaction.type)
            .order_by(func.sum(Transaction.amount).desc())
        )
        if type is not None:
            statement = statement.where(Transaction.type == type)
        if date_from is not None:
            statement = statement.where(Transaction.timestamp >= date_from)
        if date_to is not None:
            statement = statement.where(Transaction.timestamp <= date_to)

        result = await self.session.execute(statement)
        return [(row.category, row.type, Decimal(str(row.total))) for row in result.all()]

    async def get_time_series(
        self,
        user_id: str,
        *,
        granularity: Granularity,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> list[tuple[datetime, str, Decimal]]:
        period_col = func.date_trunc(granularity.value, Transaction.timestamp).label("period")
        statement = (
            select(period_col, Transaction.type, func.sum(Transaction.amount).label("total"))
            .where(Transaction.user_id == user_id)
            .group_by(period_col, Transaction.type)
            .order_by(period_col)
        )
        if date_from is not None:
            statement = statement.where(Transaction.timestamp >= date_from)
        if date_to is not None:
            statement = statement.where(Transaction.timestamp <= date_to)

        result = await self.session.execute(statement)
        return [(row.period, row.type, Decimal(str(row.total))) for row in result.all()]
