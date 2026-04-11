import base64
import json
from datetime import datetime

import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.core.errors import AppException, ServiceUnavailableException
from app.models.assistant import (
    AssistantChatResponse,
    AssistantQueryIntent,
    AssistantQueryPlan,
    AssistantRoute,
    AssistantTransactionSort,
)
from app.models.stats_schemas import Granularity
from app.models.transaction import Transaction
from app.models.transaction_schemas import TransactionType
from app.services.stats import StatsService
from app.services.transactions import TransactionService


class AssistantService:
    def __init__(self, settings: Settings, transaction_service: TransactionService, stats_service: StatsService) -> None:
        self.settings = settings
        self.transaction_service = transaction_service
        self.stats_service = stats_service

    async def chat(
        self,
        user_id: str,
        prompt: str,
        *,
        image_bytes: bytes | None = None,
        image_media_type: str | None = None,
    ) -> AssistantChatResponse:
        clean_prompt = prompt.strip()
        if not clean_prompt and image_bytes is None:
            raise AppException(status_code=400, code="invalid_request", detail="Prompt or image is required")

        recent_transactions = await self.transaction_service.get_all(user_id)
        raw_response = await self._request_model(
            prompt=clean_prompt,
            recent_transactions=recent_transactions[-20:],
            image_bytes=image_bytes,
            image_media_type=image_media_type,
        )
        response = self._parse_model_response(clean_prompt, raw_response)
        response.query = self._refine_query_plan(clean_prompt, response.query)

        if response.route != AssistantRoute.add_transaction:
            response.transactions = []
        elif not response.transactions:
            response.route = AssistantRoute.question

        if response.route == AssistantRoute.question and response.query is not None:
            query_context = await self._execute_query_plan(user_id, response.query)
            response.reply = await self._answer_question(prompt=clean_prompt, query=response.query, query_context=query_context)

        return response

    def _parse_model_response(self, prompt: str, raw_response: dict) -> AssistantChatResponse:
        payload = dict(raw_response) if isinstance(raw_response, dict) else {}
        query_payload = payload.get("query")

        if isinstance(query_payload, dict):
            payload["query"] = self._coerce_query_payload(prompt, query_payload)
        else:
            payload["query"] = None

        try:
            return AssistantChatResponse.model_validate(payload)
        except ValidationError:
            fallback_route = payload.get("route")
            if fallback_route not in {route.value for route in AssistantRoute}:
                fallback_route = AssistantRoute.question.value

            fallback_reply = str(payload.get("reply") or "I could not interpret that request. Please try again.").strip()
            if not fallback_reply:
                fallback_reply = "I could not interpret that request. Please try again."

            fallback = {
                "route": fallback_route,
                "reply": fallback_reply,
                "transactions": payload.get("transactions") if isinstance(payload.get("transactions"), list) else [],
                "query": payload.get("query"),
            }
            return AssistantChatResponse.model_validate(fallback)

    def _coerce_query_payload(self, prompt: str, query_payload: dict) -> dict | None:
        intent = query_payload.get("intent")
        valid_intents = {item.value for item in AssistantQueryIntent}

        if intent not in valid_intents:
            prompt_lower = prompt.lower()
            if any(token in prompt_lower for token in ("biggest", "largest", "highest", "top", "latest", "first", "expense", "transaction")):
                intent = AssistantQueryIntent.transactions.value
            elif any(token in prompt_lower for token in ("category", "categories", "breakdown")):
                intent = AssistantQueryIntent.category_breakdown.value
            elif any(token in prompt_lower for token in ("trend", "over time", "monthly", "weekly", "daily")):
                intent = AssistantQueryIntent.time_series.value
            else:
                intent = AssistantQueryIntent.summary.value

        query_payload = {**query_payload, "intent": intent}
        return query_payload

    def _refine_query_plan(self, prompt: str, query: AssistantQueryPlan | None) -> AssistantQueryPlan | None:
        if query is None:
            return None

        prompt_lower = prompt.lower()
        asks_for_specific_transactions = any(
            token in prompt_lower
            for token in (
                "biggest",
                "largest",
                "highest",
                "top",
                "smallest",
                "lowest",
                "latest",
                "last",
                "first",
                "most expensive",
                "least expensive",
                "which expense",
                "what expense",
                "what transaction",
                "which transaction",
            )
        )
        asks_for_expenses = "expense" in prompt_lower or "expenses" in prompt_lower
        asks_for_income = "income" in prompt_lower
        asks_for_investments = "investment" in prompt_lower or "investments" in prompt_lower

        if asks_for_specific_transactions and query.intent == AssistantQueryIntent.summary:
            query.intent = AssistantQueryIntent.transactions

        if asks_for_specific_transactions and query.intent == AssistantQueryIntent.category_breakdown:
            query.intent = AssistantQueryIntent.transactions

        if query.intent == AssistantQueryIntent.transactions and query.limit < 25:
            query.limit = 25

        if query.intent == AssistantQueryIntent.transactions and query.type is None:
            if asks_for_expenses:
                query.type = TransactionType.expense
            elif asks_for_income:
                query.type = TransactionType.income
            elif asks_for_investments:
                query.type = TransactionType.investment

        if query.intent == AssistantQueryIntent.transactions and any(
            token in prompt_lower for token in ("biggest", "largest", "highest", "top", "most expensive")
        ):
            query.sort_by = AssistantTransactionSort.amount_desc

        if query.intent == AssistantQueryIntent.transactions and any(
            token in prompt_lower for token in ("smallest", "lowest", "least expensive")
        ):
            query.sort_by = AssistantTransactionSort.amount_asc

        if query.intent == AssistantQueryIntent.transactions and any(
            token in prompt_lower for token in ("latest", "last", "recent", "newest")
        ):
            query.sort_by = AssistantTransactionSort.date_desc

        if query.intent == AssistantQueryIntent.transactions and "first" in prompt_lower:
            query.sort_by = AssistantTransactionSort.date_asc

        return query

    async def _request_model(
        self,
        *,
        prompt: str,
        recent_transactions: list[Transaction],
        image_bytes: bytes | None,
        image_media_type: str | None,
    ) -> dict:
        if not self.settings.openai_api_key:
            raise ServiceUnavailableException("OpenAI API key is not configured")

        user_content: list[dict] = []
        if prompt:
            user_content.append({"type": "text", "text": prompt})
        if image_bytes is not None:
            encoded_image = base64.b64encode(image_bytes).decode("ascii")
            user_content.append(
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:{image_media_type or 'image/jpeg'};base64,{encoded_image}"},
                }
            )

        payload = {
            "model": self.settings.openai_chat_model,
            "temperature": 0.1,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": self._system_prompt()},
                {
                    "role": "user",
                    "content": [
                        *user_content,
                        {
                            "type": "text",
                            "text": self._transactions_context(recent_transactions),
                        },
                    ],
                },
            ],
        }

        async with httpx.AsyncClient(base_url=self.settings.openai_base_url, timeout=45.0) as client:
            response = await client.post(
                "/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )

        if response.status_code >= 400:
            detail = "Assistant request failed"
            try:
                payload = response.json()
                detail = payload.get("error", {}).get("message", detail)
            except ValueError:
                detail = response.text or detail
            raise ServiceUnavailableException(detail)

        try:
            completion = response.json()
            content = completion["choices"][0]["message"]["content"]
            return json.loads(content)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
            raise ServiceUnavailableException("Assistant returned an invalid response") from exc

    def _transactions_context(self, recent_transactions: list[Transaction]) -> str:
        if not recent_transactions:
            return "User transaction context: no transactions recorded yet."

        lines = ["User transaction context. Use it only for finance-related answers:"]
        for transaction in recent_transactions:
            lines.append(
                (
                    f"- {transaction.timestamp.date().isoformat()} | {transaction.type} | "
                    f"{transaction.category} | {transaction.name} | {transaction.amount}"
                )
            )
        return "\n".join(lines)

    async def _execute_query_plan(self, user_id: str, plan: AssistantQueryPlan) -> str:
        if plan.intent == AssistantQueryIntent.summary:
            summary = await self.stats_service.get_summary(
                user_id,
                date_from=plan.date_from,
                date_to=plan.date_to,
            )
            return (
                "Summary query result:\n"
                f"- total_income: {summary.total_income}\n"
                f"- total_expenses: {summary.total_expenses}\n"
                f"- total_investments: {summary.total_investments}\n"
                f"- net_balance: {summary.net_balance}"
            )

        if plan.intent == AssistantQueryIntent.category_breakdown:
            rows = await self.stats_service.get_by_category(
                user_id,
                type=plan.type,
                date_from=plan.date_from,
                date_to=plan.date_to,
            )
            limited_rows = rows[: plan.limit]
            if not limited_rows:
                return "Category breakdown query result: no matching transactions."
            lines = ["Category breakdown query result:"]
            for row in limited_rows:
                lines.append(f"- {row.category} | {row.type} | {row.amount}")
            return "\n".join(lines)

        if plan.intent == AssistantQueryIntent.time_series:
            granularity = plan.granularity or Granularity.month
            rows = await self.stats_service.get_time_series(
                user_id,
                granularity=granularity,
                date_from=plan.date_from,
                date_to=plan.date_to,
            )
            limited_rows = rows[: plan.limit]
            if not limited_rows:
                return "Time series query result: no matching transactions."
            lines = [f"Time series query result ({granularity.value}):"]
            for row in limited_rows:
                lines.append(
                    f"- {row.period.isoformat()} | income={row.income} | expenses={row.expenses} | investments={row.investments}"
                )
            return "\n".join(lines)

        transactions = await self.transaction_service.query(
            user_id,
            type=plan.type,
            category=plan.category,
            date_from=plan.date_from,
            date_to=plan.date_to,
            limit=plan.limit,
            sort_by=plan.sort_by.value,
        )
        if not transactions:
            return "Transactions query result: no matching transactions."
        lines = ["Transactions query result:"]
        for transaction in transactions:
            lines.append(
                f"- {transaction.timestamp.isoformat()} | {transaction.type} | {transaction.category} | "
                f"{transaction.name} | {transaction.amount}"
            )
        return "\n".join(lines)

    async def _answer_question(self, *, prompt: str, query: AssistantQueryPlan, query_context: str) -> str:
        if not self.settings.openai_api_key:
            raise ServiceUnavailableException("OpenAI API key is not configured")

        payload = {
            "model": self.settings.openai_chat_model,
            "temperature": 0.1,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You answer personal finance questions using only the provided query result. "
                        "Do not invent records or claim you ran SQL. Be concise and practical."
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"User question:\n{prompt}\n\n"
                        f"Structured query intent: {query.intent.value}\n\n"
                        f"{query_context}"
                    ),
                },
            ],
        }

        async with httpx.AsyncClient(base_url=self.settings.openai_base_url, timeout=45.0) as client:
            response = await client.post(
                "/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )

        if response.status_code >= 400:
            detail = "Assistant request failed"
            try:
                payload = response.json()
                detail = payload.get("error", {}).get("message", detail)
            except ValueError:
                detail = response.text or detail
            raise ServiceUnavailableException(detail)

        try:
            completion = response.json()
            return str(completion["choices"][0]["message"]["content"]).strip()
        except (KeyError, IndexError, TypeError) as exc:
            raise ServiceUnavailableException("Assistant returned an invalid answer response") from exc

    def _system_prompt(self) -> str:
        today = datetime.utcnow().date().isoformat()
        return (
            "You are an assistant inside a personal finance tracker. "
            "Classify each request into exactly one route: "
            "'question' for finance/app questions or analysis, "
            "'add_transaction' for explicit requests to record one or more ledger transactions from text and/or an image, "
            "'reject' for irrelevant, unsafe, or non-finance content. "
            "Reject general unrelated conversation, coding help, politics, entertainment, and anything not useful inside a finance tracker. "
            "If the user provides a receipt image, you may extract transaction details. "
            "Only return valid JSON with this exact shape: "
            '{"route":"question|add_transaction|reject","reply":"short helpful reply","transactions":[{"type":"expense|income|investment","name":"...","description":"...","category":"...","amount":"0.00","notes":null,"timestamp":"ISO-8601 or null"}],"query":{"intent":"summary|category_breakdown|time_series|transactions","type":"expense|income|investment|null","category":"string|null","date_from":"ISO-8601|null","date_to":"ISO-8601|null","granularity":"day|week|month|null","limit":5,"sort_by":"date_desc|date_asc|amount_desc|amount_asc"}}. '
            "For routes other than add_transaction, return an empty transactions array. "
            "For route 'question', include a query object whenever the answer should be grounded in the user's ledger data. "
            "The query object is a safe query plan, not SQL. Never output SQL code. "
            "Use intent='transactions' for questions that ask for the biggest, largest, highest, lowest, latest, earliest, or otherwise specific transactions. "
            "Examples: 'biggest expense in February', 'largest grocery purchase', 'what was my latest investment', 'which transaction was highest last month'. "
            "Use sort_by='amount_desc' for biggest/highest/top, sort_by='amount_asc' for smallest/lowest, sort_by='date_desc' for latest/recent, and sort_by='date_asc' for first/earliest. "
            "Set the transaction type when the user asks specifically about expenses, income, or investments. "
            "If transaction data is incomplete, ask for the missing field in reply and do not invent amounts. "
            "Use concise replies. Today's date is "
            f"{today}."
        )
