from fastapi import status

from app.core.errors import AppException, NotFoundException
from app.models.transaction import Transaction
from app.models.transaction_schemas import CreateTransactionRequest, TransactionType, UpdateTransactionRequest
from app.repositories.transactions import TransactionRepository


class TransactionService:
    def __init__(self, repository: TransactionRepository) -> None:
        self.repository = repository

    async def create(self, user_id: str, payload: CreateTransactionRequest) -> Transaction:
        return await self.repository.create(
            user_id=user_id,
            type=payload.type,
            name=payload.name,
            description=payload.description,
            category=payload.category,
            amount=payload.amount,
            timestamp=payload.timestamp,
        )

    async def get_all(
        self,
        user_id: str,
        *,
        type: TransactionType | None = None,
        category: str | None = None,
        date_from=None,
        date_to=None,
    ) -> list[Transaction]:
        return await self.repository.get_all_by_user(
            user_id,
            type=type,
            category=category,
            date_from=date_from,
            date_to=date_to,
        )

    async def get_one(self, user_id: str, transaction_id: int) -> Transaction:
        transaction = await self.repository.get_by_id(transaction_id)
        if transaction is None:
            raise NotFoundException("Transaction not found")
        if transaction.user_id != user_id:
            raise AppException(
                status_code=status.HTTP_403_FORBIDDEN,
                code="forbidden",
                detail="You do not have access to this transaction",
            )
        return transaction

    async def query(
        self,
        user_id: str,
        *,
        type: TransactionType | None = None,
        category: str | None = None,
        date_from=None,
        date_to=None,
        limit: int = 10,
        sort_by: str = "date_desc",
    ) -> list[Transaction]:
        return await self.repository.query_by_user(
            user_id,
            type=type,
            category=category,
            date_from=date_from,
            date_to=date_to,
            limit=limit,
            sort_by=sort_by,
        )

    async def update(self, user_id: str, transaction_id: int, payload: UpdateTransactionRequest) -> Transaction:
        transaction = await self.get_one(user_id, transaction_id)
        updates = payload.model_dump(exclude_unset=True)
        return await self.repository.update(transaction, **updates)

    async def delete(self, user_id: str, transaction_id: int) -> None:
        transaction = await self.get_one(user_id, transaction_id)
        await self.repository.delete(transaction)
