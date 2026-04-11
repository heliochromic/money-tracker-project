from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.core.dependencies import get_assistant_service, get_current_user
from app.models.assistant import AssistantChatResponse
from app.models.user import User
from app.services.assistant import AssistantService

router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/chat", response_model=AssistantChatResponse, status_code=status.HTTP_200_OK)
async def assistant_chat(
    prompt: str = Form(default=""),
    image: UploadFile | None = File(default=None),
    current_user: User = Depends(get_current_user),
    service: AssistantService = Depends(get_assistant_service),
):
    image_bytes = await image.read() if image is not None else None
    image_media_type = image.content_type if image is not None else None
    return await service.chat(
        current_user.id,
        prompt,
        image_bytes=image_bytes,
        image_media_type=image_media_type,
    )
