import asyncio
import hashlib
import hmac
import logging
import os

import requests
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Annotated

import asyncpg
import jwt
from fastapi import (
    Cookie,
    Depends,
    FastAPI,
    File,
    Form,
    Header,
    HTTPException,
    Query,
    Request,
    UploadFile,
    status,
)
from fastapi.exceptions import HTTPException as FastAPIHTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials  # <-- ДОБАВЛЕНО
from pydantic import WithJsonSchema
from supabase import Client, create_client

import ai
import database
from database import FurUpdate, ReportCreate, UserAuth, UserLocationsUpdate
from notifications.router import router as notifications_router
from notifications.scheduler import (
    run_due_campaigns,
    run_scheduler,
    start_after_publication,
)

logger = logging.getLogger(__name__)

# --- НАСТРОЙКИ SUPABASE STORAGE ---
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
BUCKET_NAME = "pets"
MAX_PHOTO_SIZE = 5 * 1024 * 1024  # 5 МБ

supabase: Client | None = None
if SUPABASE_URL and SUPABASE_KEY:
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
else:
    logger.warning(
        "ВНИМАНИЕ: SUPABASE_URL или SUPABASE_KEY не заданы. Загрузка фото не активна."
    )

# --- НАСТРОЙКИ БЕЗОПАСНОСТИ ---
SECRET_KEY = os.getenv("SECRET_KEY")
USERS = {}

admin_user = os.getenv("ADMIN_USERNAME")
admin_pass = os.getenv("ADMIN_PASSWORD")
if admin_user and admin_pass:
    USERS[admin_user] = admin_pass

for key in os.environ:
    if key.startswith("MANAGER_USERNAME"):
        suffix = key.replace("MANAGER_USERNAME", "")
        password_key = f"MANAGER_PASSWORD{suffix}"
        username = os.getenv(key)
        password = os.getenv(password_key)
        if username and password:
            USERS[username] = password

if not SECRET_KEY or not USERS:
    logger.critical(
        "КРИТИЧЕСКАЯ ОШИБКА: Не заданы SECRET_KEY или список пользователей!"
    )
    raise SystemExit(1)

ALGORITHM = "HS256"
templates = Jinja2Templates(directory="templates")

CORS_ORIGINS = [
    o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()
]

frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
if frontend_url and frontend_url not in CORS_ORIGINS:
    CORS_ORIGINS.append(frontend_url)

if not CORS_ORIGINS:
    CORS_ORIGINS = ["http://localhost:8000"]

CORS_ORIGIN_REGEX = os.getenv(
    "CORS_ORIGIN_REGEX", r"https://[a-z0-9-]+\.onrender\.com"
).strip()

# --- НОВЫЕ ФУНКЦИИ БЕЗОПАСНОСТИ ДЛЯ SWAGGER ---
security_bearer = HTTPBearer()
security_optional = HTTPBearer(auto_error=False)

# --- ИСПРАВЛЕНИЕ ЗАГРУЗКИ ФОТО В SWAGGER ---
# Начиная с FastAPI 0.129.1 схема OpenAPI для UploadFile содержит
# contentMediaType вместо format: "binary". Swagger UI 5.x не понимает
# contentMediaType и показывает текстовое поле вместо кнопки "Choose File".
# Содержимое файла уходит строкой без filename, Starlette парсит её не как
# файл, и запрос падает с 422 "Expected UploadFile, received: <class 'str'>".
# Явная JSON-схема возвращает кнопку выбора файла. Работает и на старых
# версиях FastAPI.
# Источник: https://github.com/fastapi/fastapi/discussions/14975
UploadImage = Annotated[
    UploadFile,
    WithJsonSchema({"type": "string", "format": "binary"}),
]


# --- ФУНКЦИИ ПАРОЛЕЙ И УДАЛЕНИЯ ФОТО ---
def hash_password(password: str) -> str:
    salt = os.urandom(16)
    pwd_hash = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100_000)
    return f"{salt.hex()}:{pwd_hash.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, hash_hex = stored_hash.split(":")
        salt = bytes.fromhex(salt_hex)
        pwd_hash = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt, 100_000
        )
        return hmac.compare_digest(pwd_hash.hex(), hash_hex)
    except (ValueError, TypeError):
        return False


async def delete_photo_from_storage(photo_url: str | None):
    if not photo_url or not supabase:
        return
    try:
        file_name = photo_url.split("/")[-1].split("?")[0]
        await asyncio.to_thread(
            lambda: supabase.storage.from_(BUCKET_NAME).remove([file_name])
        )
    except Exception as e:
        logger.error(f"Не удалось удалить фото {photo_url} из Storage: {e}")


def validate_coordinates(latitude: float | None, longitude: float | None) -> None:
    if (latitude is None) != (longitude is None):
        raise HTTPException(
            status_code=422,
            detail="Передайте обе координаты: latitude и longitude (или ни одной)",
        )
    if latitude is not None and not (-90 <= latitude <= 90):
        raise HTTPException(status_code=422, detail="Широта вне диапазона [-90, 90]")
    if longitude is not None and not (-180 <= longitude <= 180):
        raise HTTPException(status_code=422, detail="Долгота вне диапазона [-180, 180]")


# --- ФУНКЦИИ JWT ---
def create_access_token(username: str, hours: int = 2):
    expire = datetime.now(timezone.utc) + timedelta(hours=hours)
    to_encode = {"sub": username, "exp": expire}
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def verify_admin_token(
    access_token: str | None = Cookie(default=None, alias="access_token"),
):
    if not access_token:
        raise HTTPException(status_code=401, detail="Вы не авторизованы")
    try:
        payload = jwt.decode(access_token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str | None = payload.get("sub")
        if not username or username not in USERS:
            raise HTTPException(status_code=401, detail="Неверный пользователь")
        return username
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Токен истек")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Неверный токен")


