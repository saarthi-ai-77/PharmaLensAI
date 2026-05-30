from sqlalchemy.orm import Session
from typing import List
from backend.app import models

class UploadRepository:
    @staticmethod
    def get_by_id(db: Session, upload_id: str, user_id: str) -> models.Upload:
        return db.query(models.Upload).filter(
            models.Upload.id == upload_id,
            models.Upload.user_id == user_id
        ).first()

    @staticmethod
    def get_latest_by_user(db: Session, user_id: str) -> models.Upload:
        return db.query(models.Upload).filter(
            models.Upload.user_id == user_id
        ).order_by(models.Upload.uploaded_at.desc()).first()

    @staticmethod
    def list_by_user(db: Session, user_id: str) -> List[models.Upload]:
        return db.query(models.Upload).filter(
            models.Upload.user_id == user_id
        ).order_by(models.Upload.uploaded_at.desc()).all()

    @staticmethod
    def create(db: Session, user_id: str, filename: str) -> models.Upload:
        upload = models.Upload(user_id=user_id, filename=filename)
        db.add(upload)
        db.commit()
        db.refresh(upload)
        return upload
