from datetime import datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ServiceUnavailableException
from app.models.transaction import Transaction
from app.models.transaction_schemas import TransactionType


class TransactionRepository:
    def __init__(self, session: AsyncSession | None) -> None:
        if session is None:
            raise ServiceUnavailableException("Database session is not available")
        self.session = session

    async def create(
        self,
        *,
        user_id: str,
        type: TransactionType,
        name: str,
        description: str,
        category: str,
        amount: Decimal,
        timestamp: datetime | None,
    ) -> Transaction:
        transaction = Transaction(
            user_id=user_id,
            type=type,
            name=name,
            description=description,
            category=category,
            amount=amount,
        )
        if timestamp is not None:
            transaction.timestamp = timestamp
        self.session.add(transaction)
        await self.session.commit()
        await self.session.refresh(transaction)
        return transaction

    async def get_by_id(self, transaction_id: int) -> Transaction | None:
        statement = select(Transaction).where(Transaction.id == transaction_id)
        return await self.session.scalar(statement)

    async def get_all_by_user(
        self,
        user_id: str,
        *,
        type: TransactionType | None = None,
        category: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> list[Transaction]:
        statement = select(Transaction).where(Transaction.user_id == user_id)
        if type is not None:
            statement = statement.where(Transaction.type == type)
        if category is not None:
            statement = statement.where(Transaction.category == category)
        if date_from is not None:
            statement = statement.where(Transaction.timestamp >= date_from)
        if date_to is not None:
            statement = statement.where(Transaction.timestamp <= date_to)
        statement = statement.order_by(Transaction.timestamp.desc())
        result = await self.session.scalars(statement)
        return list(result.all())

    async def query_by_user(
        self,
        user_id: str,
        *,
        type: TransactionType | None = None,
        category: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        limit: int = 10,
        sort_by: str = "date_desc",
    ) -> list[Transaction]:
        statement = select(Transaction).where(Transaction.user_id == user_id)
        if type is not None:
            statement = statement.where(Transaction.type == type)
        if category is not None:
            statement = statement.where(Transaction.category == category)
        if date_from is not None:
            statement = statement.where(Transaction.timestamp >= date_from)
        if date_to is not None:
            statement = statement.where(Transaction.timestamp <= date_to)

        if sort_by == "date_asc":
            statement = statement.order_by(Transaction.timestamp.asc())
        elif sort_by == "amount_desc":
            statement = statement.order_by(Transaction.amount.desc(), Transaction.timestamp.desc())
        elif sort_by == "amount_asc":
            statement = statement.order_by(Transaction.amount.asc(), Transaction.timestamp.desc())
        else:
            statement = statement.order_by(Transaction.timestamp.desc())

        statement = statement.limit(limit)
        result = await self.session.scalars(statement)
        return list(result.all())

    async def update(self, transaction: Transaction, **fields) -> Transaction:
        for key, value in fields.items():
            if key == "notes":
                continue
            if value is not None:
                setattr(transaction, key, value)
        await self.session.commit()
        await self.session.refresh(transaction)
        return transaction

    async def delete(self, transaction: Transaction) -> None:
        await self.session.delete(transaction)
        await self.session.commit()
