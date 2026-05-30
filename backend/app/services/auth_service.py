import re
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from backend.app.repositories.user_repository import UserRepository
from backend.app import auth, schemas, models

class AuthService:
    # Strict password validation regex (Min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special char)
    PASSWORD_REGEX = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$"

    @classmethod
    def register_user(cls, db: Session, user_in: schemas.UserCreate) -> models.User:
        # 1. Validate email structure already done by Pydantic EmailStr
        # 2. Validate Password Complexity
        if not re.match(cls.PASSWORD_REGEX, user_in.password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "Password does not meet complexity requirements. It must be at least 8 characters long "
                    "and contain at least one uppercase letter, one lowercase letter, one digit, and one special character (@$!%*#?&)."
                )
            )

        # 3. Check for duplicates
        existing = UserRepository.get_by_email(db, user_in.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this email address already exists."
            )

        # 4. Hash and create
        hashed_pwd = auth.get_password_hash(user_in.password)
        return UserRepository.create(db, user_in.name, user_in.email, hashed_pwd)

    @classmethod
    def authenticate_user(cls, db: Session, user_in: schemas.UserLogin) -> dict:
        user = UserRepository.get_by_email(db, user_in.email)
        if not user or not auth.verify_password(user_in.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password.",
                headers={"WWW-Authenticate": "Bearer"}
            )

        # Issue JWT Access Token
        access_token = auth.create_access_token(data={"sub": user.email})
        return {"access_token": access_token, "token_type": "bearer"}