def _decode_user_id(token: str) -> int:
    """Декодирует Bearer-токен пользователя и возвращает его id из БД."""
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    sub = str(payload.get("sub"))
    if not sub.startswith("user:"):
        raise HTTPException(status_code=401, detail="Неверный тип токена")
    try:
        return int(sub.split(":", 1)[1])
    except ValueError:
        raise HTTPException(status_code=401, detail="Неверный тип токена")


# ИЗМЕНЕНО: Используем HTTPBearer для Swagger
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security_bearer),
) -> dict:
    try:
        user_id = _decode_user_id(credentials.credentials)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Неверный или истекший токен")
    async with database.pool.acquire() as conn:
        user = await conn.fetchrow(
            "SELECT id, email FROM fur_users WHERE id = $1;", user_id
        )
    if not user:
        raise HTTPException(status_code=401, detail="Пользователь не найден")
    return dict(user)


# ИЗМЕНЕНО: Принимает и куки (для админа), и Bearer (для юзера)
async def get_current_actor(
    access_token: str | None = Cookie(default=None, alias="access_token"),
    credentials: HTTPAuthorizationCredentials | None = Depends(security_optional),
) -> dict:
    is_admin = False
    user: dict | None = None

    if access_token:
        try:
            verify_admin_token(access_token)
            is_admin = True
        except HTTPException:
            pass

    if credentials:
        try:
            user_id = _decode_user_id(credentials.credentials)
            async with database.pool.acquire() as conn:
                db_user = await conn.fetchrow(
                    "SELECT id, email FROM fur_users WHERE id = $1;", user_id
                )
            if db_user:
                user = dict(db_user)
        except Exception:
            pass

    if not is_admin and not user:
        raise HTTPException(status_code=401, detail="Требуется авторизация")

    return {"is_admin": is_admin, "user": user}


async def cleanup_found_pets():
    while True:
        try:
            async with database.pool.acquire() as conn:
                deleted_rows = await conn.fetch("""
                    WITH deleted AS (
                        DELETE FROM lost_pets
                        WHERE status = 'found'
                          AND found_at < NOW() - INTERVAL '3 days'
                        RETURNING id, user_id, species, moderation_status, found_at, photo_url
                    ), archived AS (
                        INSERT INTO found_pet_archive (id, user_id, species, moderation_status, found_at)
                        SELECT id, user_id, species, moderation_status, found_at FROM deleted
                        ON CONFLICT (id) DO NOTHING
                    )
                    SELECT id, photo_url FROM deleted;
                """)
                if deleted_rows:
                    for row in deleted_rows:
                        await delete_photo_from_storage(row["photo_url"])
                    logger.info(
                        f"Автоочистка БД: удалены старые записи ({len(deleted_rows)})"
                    )
        except asyncpg.PostgresError as e:
            logger.error(f"Ошибка БД при автоудалении животных: {e}")

        await asyncio.sleep(3600)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await database.startup()
    async with database.pool.acquire() as conn:
        await conn.execute(
            "ALTER TABLE lost_pets ADD COLUMN IF NOT EXISTS contact_phone TEXT;"
        )
        await conn.execute(
            "ALTER TABLE lost_pets ALTER COLUMN contact_email DROP NOT NULL;"
        )
        await conn.execute(
            "ALTER TABLE lost_pets ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;"
        )
        await conn.execute(
            "ALTER TABLE lost_pets ADD COLUMN IF NOT EXISTS moderation_status TEXT DEFAULT 'pending';"
        )
        await conn.execute(
            "ALTER TABLE lost_pets ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;"
        )
        await conn.execute(
            "ALTER TABLE lost_pets ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;"
        )
        await conn.execute(
            "ALTER TABLE fur_users ADD COLUMN IF NOT EXISTS locations JSONB"
            " NOT NULL DEFAULT '[]';"
        )
        # AI: эмбеддинг фото для поиска «возможно, нашёлся ваш питомец».
        await conn.execute(
            "ALTER TABLE lost_pets ADD COLUMN IF NOT EXISTS photo_embedding JSONB;"
        )
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS pet_matches (
                id BIGSERIAL PRIMARY KEY,
                lost_pet_id BIGINT NOT NULL REFERENCES lost_pets(id) ON DELETE CASCADE,
                found_pet_id BIGINT NOT NULL REFERENCES lost_pets(id) ON DELETE CASCADE,
                score REAL NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                UNIQUE (lost_pet_id, found_pet_id)
            );
            """
        )
        await conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_pet_matches_lost ON pet_matches (lost_pet_id);"
        )
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS found_pet_archive (
                id BIGINT PRIMARY KEY,
                user_id BIGINT,
                species TEXT,
                moderation_status TEXT,
                found_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            """
        )
        # ОПТИМИЗАЦИЯ: индексы под частые фильтры списков и автоочистку.
        await conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_lost_pets_status_moderation"
            " ON lost_pets (status, moderation_status);"
        )
        await conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_lost_pets_found_at"
            " ON lost_pets (found_at) WHERE status = 'found';"
        )

    cleanup_task = asyncio.create_task(cleanup_found_pets())

    scheduler_task: asyncio.Task | None = None
    if os.getenv("PUSH_SCHEDULER_ENABLED", "").strip() == "1":
        scheduler_task = asyncio.create_task(run_scheduler())
        logger.info("Push scheduler (PR #17) запущен")
    else:
        logger.info("Push scheduler выключен (PUSH_SCHEDULER_ENABLED != 1)")

    try:
        yield
    finally:
        cleanup_task.cancel()
        if scheduler_task:
            scheduler_task.cancel()

        try:
            await cleanup_task
        except asyncio.CancelledError:
            pass

        if scheduler_task:
            try:
                await scheduler_task
            except asyncio.CancelledError:
                pass

        await database.shutdown()


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)


