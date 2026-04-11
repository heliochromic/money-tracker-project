from datetime import datetime
from decimal import Decimal
from enum import Enum

from pydantic import BaseModel, Field


class TransactionType(str, Enum):
    expense = "expense"
    income = "income"
    investment = "investment"


class CreateTransactionRequest(BaseModel):
    type: TransactionType
    name: str = Field(min_length=1, max_length=255)
    description: str = Field(default="", max_length=1000)
    category: str = Field(min_length=1, max_length=100)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    notes: str | None = Field(default=None, max_length=2000)
    timestamp: datetime | None = None


class UpdateTransactionRequest(BaseModel):
    type: TransactionType | None = None
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=1000)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    notes: str | None = None
    timestamp: datetime | None = None


class TransactionResponse(BaseModel):
    id: int
    user_id: str
    type: str
    name: str
    description: str
    category: str
    amount: Decimal
    notes: str | None = None
    timestamp: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
