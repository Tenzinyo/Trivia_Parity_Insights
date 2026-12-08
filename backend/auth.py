import os
import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from dotenv import load_dotenv

load_dotenv()
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")

security = HTTPBearer(auto_error=False)


async def _fetch_authenticated_profile(
    credentials: HTTPAuthorizationCredentials | None,
    missing_msg: str,
) -> dict:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=missing_msg,
        )

    token = credentials.credentials
    headers = {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": f"Bearer {token}",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        user_res = await client.get(f"{SUPABASE_URL}/auth/v1/user", headers=headers)
        if user_res.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid or expired session ({user_res.status_code}: {user_res.text})",
            )
        user = user_res.json()
        
        # email = user.get("email", "").strip().lower()
            # if not email.endswith(".edu"):
            # raise HTTPException(
            # status_code=status.HTTP_403_FORBIDDEN,
            # detail="Only registered Teacher accounts with a .edu email can generate quizzes.",
            # )

        prof_res = await client.get(
            f"{SUPABASE_URL}/rest/v1/profiles",
            headers=headers,
            params={"id": f"eq.{user['id']}", "select": "id,role,display_name"},
        )
        profiles = prof_res.json() if prof_res.status_code == 200 else []
        if not profiles:
            return {"id": user["id"], "role": "student"}
        return profiles[0]


async def require_teacher(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        return {"id": "local-dev-teacher", "role": "teacher"}

    profile = await _fetch_authenticated_profile(
        credentials,
        "Please sign in with a Teacher account to generate quizzes.",
    )
    if profile.get("role") != "teacher":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only registered Teacher accounts can generate quizzes.",
        )
    return profile


async def require_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        return {"id": "local-dev-user", "role": "student"}

    return await _fetch_authenticated_profile(
        credentials,
        "Please sign in to generate a study quiz.",
    )