@app.exception_handler(FastAPIHTTPException)
async def custom_http_exception_handler(request: Request, exc: FastAPIHTTPException):
    if exc.status_code == 401 and "text/html" in request.headers.get("accept", ""):
        return RedirectResponse(url="/login", status_code=status.HTTP_303_SEE_OTHER)
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.get("/openapi.json", include_in_schema=False)
async def get_openapi(admin: str = Depends(verify_admin_token)):
    return app.openapi()


@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui_html(admin: str = Depends(verify_admin_token)):
    return get_swagger_ui_html(openapi_url="/openapi.json", title="API Docs")


app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(notifications_router)


# --- АВТОРИЗАЦИЯ ПОЛЬЗОВАТЕЛЕЙ ---
@app.post("/api/auth/register", status_code=201)
async def register_user(data: UserAuth):
    async with database.pool.acquire() as conn:
        existing = await conn.fetchrow(
            "SELECT id FROM fur_users WHERE email = $1;", data.email
        )
        if existing:
            raise HTTPException(status_code=400, detail="Данный email уже занят")

        pwd_hash = hash_password(data.password)
        try:
            new_user = await conn.fetchrow(
                "INSERT INTO fur_users (email, password_hash) VALUES ($1, $2) RETURNING id, email;",
                data.email,
                pwd_hash,
            )
        except asyncpg.UniqueViolationError:
            raise HTTPException(status_code=400, detail="Данный email уже занят")

    token = create_access_token(f"user:{new_user['id']}", hours=72)
    return {"access_token": token, "token_type": "bearer", "user": dict(new_user)}


@app.post("/api/auth/login")
async def login_user(data: UserAuth):
    async with database.pool.acquire() as conn:
        user = await conn.fetchrow(
            "SELECT id, email, password_hash FROM fur_users WHERE email = $1;",
            data.email,
        )
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")

    token = create_access_token(f"user:{user['id']}", hours=72)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user["id"], "email": user["email"]},
    }


@app.get("/api/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user


@app.get("/api/auth/locations")
async def get_user_locations(current_user: dict = Depends(get_current_user)):
    """Частые места пользователя (до 6 точек на карте)."""
    async with database.pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT locations FROM fur_users WHERE id = $1;",
            current_user["id"],
        )
    return {"locations": (row["locations"] if row else None) or []}


@app.put("/api/auth/locations")
async def update_user_locations(
    data: UserLocationsUpdate,
    current_user: dict = Depends(get_current_user),
):
    if len(data.locations) > 6:
        raise HTTPException(status_code=400, detail="Можно сохранить не более 6 точек")

    cleaned = []
    for point in data.locations:
        validate_coordinates(point.latitude, point.longitude)
        cleaned.append({"latitude": point.latitude, "longitude": point.longitude})

    async with database.pool.acquire() as conn:
        await conn.execute(
            "UPDATE fur_users SET locations = $1::jsonb WHERE id = $2;",
            cleaned,
            current_user["id"],
        )
    return {"message": "Места сохранены", "locations": cleaned}


@app.post("/api/auth/logout")
async def logout_user():
    return {"message": "Выход выполнен"}


# --- API ЭНДПОИНТЫ ---
@app.get("/api/pets")
async def get_all_pets(
    species: str | None = None,
    report_type: str | None = None,
    pet_status: str = Query(default="active", alias="status"),
    moderation_status: str = "approved",
    time_filter: str | None = Query(default=None, description="hour, day, week, month"),
):
    query = "SELECT * FROM lost_pets WHERE 1=1"
    params = []

    if pet_status != "all":
        params.append(pet_status.strip().lower())
        query += f" AND status = ${len(params)}"
    if moderation_status != "all":
        params.append(moderation_status.strip().lower())
        query += f" AND moderation_status = ${len(params)}"
    if species:
        params.append(species.strip().lower())
        query += f" AND LOWER(species) = ${len(params)}"
    if report_type:
        params.append(report_type.strip().lower())
        query += f" AND report_type = ${len(params)}"

    # НОВОЕ: Фильтрация по времени
    if time_filter:
        if time_filter == "hour":
            query += " AND COALESCE(published_at, NOW()) >= NOW() - INTERVAL '1 hour'"
        elif time_filter == "day":
            query += " AND COALESCE(published_at, NOW()) >= NOW() - INTERVAL '1 day'"
        elif time_filter == "week":
            query += " AND COALESCE(published_at, NOW()) >= NOW() - INTERVAL '7 days'"
        elif time_filter == "month":
            query += " AND COALESCE(published_at, NOW()) >= NOW() - INTERVAL '1 month'"
        # "all" просто не добавляет условий

    query += " ORDER BY id DESC"

    async with database.pool.acquire() as conn:
        to_get = await conn.fetch(query, *params)
    return [dict(row) for row in to_get]


@app.get("/api/my-pets")
async def get_my_pets(current_user: dict = Depends(get_current_user)):
    async with database.pool.acquire() as conn:
        rows = await conn.fetch(
            "SELECT * FROM lost_pets WHERE user_id = $1 ORDER BY id DESC;",
            current_user["id"],
        )
        result = [dict(row) for row in rows]
        # AI-совпадения: «возможно, нашёлся ваш питомец» (для баннеров в кабинете).
        pet_ids = [row["id"] for row in rows]
        if pet_ids:
            match_rows = await conn.fetch(
                """
                SELECT m.lost_pet_id, m.score,
                       p.id, p.name, p.species, p.breed, p.street,
                       p.photo_url, p.report_type
                FROM pet_matches m
                JOIN lost_pets p ON p.id = m.found_pet_id
                WHERE m.lost_pet_id = ANY($1::bigint[])
                ORDER BY m.score DESC;
                """,
                pet_ids,
            )
            by_pet: dict[int, list[dict]] = {}
            for m in match_rows:
                by_pet.setdefault(m["lost_pet_id"], []).append(
                    {
                        "pet_id": m["id"],
                        "name": m["name"],
                        "species": m["species"],
                        "breed": m["breed"],
                        "street": m["street"],
                        "photo_url": m["photo_url"],
                        "report_type": m["report_type"],
                        "similarity": round(float(m["score"]), 3),
                    }
                )
            for item in result:
                item["possible_matches"] = by_pet.get(item["id"], [])
    return result


