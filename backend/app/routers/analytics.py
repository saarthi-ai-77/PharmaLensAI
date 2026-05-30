from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional
from backend.app.database import get_db
from backend.app.services.analytics_service import AnalyticsService
from backend.app.repositories.upload_repository import UploadRepository
from backend.app import schemas, auth, models

router = APIRouter(prefix="/api/analytics", tags=["Analytics Dashboard"])

@router.get("", response_model=schemas.AnalyticsResponse)
def get_analytics(
    upload_id: Optional[str] = Query(None),
    product: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Fetches sales aggregated values, region shares, and monthly growth rates"""
    # 1. Resolve Upload ID
    if not upload_id:
        latest = UploadRepository.get_latest_by_user(db, current_user.id)
        if not latest:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No sales files found. Please upload a CSV dataset first."
            )
        upload_id = latest.id
    else:
        # Verify dataset ownership
        upload = UploadRepository.get_by_id(db, upload_id, current_user.id)
        if not upload:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Access denied or dataset not found."
            )

    return AnalyticsService.get_dashboard_analytics(
        db=db,
        upload_id=upload_id,
        product=product,
        region=region,
        start_date=start_date,
        end_date=end_date
    )
