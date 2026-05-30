from pydantic import BaseModel, EmailStr, Field
from datetime import datetime, date
from typing import List, Optional

# --- User Auth ---
class UserCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: EmailStr

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None


# --- CSV Validation ---
class ValidationErrorItem(BaseModel):
    row: int
    column: str
    value: str
    error: str

class ValidationReport(BaseModel):
    filename: str
    total_rows: int
    valid_rows: int
    invalid_rows: int
    errors: List[ValidationErrorItem]
    upload_id: Optional[str] = None

class UploadResponse(BaseModel):
    id: str
    filename: str
    uploaded_at: datetime
    user_id: str

    class Config:
        from_attributes = True


# --- Analytics & Dashboard ---
class KPICardsResponse(BaseModel):
    revenue: float
    orders: int
    quantity_sold: int
    avg_order_value: float
    growth_rate: float  # Month-over-Month growth rate percentage

class ProductRankingItem(BaseModel):
    product: str
    revenue: float
    quantity: int
    percentage: float

class RegionRankingItem(BaseModel):
    region: str
    revenue: float
    percentage: float

class MonthlyTrendItem(BaseModel):
    month: str  # e.g., "YYYY-MM"
    revenue: float
    quantity: int
    growth: float  # percentage

class AnalyticsResponse(BaseModel):
    kpis: KPICardsResponse
    products: List[ProductRankingItem]
    regions: List[RegionRankingItem]
    trends: List[MonthlyTrendItem]
    all_products: List[str]
    all_regions: List[str]


# --- AI Chat & Report ---
class ChatRequest(BaseModel):
    query: str
    upload_id: str

class ChatResponse(BaseModel):
    response: str

class AIReportResponse(BaseModel):
    id: str
    upload_id: str
    summary: str
    generated_at: datetime

    class Config:
        from_attributes = True