@app.get("/api/species")
async def get_active_species():
    async with database.pool.acquire() as conn:
        rows = await conn.fetch("""
            SELECT DISTINCT TRIM(LOWER(species)) AS species
            FROM lost_pets
            WHERE status = 'active' 
              AND moderation_status = 'approved' 
              AND species IS NOT NULL 
              AND species != ''
            ORDER BY species;
        """)
    return [row["species"] for row in rows]


@app.get("/api/breeds")
async def get_active_breeds(species: str | None = None):
    query = """
        SELECT DISTINCT TRIM(breed) AS breed 
        FROM lost_pets 
        WHERE status = 'active' 
          AND moderation_status = 'approved' 
          AND breed IS NOT NULL 
          AND TRIM(breed) != ''
    """
    params = []
    if species:
        params.append(species.strip().lower())
        query += f" AND LOWER(TRIM(species)) = ${len(params)}"

    query += " ORDER BY breed;"

    async with database.pool.acquire() as conn:
        rows = await conn.fetch(query, *params)
    return [row["breed"] for row in rows]


@app.get("/api/pets/{fur_id}")
async def get_one_pet(fur_id: int):
    async with database.pool.acquire() as conn:
        pet = await conn.fetchrow("SELECT * FROM lost_pets WHERE id = $1;", fur_id)
    if pet is None:
        raise HTTPException(status_code=404, detail="Питомец не найден")
    return dict(pet)


@app.get("/api/stats")
async def get_stats():
    """Живая статистика для главной страницы."""
    async with database.pool.acquire() as conn:
        found_count = await conn.fetchval(
            "SELECT "
            "(SELECT COUNT(*) FROM lost_pets WHERE status = 'found' AND moderation_status = 'approved') + "
            "(SELECT COUNT(*) FROM found_pet_archive WHERE moderation_status = 'approved');"
        )
        active_count = await conn.fetchval(
            "SELECT COUNT(*) FROM lost_pets "
            "WHERE status = 'active' AND moderation_status = 'approved';"
        )
        web_radars = await conn.fetchval(
            "SELECT COUNT(*) FROM push_subscriptions WHERE is_active = TRUE;"
        )
        mobile_radars = await conn.fetchval(
            "SELECT COUNT(*) FROM expo_push_tokens WHERE is_active = TRUE;"
        )
    return {
        "found_count": int(found_count or 0),
        "active_count": int(active_count or 0),
        "active_radars": int(web_radars or 0) + int(mobile_radars or 0),
    }


HAVERSINE_KM = (
    "6371 * ACOS(LEAST(1, GREATEST(-1, "
    "COS(RADIANS($1)) * COS(RADIANS(latitude)) * COS(RADIANS(longitude) - RADIANS($2)) "
    "+ SIN(RADIANS($1)) * SIN(RADIANS(latitude)) "
    ")))"
)


@app.get("/api/pets/{fur_id}/matches")
async def get_pet_matches(fur_id: int):
    """Похожие объявления рядом (противоположный тип, тот же вид, до 10 км)."""
    async with database.pool.acquire() as conn:
        pet = await conn.fetchrow(
            "SELECT latitude, longitude, report_type, species "
            "FROM lost_pets WHERE id = $1;",
            fur_id,
        )
        if pet is None:
            raise HTTPException(status_code=404, detail="Питомец не найден")
        if pet["latitude"] is None or pet["longitude"] is None:
            return []

        rows = await conn.fetch(
            f"""
            SELECT id, name, species, breed, street, comment, photo_url,
                   report_type, published_at, distance_km
            FROM (
                SELECT id, name, species, breed, street, comment, photo_url,
                       report_type, published_at,
                       ROUND(({HAVERSINE_KM})::numeric, 1) AS distance_km
                FROM lost_pets
                WHERE id <> $3
                  AND status = 'active'
                  AND moderation_status = 'approved'
                  AND report_type <> $4
                  AND latitude IS NOT NULL
                  AND longitude IS NOT NULL
                  AND ($5::text IS NULL OR LOWER(TRIM(species)) = LOWER(TRIM($5)))
            ) AS candidates
            WHERE distance_km <= 10
            ORDER BY distance_km
            LIMIT 5;
            """,
            pet["latitude"],
            pet["longitude"],
            fur_id,
            pet["report_type"],
            pet["species"],
        )

        # AI-совпадения по фото (CLIP) — приоритетнее гео-эвристики.
        ai_rows = await conn.fetch(
            """
            SELECT p.id, p.name, p.species, p.breed, p.street, p.comment,
                   p.photo_url, p.report_type, p.published_at, m.score AS similarity
            FROM pet_matches m
            JOIN lost_pets p
              ON p.id = (CASE WHEN m.lost_pet_id = $1 THEN m.found_pet_id
                              ELSE m.lost_pet_id END)
            WHERE m.lost_pet_id = $1 OR m.found_pet_id = $1
            ORDER BY m.score DESC
            LIMIT 5;
            """,
            fur_id,
        )
    merged = []
    seen = set()
    for row in ai_rows:
        item = dict(row)
        item["similarity"] = round(float(row["similarity"]), 3)
        seen.add(row["id"])
        merged.append(item)
    for row in rows:
        if row["id"] not in seen:
            merged.append(dict(row))
    return merged


