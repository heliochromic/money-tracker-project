from httpx import AsyncClient

from tests.conftest import REGISTER_URL, USER_TWO

TRANSACTIONS_URL = "/api/v1/transactions"

EXPENSE_PAYLOAD = {
    "type": "expense",
    "name": "Groceries",
    "description": "Weekly shop",
    "category": "Food",
    "amount": "50.00",
}

INCOME_PAYLOAD = {
    "type": "income",
    "name": "Salary",
    "description": "Monthly salary",
    "category": "Work",
    "amount": "3000.00",
}

INVESTMENT_PAYLOAD = {
    "type": "investment",
    "name": "ETF purchase",
    "description": "S&P 500 ETF",
    "category": "Stocks",
    "amount": "500.00",
}


# ── Auth guard ────────────────────────────────────────────────────────────────

async def test_unauthenticated_returns_401(client: AsyncClient):
    assert (await client.get(TRANSACTIONS_URL)).status_code == 401
    assert (await client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)).status_code == 401
    assert (await client.get(f"{TRANSACTIONS_URL}/1")).status_code == 401
    assert (await client.put(f"{TRANSACTIONS_URL}/1", json={})).status_code == 401
    assert (await client.delete(f"{TRANSACTIONS_URL}/1")).status_code == 401


# ── Create ────────────────────────────────────────────────────────────────────

async def test_create_expense(auth_client: AsyncClient):
    response = await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)
    assert response.status_code == 201
    data = response.json()
    assert data["type"] == "expense"
    assert data["name"] == "Groceries"
    assert data["amount"] == "50.00"
    assert "id" in data


async def test_create_income(auth_client: AsyncClient):
    response = await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)
    assert response.status_code == 201
    assert response.json()["type"] == "income"


async def test_create_investment(auth_client: AsyncClient):
    response = await auth_client.post(TRANSACTIONS_URL, json=INVESTMENT_PAYLOAD)
    assert response.status_code == 201
    assert response.json()["type"] == "investment"


async def test_create_invalid_amount(auth_client: AsyncClient):
    payload = {**EXPENSE_PAYLOAD, "amount": "-10.00"}
    response = await auth_client.post(TRANSACTIONS_URL, json=payload)
    assert response.status_code == 422


async def test_create_invalid_type(auth_client: AsyncClient):
    payload = {**EXPENSE_PAYLOAD, "type": "unknown"}
    response = await auth_client.post(TRANSACTIONS_URL, json=payload)
    assert response.status_code == 422


# ── List ──────────────────────────────────────────────────────────────────────

async def test_list_empty(auth_client: AsyncClient):
    response = await auth_client.get(TRANSACTIONS_URL)
    assert response.status_code == 200
    assert response.json() == []


async def test_list_returns_own_transactions(auth_client: AsyncClient):
    await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)
    await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)

    response = await auth_client.get(TRANSACTIONS_URL)
    assert response.status_code == 200
    assert len(response.json()) == 2


async def test_list_filter_by_type(auth_client: AsyncClient):
    await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)
    await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)

    response = await auth_client.get(TRANSACTIONS_URL, params={"type": "expense"})
    assert response.status_code == 200
    results = response.json()
    assert len(results) == 1
    assert results[0]["type"] == "expense"


async def test_list_filter_by_category(auth_client: AsyncClient):
    await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)
    await auth_client.post(TRANSACTIONS_URL, json=INCOME_PAYLOAD)

    response = await auth_client.get(TRANSACTIONS_URL, params={"category": "Food"})
    assert response.status_code == 200
    assert len(response.json()) == 1


async def test_list_does_not_return_other_users_transactions(two_clients):
    client_a, client_b = two_clients

    await client_a.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)

    response = await client_b.get(TRANSACTIONS_URL)
    assert response.status_code == 200
    assert response.json() == []


# ── Get one ───────────────────────────────────────────────────────────────────

async def test_get_transaction(auth_client: AsyncClient):
    created = (await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)).json()
    response = await auth_client.get(f"{TRANSACTIONS_URL}/{created['id']}")
    assert response.status_code == 200
    assert response.json()["id"] == created["id"]


async def test_get_transaction_not_found(auth_client: AsyncClient):
    response = await auth_client.get(f"{TRANSACTIONS_URL}/99999")
    assert response.status_code == 404


async def test_get_other_users_transaction_returns_403(two_clients):
    client_a, client_b = two_clients

    created = (await client_a.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)).json()

    response = await client_b.get(f"{TRANSACTIONS_URL}/{created['id']}")
    assert response.status_code == 403


# ── Update ────────────────────────────────────────────────────────────────────

async def test_update_transaction(auth_client: AsyncClient):
    created = (await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)).json()
    response = await auth_client.put(
        f"{TRANSACTIONS_URL}/{created['id']}",
        json={"name": "Updated Name", "amount": "75.00"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Name"
    assert data["amount"] == "75.00"
    assert data["category"] == "Food"  # unchanged


async def test_update_nonexistent_transaction(auth_client: AsyncClient):
    response = await auth_client.put(f"{TRANSACTIONS_URL}/99999", json={"name": "X"})
    assert response.status_code == 404


async def test_update_other_users_transaction_returns_403(two_clients):
    client_a, client_b = two_clients

    created = (await client_a.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)).json()
    response = await client_b.put(f"{TRANSACTIONS_URL}/{created['id']}", json={"name": "Hack"})
    assert response.status_code == 403


# ── Delete ────────────────────────────────────────────────────────────────────

async def test_delete_transaction(auth_client: AsyncClient):
    created = (await auth_client.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)).json()
    response = await auth_client.delete(f"{TRANSACTIONS_URL}/{created['id']}")
    assert response.status_code == 204

    response = await auth_client.get(f"{TRANSACTIONS_URL}/{created['id']}")
    assert response.status_code == 404


async def test_delete_nonexistent_transaction(auth_client: AsyncClient):
    response = await auth_client.delete(f"{TRANSACTIONS_URL}/99999")
    assert response.status_code == 404


async def test_delete_other_users_transaction_returns_403(two_clients):
    client_a, client_b = two_clients

    created = (await client_a.post(TRANSACTIONS_URL, json=EXPENSE_PAYLOAD)).json()
    response = await client_b.delete(f"{TRANSACTIONS_URL}/{created['id']}")
    assert response.status_code == 403
