from fastapi import APIRouter, Depends, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List
from backend.app.database import get_db
from backend.app.services.upload_service import UploadService
from backend.app.repositories.upload_repository import UploadRepository
from backend.app import schemas, models

router = APIRouter(prefix="/api/sales", tags=["Sales Management"])

@router.post("/upload", response_model=schemas.ValidationReport)
async def upload_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Processes, validates, and batch-inserts a CSV sales ledger"""
    return await UploadService.process_upload(db, file)

@router.get("/uploads", response_model=List[schemas.UploadResponse])
def get_all_uploads(
    db: Session = Depends(get_db)
):
    """Retrieves metadata of previous CSV uploads anonymously"""
    uploads = UploadRepository.list_all(db)
    # Map to schema response
    res = []
    for u in uploads:
        res.append(schemas.UploadResponse(
            id=u.id,
            filename=u.filename,
            uploaded_at=u.uploaded_at
        ))
    return res