# --- AI: валидация фото, автозаполнение вида/породы, «возможно, нашёлся ваш питомец» ---
MATCH_THRESHOLD = float(os.getenv("MATCH_THRESHOLD", "0.80"))


@app.post("/api/ai/analyze-photo")
async def analyze_pet_photo(
    photo: UploadImage = File(...),
    current_user: dict = Depends(get_current_user),
):
    """Проверка фото (есть ли животное) и определение вида/породы для формы."""
    if not ai.hf_enabled():
        raise HTTPException(status_code=503, detail="AI-проверка не настроена на сервере")
    data = await photo.read()
    if not data:
        raise HTTPException(status_code=422, detail="Пустой файл фото")
    try:
        return await asyncio.to_thread(ai.analyze_photo, data)
    except ai.AIUnavailable:
        raise HTTPException(status_code=503, detail="AI-сервис недоступен, попробуйте позже")


async def notify_match_owner(owner_user_id, lost_pet_id, found_pet_id, score):
    from notifications.service import send_match_notification

    try:
        await send_match_notification(owner_user_id, lost_pet_id, found_pet_id, score)
    except Exception:
        logger.exception("Не удалось отправить уведомление о совпадении фото")


async def run_photo_matching(pet_id: int, image_bytes: bytes | None = None) -> None:
    """
    Считает эмбеддинг фото объявления и ищет совпадения lost<->found.
    Совпадение: косинусная близость CLIP-эмбеддингов >= MATCH_THRESHOLD.
    Владельцу «потеряшки» отправляется адресное push-уведомление.
    Любая ошибка не влияет на основное объявление (фича необязательная).
    """
    if not ai.hf_enabled():
        return
    try:
        async with database.pool.acquire() as conn:
            pet = await conn.fetchrow(
                "SELECT id, user_id, report_type, photo_url, photo_embedding"
                " FROM lost_pets WHERE id = $1;",
                pet_id,
            )
        if pet is None:
            return

        embedding = pet["photo_embedding"]
        if embedding is None:
            data = image_bytes
            if data is None and pet["photo_url"]:
                def _download(url: str) -> bytes:
                    resp = requests.get(url, timeout=20)
                    resp.raise_for_status()
                    return resp.content

                data = await asyncio.to_thread(_download, pet["photo_url"])
            if not data:
                return
            embedding = await asyncio.to_thread(ai.photo_embedding, data)
            if not embedding:
                return
            import json as _json

            async with database.pool.acquire() as conn:
                await conn.execute(
                    "UPDATE lost_pets SET photo_embedding = $1::jsonb WHERE id = $2;",
                    _json.dumps(embedding),
                    pet_id,
                )

        opposite = "lost" if pet["report_type"] == "found" else "found"
        async with database.pool.acquire() as conn:
            candidates = await conn.fetch(
                """
                SELECT id, user_id, photo_embedding FROM lost_pets
                WHERE report_type = $1
                  AND status = 'active'
                  AND moderation_status = 'approved'
                  AND id <> $2
                  AND photo_embedding IS NOT NULL
                  AND (user_id IS NULL OR user_id IS DISTINCT FROM $3);
                """,
                opposite,
                pet_id,
                pet["user_id"],
            )

        for cand in candidates:
            cand_emb = cand["photo_embedding"]
            if not isinstance(cand_emb, list) or len(cand_emb) != ai.EMBEDDING_DIM:
                continue
            score = ai.cosine_similarity(embedding, cand_emb)
            if score < MATCH_THRESHOLD:
                continue
            if pet["report_type"] == "found":
                lost_id, found_id = cand["id"], pet_id
            else:
                lost_id, found_id = pet_id, cand["id"]
            async with database.pool.acquire() as conn:
                inserted = await conn.fetchval(
                    """
                    INSERT INTO pet_matches (lost_pet_id, found_pet_id, score)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (lost_pet_id, found_pet_id) DO NOTHING
                    RETURNING id;
                    """,
                    lost_id,
                    found_id,
                    score,
                )
            if inserted:
                # Уведомляем владельца объявления «потерян» (нового или найденного).
                if pet["report_type"] == "found":
                    owner_user_id = cand["user_id"]
                else:
                    owner_user_id = pet["user_id"]
                await notify_match_owner(owner_user_id, lost_id, found_id, score)
    except ai.AIUnavailable:
        logger.warning("AI недоступен, сопоставление фото пропущено (pet %s)", pet_id)
    except Exception:
        logger.exception("Ошибка сопоставления фото для pet %s", pet_id)


def _upload_photo(file_name: str, file_bytes: bytes, content_type: str | None) -> str:
    """Загружает фото в Supabase Storage и возвращает публичный URL.

    ОПТИМИЗАЦИЯ: загрузка и получение URL выполняются в одном потоке,
    а не двумя последовательными asyncio.to_thread.
    """
    bucket = supabase.storage.from_(BUCKET_NAME)
    bucket.upload(
        path=file_name,
        file=file_bytes,
        file_options={"content-type": content_type, "upsert": "true"},
    )
    return bucket.get_public_url(file_name)


async def reverse_geocode_street(latitude: float, longitude: float) -> str:
    """Подставляет улицу по координатам (Nominatim/OpenStreetMap), если пользователь её не вписал."""
    def _fetch():
        try:
            response = requests.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={
                    "format": "jsonv2",
                    "lat": latitude,
                    "lon": longitude,
                    "zoom": 18,
                    "accept-language": "ru",
                },
                headers={"User-Agent": "foxtrail/1.0 (pet finder)"},
                timeout=5,
            )
            if response.status_code != 200:
                return None
            address = response.json().get("address") or {}
            road = (
                address.get("road")
                or address.get("pedestrian")
                or address.get("residential")
                or address.get("neighbourhood")
                or address.get("suburb")
                or address.get("hamlet")
                or address.get("city")
                or address.get("town")
                or address.get("village")
            )
            house = address.get("house_number")
            if road and house:
                return f"{road}, {house}"
            return road
        except Exception:
            return None

    result = await asyncio.to_thread(_fetch)
    return (result or "")[:100]


