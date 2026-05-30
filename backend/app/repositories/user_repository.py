from sqlalchemy.orm import Session
from backend.app import models

class UserRepository:
    @staticmethod
    def get_by_email(db: Session, email: str) -> models.User:
        return db.query(models.User).filter(models.User.email == email).first()

    @staticmethod
    def get_by_id(db: Session, user_id: str) -> models.User:
        return db.query(models.User).filter(models.User.id == user_id).first()

    @staticmethod
    def create(db: Session, name: str, email: str, password_hash: str) -> models.User:
        user = models.User(name=name, email=email, password_hash=password_hash)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
