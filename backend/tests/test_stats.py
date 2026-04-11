from datetime import datetime
from decimal import Decimal
from unittest.mock import AsyncMock, patch

from httpx import AsyncClient

from app.repositories.stats import StatsRepository
from tests.test_transactions import EXPENSE_PAYLOAD, INCOME_PAYLOAD, INVESTMENT_PAYLOAD, TRANSACTIONS_URL

SUMMARY_URL = "/api/v1/stats/summary"
BY_CATEGORY_URL = "/api/v1/stats/by-category"
TIME_SERIES_URL = "/api/v1/stats/time-series"


# ── Auth guard ────────────────────────────────────────────────────────────────

async def test_stats_unauthenticated_returns_401(client: AsyncClient):
    assert (await client.get(SUMMARY_URL)).status_code == 401
    assert (await client.get(BY_CATEGORY_URL)).status_code == 401
    assert (await client.get(TIME_SERIES_URL)).status_code == 401


# ── Summary ───────────────────────────────────────────────────────────────────

async def test_summary_empty(auth_client: AsyncClient):
    response = await auth_client.get(SUMMARY_URL)
    assert response.status_code == 200
    data = response.json()
    assert Decimal(data["total_income"]) == Decimal("0")
    assert Decimal(data["total_expenses"]) == Decimal("0")
    assert Decimal(data["total_investments"]) == Decimal("0")
    assert Decimal(data["net_balance"]) == Decimal("0")


async def test_summary_with_transactions(auth_client: AsyncClient):
    await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)      # +3000
    await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)     # -50
    await auth_client.post(TRANSACTIONS_URL, json=INVESTMENT_PAYLOAD)  # -500

    response = await auth_client.get(SUMMARY_URL)
    assert response.status_code == 200
    data = response.json()
    assert Decimal(data["total_income"]) == Decimal("3000.00")
    assert Decimal(data["total_expenses"]) == Decimal("50.00")
    assert Decimal(data["total_investments"]) == Decimal("500.00")
    assert Decimal(data["net_balance"]) == Decimal("2450.00")


async def test_summary_date_filter(auth_client: AsyncClient):
    await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)

    # Filter to a range that excludes all transactions (far future)
    response = await auth_client.get(
        SUMMARY_URL,
        params={"date_from": "2099-01-01T00:00:00", "date_to": "2099-12-31T23:59:59"},
    )
    assert response.status_code == 200
    data = response.json()
    assert Decimal(data["total_income"]) == Decimal("0")


# ── By category ───────────────────────────────────────────────────────────────

async def test_by_category_empty(auth_client: AsyncClient):
    response = await auth_client.get(BY_CATEGORY_URL)
    assert response.status_code == 200
    assert response.json() == []


async def test_by_category_with_transactions(auth_client: AsyncClient):
    await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)   # Food, 50
    await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)    # Work, 3000

    response = await auth_client.get(BY_CATEGORY_URL)
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 2
    # Ordered by amount descending
    assert items[0]["amount"] == "3000.00"
    assert items[0]["category"] == "Work"


async def test_by_category_filter_by_type(auth_client: AsyncClient):
    await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)
    await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)

    response = await auth_client.get(BY_CATEGORY_URL, params={"type": "expense"})
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 1
    assert items[0]["type"] == "expense"


# ── Time series ───────────────────────────────────────────────────────────────
# date_trunc is PostgreSQL-specific and not available in SQLite,
# so we mock the repository method and test the route + service logic.

async def test_time_series_empty(auth_client: AsyncClient):
    with patch.object(StatsRepository, "get_time_series", new=AsyncMock(return_value=[])):
        response = await auth_client.get(TIME_SERIES_URL)
    assert response.status_code == 200
    assert response.json() == []


async def test_time_series_returns_merged_points(auth_client: AsyncClient):
    period = datetime(2024, 3, 1, 0, 0, 0)
    mock_rows = [
        (period, "income", Decimal("3000.00")),
        (period, "expense", Decimal("200.00")),
    ]
    with patch.object(StatsRepository, "get_time_series", new=AsyncMock(return_value=mock_rows)):
        response = await auth_client.get(TIME_SERIES_URL, params={"granularity": "month"})

    assert response.status_code == 200
    points = response.json()
    assert len(points) == 1
    assert Decimal(points[0]["income"]) == Decimal("3000.00")
    assert Decimal(points[0]["expenses"]) == Decimal("200.00")
    assert Decimal(points[0]["investments"]) == Decimal("0")


async def test_time_series_invalid_granularity(auth_client: AsyncClient):
    response = await auth_client.get(TIME_SERIES_URL, params={"granularity": "decade"})
    assert response.status_code == 422