@app.post("/api/pets", status_code=201)
async def create_fur(
    name: str | None = Form(default=None, max_length=100),
    species: str = Form(..., min_length=2, max_length=50),
    breed: str | None = Form(default=None, max_length=100),
    street: str | None = Form(default=None, max_length=100),
    latitude: float | None = Form(default=None),
    longitude: float | None = Form(default=None),
    report_type: str = Form(default="lost", pattern="^(lost|found)$"),
    comment: str = Form(default="", max_length=2000),
    contact_email: str | None = Form(default=None, max_length=100),
    contact_phone: str | None = Form(default=None, max_length=100),
    # ИЗМЕНЕНО: UploadImage вместо UploadFile, чинит выбор файла в Swagger UI.
    photo: UploadImage = File(default=None),
    current_user: dict = Depends(get_current_user),
):
    validate_coordinates(latitude, longitude)

    clean_email = (
        contact_email.strip() if contact_email and contact_email.strip() else None
    )
    clean_phone = (
        contact_phone.strip() if contact_phone and contact_phone.strip() else None
    )

    if not clean_email and not clean_phone:
        raise HTTPException(
            status_code=422,
            detail="Укажите хотя бы один способ связи: contact_email или contact_phone (телефон / Telegram)",
        )

    clean_species = species.strip().lower()
    name_val = name.strip() if name and name.strip() else None
    breed_val = breed.strip() if breed and breed.strip() else None
    clean_street = street.strip() if street and street.strip() else None
    if clean_street is None and latitude is not None and longitude is not None:
        clean_street = await reverse_geocode_street(latitude, longitude)
    street_val = clean_street or ""
    user_id = current_user["id"]
    has_photo = bool(photo and photo.filename)

    if has_photo:
        if not photo.content_type or not photo.content_type.startswith("image/"):
            raise HTTPException(
                status_code=400, detail="Можно загружать только изображения"
            )
        if not supabase:
            raise HTTPException(
                status_code=500, detail="Хранилище фото не настроено на сервере"
            )

    file_bytes: bytes | None = None
    if has_photo:
        file_bytes = await photo.read()
        if len(file_bytes) > MAX_PHOTO_SIZE:
            raise HTTPException(status_code=413, detail="Фото не должно превышать 5 МБ")

    initial_mod_status = "pending" if has_photo else "approved"

    # AI-валидация фото и автозаполнение вида/породы (если HF_TOKEN настроен).
    # Любая ошибка AI не блокирует создание объявления, кроме явного «на фото не животное».
    if has_photo and ai.hf_enabled():
        try:
            analysis = await asyncio.to_thread(ai.analyze_photo, file_bytes)
        except (ai.AIUnavailable, Exception):
            logger.warning("AI-анализ фото не удался, объявление принимается без проверки")
            analysis = None
        if analysis and not analysis.get("animal"):
            raise HTTPException(
                status_code=400,
                detail="На фото не распознано животное. Загрузите фотографию питомца.",
            )
        if analysis and analysis.get("animal"):
            if not species.strip() and analysis.get("species"):
                clean_species = analysis["species"]
            if analysis.get("breed") and not (breed and breed.strip()):
                breed_val = analysis["breed"]

    # ИСПРАВЛЕНИЕ: Вычисляем время публикации в Python, чтобы избежать ошибки типов в asyncpg
    published_at_val = (
        datetime.now(timezone.utc) if initial_mod_status == "approved" else None
    )

    async with database.pool.acquire() as conn, conn.transaction():
        new_pet = await conn.fetchrow(
            """
            INSERT INTO lost_pets (
                user_id, name, species, breed, street, latitude, longitude,
                report_type, comment, contact_email, contact_phone,
                moderation_status, published_at
            )
            VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
            )
            RETURNING *;
            """,
            user_id,
            name_val,
            clean_species,
            breed_val,
            street_val,
            latitude,
            longitude,
            report_type,
            comment.strip(),
            clean_email,
            clean_phone,
            initial_mod_status,
            published_at_val,  # <-- Передаем вычисленное время (или None)
        )
        pet_id = new_pet["id"]

        if (
            initial_mod_status == "approved"
            and latitude is not None
            and longitude is not None
        ):
            await start_after_publication(
                pet_id, latitude, longitude, new_pet["published_at"], connection=conn
            )

    if has_photo:
        file_ext = (
            photo.filename.rsplit(".", 1)[-1].lower()
            if "." in photo.filename
            else "jpg"
        )
        file_name = f"pet_{pet_id}.{file_ext}"
        try:
            public_url = await asyncio.to_thread(
                _upload_photo, file_name, file_bytes, photo.content_type
            )
            async with database.pool.acquire() as conn:
                new_pet = await conn.fetchrow(
                    "UPDATE lost_pets SET photo_url = $1 WHERE id = $2 RETURNING *;",
                    public_url,
                    pet_id,
                )
            # AI: эмбеддинг фото + поиск «возможно, нашёлся ваш питомец».
            await run_photo_matching(pet_id, image_bytes=file_bytes)
        except Exception:
            # ИЗМЕНЕНО: logger.exception пишет полный traceback в журнал Render,
            # чтобы было видно точную причину ошибки загрузки фото.
            logger.exception(f"Не удалось загрузить фото для pet_id={pet_id}")
            try:
                async with database.pool.acquire() as conn:
                    await conn.execute("DELETE FROM lost_pets WHERE id = $1;", pet_id)
            except asyncpg.PostgresError as db_err:
                logger.error(f"Не удалось откатить запись pet_id={pet_id}: {db_err}")
            raise HTTPException(
                status_code=500, detail="Не удалось сохранить фото, попробуйте позже"
            )

    return {"message": "Заявка добавлена", "data": dict(new_pet)}


