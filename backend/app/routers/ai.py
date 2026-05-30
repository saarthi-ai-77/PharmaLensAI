from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import Optional
import io

from backend.app.database import get_db
from backend.app.services.llm_service import LLMService
from backend.app.services.report_service import ReportService
from backend.app.repositories.upload_repository import UploadRepository
from backend.app.repositories.report_repository import ReportRepository
from backend.app import schemas, auth, models

router = APIRouter(tags=["AI Systems & Reports"])

@router.get("/api/ai/insights", response_model=schemas.AIReportResponse)
def get_insights(
    upload_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Retrieves cached or compiles new AI executive analysis and suggestions"""
    if not upload_id:
        latest = UploadRepository.get_latest_by_user(db, current_user.id)
        if not latest:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Please upload a CSV file to generate insights."
            )
        upload_id = latest.id
    else:
        upload = UploadRepository.get_by_id(db, upload_id, current_user.id)
        if not upload:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Dataset not found or access denied."
            )

    # Check cached report
    existing = ReportRepository.get_by_upload_id(db, upload_id)
    if existing:
        return existing

    # Generate new
    summary = LLMService.generate_insights(db, upload_id)
    return ReportRepository.create(db, upload_id, summary)


@router.post("/api/ai/chat", response_model=schemas.ChatResponse)
def post_chat(
    chat_req: schemas.ChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Answers queries grounded in uploaded CSV data using Groq LLM API"""
    upload = UploadRepository.get_by_id(db, chat_req.upload_id, current_user.id)
    if not upload:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Access denied or dataset not found."
        )

    response_text = LLMService.chat_analyst(db, chat_req.upload_id, chat_req.query)
    return {"response": response_text}


@router.get("/api/report/pdf")
def get_pdf_report(
    upload_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Compiles and exports a beautifully structured PDF document of the insights"""
    if not upload_id:
        latest = UploadRepository.get_latest_by_user(db, current_user.id)
        if not latest:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Please upload a CSV file to compile a report."
            )
        upload_id = latest.id
    else:
        upload = UploadRepository.get_by_id(db, upload_id, current_user.id)
        if not upload:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Dataset not found."
            )

    # Retrieve or generate summary
    report = ReportRepository.get_by_upload_id(db, upload_id)
    if not report:
        summary = LLMService.generate_insights(db, upload_id)
        report = ReportRepository.create(db, upload_id, summary)

    pdf_bytes = ReportService.generate_pdf_report(db, upload_id, report.summary)
    
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=PharmaLens_Report_{upload_id[:8]}.pdf"}
    )
