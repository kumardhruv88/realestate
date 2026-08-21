from fastapi import HTTPException, Request, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import hashlib
import hmac
import time
import os
import re
from typing import Optional

SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-key-change-in-prod")
ALGORITHM = "HS256"
TOKEN_EXPIRE_HOURS = 24
RATE_LIMIT_WINDOW = 60   # seconds
RATE_LIMIT_MAX = 30      # requests per window

# In-memory rate limiter (use Redis in production)
rate_limit_store: dict = {}

class RateLimiter:
    def __init__(self, max_requests: int, window: int):
        self.max = max_requests
        self.window = window
    
    def is_allowed(self, key: str) -> bool:
        now = time.time()
        if key not in rate_limit_store:
            rate_limit_store[key] = []
        
        # Clean old entries
        rate_limit_store[key] = [
            t for t in rate_limit_store[key]
            if now - t < self.window
        ]
        
        if len(rate_limit_store[key]) >= self.max:
            return False
        
        rate_limit_store[key].append(now)
        return True

rate_limiter = RateLimiter(RATE_LIMIT_MAX, RATE_LIMIT_WINDOW)

def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

async def rate_limit_dependency(request: Request):
    ip = get_client_ip(request)
    if not rate_limiter.is_allowed(ip):
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait."
        )

def create_session_token(session_id: str) -> str:
    payload = {
        "session_id": session_id,
        "iat": int(time.time()),
        "exp": int(time.time()) + TOKEN_EXPIRE_HOURS * 3600
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_session_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(
            token, SECRET_KEY, algorithms=[ALGORITHM]
        )
        return payload.get("session_id")
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid session")

def sanitize_input(text: str) -> str:
    """Remove potentially harmful content from user input."""
    if not text or not isinstance(text, str):
        return ""
    
    # Length limit
    text = text[:2000]
    
    # Remove null bytes
    text = text.replace('\x00', '')
    
    # Remove script injection attempts
    text = re.sub(
        r'<script[^>]*>.*?</script>', '', 
        text, flags=re.IGNORECASE | re.DOTALL
    )
    
    # Remove SQL injection patterns
    sql_patterns = [
        r'(\bUNION\b|\bSELECT\b|\bDROP\b|\bDELETE\b|\bINSERT\b)',
        r'(--|;|\/\*|\*\/)'
    ]
    for pattern in sql_patterns:
        text = re.sub(pattern, '', text, flags=re.IGNORECASE)
    
    return text.strip()

def validate_api_key(request: Request):
    """For internal service-to-service calls."""
    api_key = request.headers.get("X-API-Key")
    expected = os.getenv("INTERNAL_API_KEY", "dev-api-key")
    if not api_key or not expected:
        raise HTTPException(403, "API key required")
    if not hmac.compare_digest(api_key, expected):
        raise HTTPException(403, "Invalid API key")
