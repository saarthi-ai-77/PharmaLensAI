from sqlalchemy.orm import Session
from backend.app import models

class ReportRepository:
    @staticmethod
    def get_by_upload_id(db: Session, upload_id: str) -> models.AIReport:
        return db.query(models.AIReport).filter(
            models.AIReport.upload_id == upload_id
        ).first()

    @staticmethod
    def create(db: Session, upload_id: str, summary: str) -> models.AIReport:
        # Check if already exists to prevent duplicate key constraint violations
        existing = db.query(models.AIReport).filter(
            models.AIReport.upload_id == upload_id
        ).first()
        if existing:
            existing.summary = summary
            db.commit()
            db.refresh(existing)
            return existing

        report = models.AIReport(upload_id=upload_id, summary=summary)
        db.add(report)
        db.commit()
        db.refresh(report)
        return report
