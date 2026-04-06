from fastapi import APIRouter, Depends, Response, status

from app.core.config import Settings
from app.core.dependencies import (
    get_app_settings,
    get_auth_service,
    get_current_user,
    get_current_user_id,
)
from app.core.security import create_session_token
from app.models.auth import AuthResponse, LoginRequest, RegisterRequest, UserResponse
from app.models.user import User
from app.services.auth import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def set_auth_cookie(response: Response, *, user_id: str, settings: Settings) -> None:
    token = create_session_token(user_id, settings.auth_secret_key, settings.auth_session_ttl_hours)
    response.set_cookie(
        key=settings.auth_cookie_name,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.environment != "development",
        max_age=settings.auth_session_ttl_hours * 60 * 60,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    response: Response,
    service: AuthService = Depends(get_auth_service),
    settings: Settings = Depends(get_app_settings),
) -> AuthResponse:
    user = await service.register(payload)
    set_auth_cookie(response, user_id=user.id, settings=settings)
    return AuthResponse(user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse, status_code=status.HTTP_200_OK)
async def login(
    payload: LoginRequest,
    response: Response,
    service: AuthService = Depends(get_auth_service),
    settings: Settings = Depends(get_app_settings),
) -> AuthResponse:
    user = await service.login(payload)
    set_auth_cookie(response, user_id=user.id, settings=settings)
    return AuthResponse(user=UserResponse.model_validate(user))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    settings: Settings = Depends(get_app_settings),
) -> Response:
    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    response.delete_cookie(key=settings.auth_cookie_name, httponly=True, samesite="lax")
    return response


@router.get("/me", response_model=AuthResponse, status_code=status.HTTP_200_OK)
async def get_me(
    user: User = Depends(get_current_user),
) -> AuthResponse:
    return AuthResponse(user=UserResponse.model_validate(user))


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_me(
    user_id: str | None = Depends(get_current_user_id),
    service: AuthService = Depends(get_auth_service),
    settings: Settings = Depends(get_app_settings),
) -> Response:
    await service.delete_current_user(user_id)
    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    response.delete_cookie(key=settings.auth_cookie_name, httponly=True, samesite="lax")
    return response
