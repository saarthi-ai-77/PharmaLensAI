from sqlalchemy.orm import Session
from typing import List
from backend.app import models

class UploadRepository:
    @staticmethod
    def get_by_id(db: Session, upload_id: str) -> models.Upload:
        return db.query(models.Upload).filter(
            models.Upload.id == upload_id
        ).first()

    @staticmethod
    def get_latest(db: Session) -> models.Upload:
        return db.query(models.Upload).order_by(
            models.Upload.uploaded_at.desc()
        ).first()

    @staticmethod
    def list_all(db: Session) -> List[models.Upload]:
        return db.query(models.Upload).order_by(
            models.Upload.uploaded_at.desc()
        ).all()

    @staticmethod
    def create(db: Session, filename: str) -> models.Upload:
        upload = models.Upload(filename=filename)
        db.add(upload)
        db.commit()
        db.refresh(upload)
        return upload