@app.patch("/api/pets/{fur_id}")
async def update_fur(
    fur_id: int, data: FurUpdate, actor: dict = Depends(get_current_actor)
):
    async with database.pool.acquire() as conn:
        pet = await conn.fetchrow("SELECT * FROM lost_pets WHERE id = $1;", fur_id)
        if not pet:
            raise HTTPException(status_code=404, detail="Питомец не найден")

        if not actor["is_admin"]:
            if not actor["user"] or pet["user_id"] != actor["user"]["id"]:
                raise HTTPException(
                    status_code=403,
                    detail="Вы можете редактировать только свои объявления",
                )

        new_latitude = data.latitude if data.latitude is not None else pet["latitude"]
        new_longitude = (
            data.longitude if data.longitude is not None else pet["longitude"]
        )
        validate_coordinates(new_latitude, new_longitude)

        async with conn.transaction():
            updated_pet = await conn.fetchrow(
                """
                UPDATE lost_pets SET
                    name = COALESCE($1, name),
                    species = COALESCE($2, species),
                    breed = COALESCE($3, breed),
                    street = COALESCE($4, street),
                    latitude = COALESCE($5, latitude),
                    longitude = COALESCE($6, longitude),
                    comment = COALESCE($7, comment),
                    contact_email = COALESCE($8, contact_email),
                    contact_phone = COALESCE($9, contact_phone)
                WHERE id = $10
                RETURNING *;
                """,
                data.name,
                data.species,
                data.breed,
                data.street,
                data.latitude,
                data.longitude,
                data.comment,
                data.contact_email,
                data.contact_phone,
                fur_id,
            )

            if (
                updated_pet["status"] == "active"
                and updated_pet["moderation_status"] == "approved"
                and updated_pet["published_at"] is not None
                and updated_pet["latitude"] is not None
                and updated_pet["longitude"] is not None
            ):
                await start_after_publication(
                    updated_pet["id"],
                    updated_pet["latitude"],
                    updated_pet["longitude"],
                    updated_pet["published_at"],
                    connection=conn,
                )

    return {"message": "Объявление обновлено", "data": dict(updated_pet)}


@app.delete("/api/pets/{fur_id}")
async def dell_fur(fur_id: int, actor: dict = Depends(get_current_actor)):
    is_admin = actor["is_admin"]
    owner_id = actor["user"]["id"] if actor["user"] else None

    async with database.pool.acquire() as conn:
        pet = await conn.fetchrow(
            "SELECT id, user_id, photo_url FROM lost_pets WHERE id = $1;", fur_id
        )
        if pet is None:
            raise HTTPException(status_code=404, detail="Питомец с таким ID не найден")

        if not is_admin:
            if not actor["user"] or pet["user_id"] != owner_id:
                raise HTTPException(
                    status_code=403, detail="Вы можете удалять только свои объявления"
                )
        await conn.execute("DELETE FROM lost_pets WHERE id = $1;", fur_id)

    await delete_photo_from_storage(pet["photo_url"])
    return {"message": f"Животное с id={fur_id} и его фото удалены"}


@app.patch("/api/pets/{fur_id}/found")
async def mark_as_found(fur_id: int, actor: dict = Depends(get_current_actor)):
    async with database.pool.acquire() as conn, conn.transaction():
        pet = await conn.fetchrow(
            "SELECT * FROM lost_pets WHERE id = $1 FOR UPDATE;", fur_id
        )
        if not pet:
            raise HTTPException(
                status_code=404, detail="Животное с таким ID не найдено"
            )

        if not actor["is_admin"]:
            if not actor["user"] or pet["user_id"] != actor["user"]["id"]:
                raise HTTPException(
                    status_code=403,
                    detail="Закрыть поиск может только автор или администратор",
                )

        if pet["status"] != "active":
            raise HTTPException(
                status_code=409, detail="Животное уже помечено как найденное"
            )

        found_at = datetime.now(timezone.utc)
        await conn.execute(
            """
            INSERT INTO found_pet_archive (id, user_id, species, moderation_status, found_at)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (id) DO NOTHING;
            """,
            pet["id"],
            pet["user_id"],
            pet["species"],
            pet["moderation_status"],
            found_at,
        )
        await conn.execute("DELETE FROM lost_pets WHERE id = $1;", fur_id)

    await delete_photo_from_storage(pet["photo_url"])
    return {
        "message": "Поиск закрыт, объявление удалено",
        "data": {**dict(pet), "status": "found", "found_at": found_at},
    }


@app.post("/api/pets/{fur_id}/report")
async def report_pet(fur_id: int, report: ReportCreate, request: Request):
    forwarded_for = request.headers.get("x-forwarded-for")
    client_ip = (
        forwarded_for.split(",")[0].strip()
        if forwarded_for
        else (request.client.host if request.client else "unknown")
    )

    count = 0
    async with database.pool.acquire() as conn, conn.transaction():
        pet = await conn.fetchrow("SELECT id FROM lost_pets WHERE id = $1;", fur_id)
        if not pet:
            raise HTTPException(status_code=404, detail="Объявление не найдено")

        already_reported = await conn.fetchval(
            "SELECT 1 FROM pet_reports WHERE pet_id = $1 AND reporter_ip = $2;",
            fur_id,
            client_ip,
        )
        if already_reported:
            raise HTTPException(
                status_code=409, detail="Вы уже отправляли жалобу на это объявление"
            )

        await conn.execute(
            "INSERT INTO pet_reports (pet_id, reason, reporter_ip) VALUES ($1, $2, $3);",
            fur_id,
            report.reason.strip(),
            client_ip,
        )
        count = await conn.fetchval(
            "SELECT COUNT(DISTINCT reporter_ip) FROM pet_reports WHERE pet_id = $1;",
            fur_id,
        )

        if count >= 3:
            await conn.execute(
                """
                UPDATE lost_pets
                SET moderation_status = 'pending',
                    moderation_reason = 'Скрыто по жалобам пользователей'
                WHERE id = $1;
                """,
                fur_id,
            )

    return {"message": "Жалоба принята", "reports_count": count}


