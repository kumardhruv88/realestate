from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
import time
import logging
import json

logger = logging.getLogger("elena.security")

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        
        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin"
        response.headers["Permissions-Policy"] = (
            "microphone=(self), camera=()"
        )
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline'; "
            "style-src 'self' 'unsafe-inline' fonts.googleapis.com; "
            "font-src fonts.gstatic.com; "
            "img-src 'self' images.unsplash.com picsum.photos data:; "
            "connect-src 'self' wss: ws:;"
        )
        return response

class RequestLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start = time.time()
        
        # Log request (sanitize sensitive fields)
        body = None
        if request.method == "POST":
            try:
                # Note: Reading body directly in middleware can consume the stream in Starlette.
                # Since we don't strictly need to log the body, we'll keep it simple for now or use request._body.
                # We'll just pass.
                pass
            except:
                pass
        
        response = await call_next(request)
        
        duration = (time.time() - start) * 1000
        logger.info(
            f"{request.method} {request.url.path} "
            f"â†’ {response.status_code} "
            f"[{duration:.0f}ms]"
        )
        
        # Slow request warning
        if duration > 1000:
            logger.warning(
                f"SLOW REQUEST: {request.url.path} "
                f"took {duration:.0f}ms"
            )
        
        return response

class InputSanitizationMiddleware(BaseHTTPMiddleware):
    """Sanitize all incoming request bodies."""
    
    SKIP_PATHS = ["/health", "/api/docs", "/openapi.json"]
    
    async def dispatch(self, request: Request, call_next):
        if request.url.path in self.SKIP_PATHS:
            return await call_next(request)
        
        if request.method in ["POST", "PUT", "PATCH"]:
            try:
                body = await request.body()
                if body:
                    data = json.loads(body)
                    sanitized = self._sanitize_dict(data)
                    # Reconstruct request with sanitized body
                    request._body = json.dumps(
                        sanitized
                    ).encode()
            except:
                pass
        
        return await call_next(request)
    
    def _sanitize_dict(self, data: dict) -> dict:
        from security.auth import sanitize_input
        if isinstance(data, dict):
            return {
                k: self._sanitize_dict(v) 
                for k, v in data.items()
            }
        elif isinstance(data, str):
            return sanitize_input(data)
        elif isinstance(data, list):
            return [self._sanitize_dict(i) for i in data]
        return data
