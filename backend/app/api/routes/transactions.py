from datetime import datetime

from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user, get_transaction_service
from app.models.transaction_schemas import (
    CreateTransactionRequest,
    TransactionResponse,
    TransactionType,
    UpdateTransactionRequest,
)
from app.models.user import User
from app.services.transactions import TransactionService

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    payload: CreateTransactionRequest,
    current_user: User = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
) -> TransactionResponse:
    transaction = await service.create(current_user.id, payload)
    return TransactionResponse.model_validate(transaction)


@router.get("", response_model=list[TransactionResponse], status_code=status.HTTP_200_OK)
async def list_transactions(
    type: TransactionType | None = None,
    category: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    current_user: User = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
) -> list[TransactionResponse]:
    transactions = await service.get_all(
        current_user.id, type=type, category=category, date_from=date_from, date_to=date_to
    )
    return [TransactionResponse.model_validate(t) for t in transactions]


@router.get("/{transaction_id}", response_model=TransactionResponse, status_code=status.HTTP_200_OK)
async def get_transaction(
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
) -> TransactionResponse:
    transaction = await service.get_one(current_user.id, transaction_id)
    return TransactionResponse.model_validate(transaction)


@router.put("/{transaction_id}", response_model=TransactionResponse, status_code=status.HTTP_200_OK)
async def update_transaction(
    transaction_id: int,
    payload: UpdateTransactionRequest,
    current_user: User = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
) -> TransactionResponse:
    transaction = await service.update(current_user.id, transaction_id, payload)
    return TransactionResponse.model_validate(transaction)


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
) -> None:
    await service.delete(current_user.id, transaction_id)
