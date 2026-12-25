from datetime import datetime, timedelta, timezone
import hmac

import bcrypt
from fastapi import APIRouter, Depends, Header, HTTPException, status
from jose import JWTError, jwt
from pydantic import BaseModel

from db import getConnection

router = APIRouter(prefix="/auth", tags=["auth"])

SECRET_KEY = "random_string"
ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60


class TokenRequest(BaseModel):
    token: str


class LoginRequest(BaseModel):
    login: str
    password: str


class LoginResponse(BaseModel):
    id: int
    surname: str
    name: str
    patronymic: str | None = None
    role: str
    token: str


def verify_password(plain_password: str, stored_password: str) -> bool:
    if stored_password.startswith(("$2a$", "$2b$", "$2y$")):
        try:
            return bcrypt.checkpw(
                plain_password.encode("utf-8"),
                stored_password.encode("utf-8"),
            )
        except ValueError:
            return False
    # Поддержка незахешированных паролей из исходного бэкапа shoeStore2
    return hmac.compare_digest(plain_password, stored_password)


@router.post("/", response_model=LoginResponse)
def login(body: LoginRequest):
    return check_pass(body)


@router.post("/checkToken")
def c_token(body: TokenRequest):
    return check_token(body.token)


def check_pass(body: LoginRequest) -> LoginResponse:
    conn = getConnection()
    try:
        with conn.cursor(as_dict=True) as cursor:
            cursor.execute(
                """
                SELECT u.id, u.login, u.pass, u.surname, u.name, u.patronymic, r.name AS role
                FROM [users.] u
                JOIN roles r ON r.id = u.role_id
                WHERE u.login = %s
                """,
                (body.login.strip(),),
            )
            user = cursor.fetchone()

        if not user or not verify_password(body.password, user["pass"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Неверный логин или пароль.",
            )

        return LoginResponse(
            id=user["id"],
            surname=(user["surname"] or "").strip(),
            name=(user["name"] or "").strip(),
            patronymic=user["patronymic"].strip() if user["patronymic"] else None,
            role=user["role"],
            token=create_token(user["login"]),
        )
    finally:
        conn.close()


def create_token(user_login: str) -> str:
    expired = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_EXPIRE_MINUTES)
    payload = {"sub": user_login, "exp": expired}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def check_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_login = payload.get("sub")
        if not user_login:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Недействительный токен.",
            )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Токен недействителен или истёк.",
        )

    conn = getConnection()
    try:
        with conn.cursor(as_dict=True) as cursor:
            cursor.execute(
                """
                SELECT u.id, u.login, u.surname, u.name, u.patronymic, r.name AS role
                FROM [users.] u
                JOIN roles r ON r.id = u.role_id
                WHERE u.login = %s
                """,
                (user_login,),
            )
            user = cursor.fetchone()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Пользователь не найден.",
            )
        user["surname"] = (user["surname"] or "").strip()
        user["name"] = (user["name"] or "").strip()
        if user["patronymic"]:
            user["patronymic"] = user["patronymic"].strip()
        return user
    finally:
        conn.close()


def get_current_user(authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Требуется авторизация.",
        )
    token = authorization.removeprefix("Bearer ").strip()
    return check_token(token)


def require_admin(user: dict = Depends(get_current_user)):
    if user.get("role") != "Администратор":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Доступ разрешён только администратору.",
        )
    return user
