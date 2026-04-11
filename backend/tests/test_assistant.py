from app.models.assistant import AssistantQueryIntent, AssistantTransactionSort
from app.services.assistant import AssistantService
from app.core.dependencies import get_assistant_service
from app.models.assistant import AssistantChatResponse, AssistantQueryPlan, AssistantRoute, AssistantTransactionDraft

ASSISTANT_URL = "/api/v1/assistant/chat"


class FakeAssistantService:
    async def chat(self, user_id: str, prompt: str, *, image_bytes=None, image_media_type=None):
        if "weather" in prompt.lower():
            return AssistantChatResponse(
                route=AssistantRoute.reject,
                reply="I can only help with finance questions or transaction logging.",
                transactions=[],
            )

        if "add" in prompt.lower():
            return AssistantChatResponse(
                route=AssistantRoute.add_transaction,
                reply="I extracted one transaction for review.",
                transactions=[
                    AssistantTransactionDraft(
                        type="expense",
                        name="Coffee",
                        description="Receipt import",
                        category="Food",
                        amount="4.50",
                        notes=None,
                        timestamp="2026-04-12T08:00:00",
                    )
                ],
            )

        return AssistantChatResponse(
            route=AssistantRoute.question,
            reply=f"Answer for {user_id}: {prompt}",
            transactions=[],
            query=AssistantQueryPlan(intent="summary"),
        )


async def test_assistant_requires_auth(client):
    response = await client.post(ASSISTANT_URL, data={"prompt": "hello"})
    assert response.status_code == 401


async def test_assistant_routes_question(auth_client):
    app_dependency_overrides = auth_client._transport.app.dependency_overrides
    app_dependency_overrides[get_assistant_service] = lambda: FakeAssistantService(
    )

    response = await auth_client.post(ASSISTANT_URL, data={"prompt": "How much did I spend?"})

    assert response.status_code == 200
    data = response.json()
    assert data["route"] == "question"
    assert data["transactions"] == []
    assert "How much did I spend?" in data["reply"]
    assert data["query"]["intent"] == "summary"


async def test_assistant_rejects_irrelevant_content(auth_client):
    app_dependency_overrides = auth_client._transport.app.dependency_overrides
    app_dependency_overrides[get_assistant_service] = lambda: FakeAssistantService(
    )

    response = await auth_client.post(ASSISTANT_URL, data={"prompt": "What's the weather today?"})

    assert response.status_code == 200
    data = response.json()
    assert data["route"] == "reject"
    assert data["transactions"] == []


async def test_assistant_returns_transaction_drafts(auth_client):
    app_dependency_overrides = auth_client._transport.app.dependency_overrides
    app_dependency_overrides[get_assistant_service] = lambda: FakeAssistantService(
    )

    response = await auth_client.post(ASSISTANT_URL, data={"prompt": "Add this coffee receipt"})

    assert response.status_code == 200
    data = response.json()
    assert data["route"] == "add_transaction"
    assert data["transactions"] == [
        {
            "type": "expense",
            "name": "Coffee",
            "description": "Receipt import",
            "category": "Food",
            "amount": "4.50",
            "notes": None,
            "timestamp": "2026-04-12T08:00:00",
        }
    ]


def test_refine_query_plan_uses_transactions_for_biggest_expense():
    service = AssistantService.__new__(AssistantService)
    plan = AssistantQueryPlan(intent="summary", limit=5)

    refined = service._refine_query_plan("What was my biggest expense in February?", plan)

    assert refined is not None
    assert refined.intent == AssistantQueryIntent.transactions
    assert refined.type == "expense"
    assert refined.sort_by == AssistantTransactionSort.amount_desc
    assert refined.limit == 25


def test_parse_model_response_recovers_invalid_query_intent():
    service = AssistantService.__new__(AssistantService)

    response = service._parse_model_response(
        "What was my biggest expense in February?",
        {
            "route": "question",
            "reply": "Let me check.",
            "transactions": [],
            "query": {
                "intent": "biggest expense in February",
                "limit": 5,
            },
        },
    )

    assert response.route == AssistantRoute.question
    assert response.query is not None
    assert response.query.intent == AssistantQueryIntent.transactions