# --- ЭНДПОИНТЫ АВТОРИЗАЦИИ ---
@app.get("/login")
async def login_page(request: Request):
    return templates.TemplateResponse(request=request, name="login.html", context={})


@app.post("/login")
async def login(request: Request, username: str = Form(...), password: str = Form(...)):
    stored_password = USERS.get(username)
    if stored_password and hmac.compare_digest(stored_password, password):
        token = create_access_token(username, hours=2)
        response = RedirectResponse(url="/admin", status_code=303)
        response.set_cookie(
            key="access_token",
            value=token,
            httponly=True,
            secure=True,  # Стенд на HTTPS (Render)
            samesite="lax",
            max_age=7200,
        )
        return response
    else:
        return templates.TemplateResponse(
            request=request,
            name="login.html",
            context={"error": "Неверный логин или пароль"},
            status_code=401,
        )


@app.get("/logout")
async def logout():
    response = RedirectResponse(url="/login", status_code=303)
    response.delete_cookie("access_token")
    return response


# --- АДМИНКА ---
@app.get("/admin")
async def admin_panel(request: Request, admin: str = Depends(verify_admin_token)):
    async with database.pool.acquire() as conn:
        inf = await conn.fetch("SELECT * FROM lost_pets ORDER BY id DESC;")
    return templates.TemplateResponse(
        request=request, name="admin.html", context={"pets": [dict(row) for row in inf]}
    )


@app.post("/admin/delete/{fur_id}")
async def admin_delete_pet(fur_id: int, admin: str = Depends(verify_admin_token)):
    async with database.pool.acquire() as conn:
        deleted_pet = await conn.fetchrow(
            "DELETE FROM lost_pets WHERE id = $1 RETURNING photo_url;", fur_id
        )
    if deleted_pet:
        await delete_photo_from_storage(deleted_pet["photo_url"])
    return RedirectResponse(url="/admin", status_code=303)


@app.post("/admin/found/{fur_id}")
async def admin_found_pet(fur_id: int, admin: str = Depends(verify_admin_token)):
    async with database.pool.acquire() as conn:
        await conn.execute(
            "UPDATE lost_pets SET status = 'found', found_at = NOW() WHERE id = $1 AND status = 'active';",
            fur_id,
        )
    return RedirectResponse(url="/admin", status_code=303)


@app.post("/admin/activate/{fur_id}")
async def admin_activate_pet(fur_id: int, admin: str = Depends(verify_admin_token)):
    """
    Возвращает статус животного в 'active' и перезапускает Push-рассылку с нуля.
    """
    async with database.pool.acquire() as conn, conn.transaction():
        pet = await conn.fetchrow(
            "UPDATE lost_pets SET status = 'active', found_at = NULL, published_at = NOW() WHERE id = $1 RETURNING *;",
            fur_id,
        )

        if pet:
            await conn.execute("DELETE FROM push_campaigns WHERE pet_id = $1;", fur_id)
            await conn.execute("DELETE FROM push_recipients WHERE pet_id = $1;", fur_id)
            await conn.execute("DELETE FROM push_deliveries WHERE pet_id = $1;", fur_id)

            if (
                pet["moderation_status"] == "approved"
                and pet["latitude"] is not None
                and pet["longitude"] is not None
            ):
                await start_after_publication(
                    pet_id=pet["id"],
                    latitude=pet["latitude"],
                    longitude=pet["longitude"],
                    published_at=pet["published_at"],
                    connection=conn,
                )

    return RedirectResponse(url="/admin", status_code=303)


@app.post("/admin/approve/{fur_id}")
async def admin_approve_pet(fur_id: int, admin: str = Depends(verify_admin_token)):
    """
    Одобрение и постановка в очередь push — в одной транзакции.
    """
    async with database.pool.acquire() as conn, conn.transaction():
        pet = await conn.fetchrow(
            """
            UPDATE lost_pets
            SET moderation_status = 'approved',
                moderation_reason = NULL,
                published_at = COALESCE(published_at, NOW())
            WHERE id = $1
            RETURNING *;
            """,
            fur_id,
        )

        if pet and pet["latitude"] is not None and pet["longitude"] is not None:
            await start_after_publication(
                pet["id"],
                pet["latitude"],
                pet["longitude"],
                pet["published_at"],
                connection=conn,
            )

    if pet:
        # AI-сопоставление фото в фоне, чтобы не тормозить редирект админа.
        asyncio.create_task(run_photo_matching(fur_id))

    return RedirectResponse(url="/admin", status_code=303)


@app.post("/admin/reject/{fur_id}")
async def admin_reject_pet(fur_id: int, admin: str = Depends(verify_admin_token)):
    async with database.pool.acquire() as conn:
        await conn.execute(
            "UPDATE lost_pets SET moderation_status = 'rejected', moderation_reason = 'Отклонено администратором' WHERE id = $1;",
            fur_id,
        )
    return RedirectResponse(url="/admin", status_code=303)


# --- РУЧНОЙ ТРИГГЕР ПЛАНИРОВЩИКА (для админа) ---
@app.post("/api/admin/process-push-jobs")
async def admin_process_push_jobs(admin: str = Depends(verify_admin_token)):
    """
    Прогнать очередь вручную.
    """
    await run_due_campaigns()
    return {"message": "Очередь push обработана"}
