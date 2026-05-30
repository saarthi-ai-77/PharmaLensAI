import os
import sys
from dotenv import load_dotenv

# Load variables from .env if present
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
JWT_SECRET = os.getenv("JWT_SECRET")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
FRONTEND_URL = os.getenv("FRONTEND_URL")
ENVIRONMENT = os.getenv("ENVIRONMENT", "production")

# Define required variables
REQUIRED_VARS = {
    "DATABASE_URL": DATABASE_URL,
    "JWT_SECRET": JWT_SECRET,
    "GROQ_API_KEY": GROQ_API_KEY,
    "FRONTEND_URL": FRONTEND_URL
}

# If running unit tests, mock missing environment values to prevent failure
IS_TESTING = "pytest" in sys.modules or os.getenv("TESTING") == "true"

if IS_TESTING:
    DATABASE_URL = DATABASE_URL or "sqlite:///./test_pharmalens.db"
    JWT_SECRET = JWT_SECRET or "mock_test_secret_key_1928374"
    GROQ_API_KEY = GROQ_API_KEY or "gsk_mockkey"
    FRONTEND_URL = FRONTEND_URL or "http://localhost:3000"
    ENVIRONMENT = "testing"
else:
    missing = [name for name, val in REQUIRED_VARS.items() if not val]
    if missing:
        raise RuntimeError(
            f"Startup Failed: The following required environment variables are missing: {', '.join(missing)}. "
            f"Please check your .env file or hosting provider's dashboard settings."
        )
