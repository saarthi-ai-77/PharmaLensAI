import time
import logging
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from backend.app.database import engine, Base
from backend.app.config import FRONTEND_URL, ENVIRONMENT
from backend.app.routers import auth, sales, analytics, ai

# Setup logging configuration
logging.basicConfig(
    level=logging.INFO if ENVIRONMENT != "testing" else logging.WARNING,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("pharmalens.api")

# Initialize database schemas
try:
    Base.metadata.create_all(bind=engine)
    logger.info("Database schemas synchronized successfully.")
except Exception as e:
    logger.critical(f"Failed to initialize database tables: {str(e)}")

app = FastAPI(
    title="PharmaLens AI Backend",
    version="1.0.0",
    docs_url=None if ENVIRONMENT == "production" else "/docs",
    redoc_url=None if ENVIRONMENT == "production" else "/redoc"
)

# 1. CORS Hardening: Restrict to configured frontend URL
if FRONTEND_URL:
    origins = [FRONTEND_URL]
    # Allow localhost for development flexibility if in dev mode
    if ENVIRONMENT == "development" and "http://localhost:3000" not in origins:
        origins.append("http://localhost:3000")
else:
    origins = ["http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Security Hardening: Lightweight In-Memory Rate Limiter Middleware
class RateLimiterMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, limit: int = 120, window: int = 60):
        super().__init__(app)
        self.limit = limit
        self.window = window
        self.ips = {}  # IP address -> list of request timestamps

    async def dispatch(self, request: Request, call_next):
        # Allow health checks without rate limits
        if request.url.path == "/health":
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        now = time.time()

        # Clean old logs
        if client_ip not in self.ips:
            self.ips[client_ip] = []
        
        self.ips[client_ip] = [t for t in self.ips[client_ip] if now - t < self.window]

        if len(self.ips[client_ip]) >= self.limit:
            logger.warning(f"Rate limit tripped by client IP: {client_ip}")
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "success": False,
                    "message": "Too many requests. Please slow down and try again.",
                    "details": f"Limit of {self.limit} requests per {self.window}s exceeded."
                }
            )

        self.ips[client_ip].append(now)
        return await call_next(request)

app.add_middleware(RateLimiterMiddleware, limit=120, window=60)

# 3. Global Exception Handler & Structured Logging
@app.middleware("http")
async def global_exception_handler(request: Request, call_next):
    try:
        response = await call_next(request)
        return response
    except Exception as e:
        logger.error(f"Uncaught Exception on path '{request.url.path}': {str(e)}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "message": "A critical internal server error occurred.",
                "details": str(e) if ENVIRONMENT != "production" else "Check backend logs for details."
            }
        )

# 4. Expose Health Endpoint (GET /health)
@app.get("/health", tags=["System Diagnostics"])
def health_check():
    """Diagnostic check to monitor api availability"""
    return {"status": "healthy"}

# 5. Register Clean Architecture API Routers
app.include_router(auth.router)
app.include_router(sales.router)
app.include_router(analytics.router)
app.include_router(ai.router)
