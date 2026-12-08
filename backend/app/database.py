import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

# 1. Берем URL из переменной окружения (Railway её передаст).
# Если переменной нет (локальный запуск), используем значение по умолчанию.
raw_db_url = os.getenv(
    "DATABASE_URL", 
    "postgresql+asyncpg://postgres:postgres@localhost:5432/ecommerce_db"
)

# 2. Если строка начинается с postgresql:// (как дает Railway), 
# то принудительно меняем её на postgresql+asyncpg:// для асинхронного драйвера.
if raw_db_url.startswith("postgresql://"):
    DATABASE_URL = raw_db_url.replace("postgresql://", "postgresql+asyncpg://", 1)
else:
    DATABASE_URL = raw_db_url

# Для отладки (чтобы видеть в логах, куда подключаемся)
print(f"🔥 ПОДКЛЮЧЕНИЕ К БД: {DATABASE_URL.split('@')[-1]}") # Показываем только хост

# Создаём асинхронный движок
async_engine = create_async_engine(DATABASE_URL, echo=True)

# Настраиваем фабрику сеансов
async_session_maker = async_sessionmaker(async_engine, expire_on_commit=False, class_=AsyncSession)

class Base(DeclarativeBase):
    pass