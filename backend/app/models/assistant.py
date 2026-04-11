from datetime import datetime
from decimal import Decimal
from enum import Enum

from pydantic import BaseModel, Field

from app.models.stats_schemas import Granularity
from app.models.transaction_schemas import TransactionType


class AssistantRoute(str, Enum):
    question = "question"
    add_transaction = "add_transaction"
    reject = "reject"


class AssistantTransactionDraft(BaseModel):
    type: TransactionType
    name: str = Field(min_length=1, max_length=255)
    description: str = Field(default="", max_length=1000)
    category: str = Field(min_length=1, max_length=100)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    notes: str | None = Field(default=None, max_length=2000)
    timestamp: datetime | None = None


class AssistantQueryIntent(str, Enum):
    summary = "summary"
    category_breakdown = "category_breakdown"
    time_series = "time_series"
    transactions = "transactions"


class AssistantTransactionSort(str, Enum):
    date_desc = "date_desc"
    date_asc = "date_asc"
    amount_desc = "amount_desc"
    amount_asc = "amount_asc"


class AssistantQueryPlan(BaseModel):
    intent: AssistantQueryIntent
    type: TransactionType | None = None
    category: str | None = Field(default=None, max_length=100)
    date_from: datetime | None = None
    date_to: datetime | None = None
    granularity: Granularity | None = None
    limit: int = Field(default=5, ge=1, le=50)
    sort_by: AssistantTransactionSort = AssistantTransactionSort.date_desc


class AssistantChatResponse(BaseModel):
    route: AssistantRoute
    reply: str = Field(min_length=1, max_length=4000)
    transactions: list[AssistantTransactionDraft] = Field(default_factory=list)
    query: AssistantQueryPlan | None = None
