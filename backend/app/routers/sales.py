from fastapi import APIRouter, Depends, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List
from backend.app.database import get_db
from backend.app.services.upload_service import UploadService
from backend.app.repositories.upload_repository import UploadRepository
from backend.app import schemas, auth, models

router = APIRouter(prefix="/api/sales", tags=["Sales Management"])

@router.post("/upload", response_model=schemas.ValidationReport)
async def upload_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Processes, validates, and batch-inserts a CSV sales ledger"""
    return await UploadService.process_upload(db, file, current_user.id)

@router.get("/uploads", response_model=List[schemas.UploadResponse])
def get_user_uploads(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Retrieves metadata of previous CSV uploads for the current user"""
    uploads = UploadRepository.list_by_user(db, current_user.id)
    # Map to schema response
    res = []
    for u in uploads:
        res.append(schemas.UploadResponse(
            id=u.id,
            filename=u.filename,
            uploaded_at=u.uploaded_at,
            user_id=u.user_id
        ))
    return res
