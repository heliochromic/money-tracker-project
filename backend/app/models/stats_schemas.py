from datetime import datetime
from decimal import Decimal
from enum import Enum

from pydantic import BaseModel


class Granularity(str, Enum):
    day = "day"
    week = "week"
    month = "month"


class SummaryResponse(BaseModel):
    total_income: Decimal
    total_expenses: Decimal
    total_investments: Decimal
    net_balance: Decimal


class CategoryBreakdownItem(BaseModel):
    category: str
    type: str
    amount: Decimal


class TimeSeriesPoint(BaseModel):
    period: datetime
    income: Decimal
    expenses: Decimal
    investments: Decimal
