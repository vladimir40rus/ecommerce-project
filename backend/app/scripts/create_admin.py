# scripts/create_admin.py
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.models.user import User as UserModel
from app.auth import hash_password
from app.config import DATABASE_URL


async def create_admin():
    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as db:
        # Проверяем, есть ли уже администратор
        from sqlalchemy import select
        result = await db.scalars(
            select(UserModel).where(UserModel.role == "admin")
        )
        if result.first():
            print("Администратор уже существует")
            return

        # Создаем администратора
        admin = UserModel(
            email="admin@example.com",
            hashed_password=hash_password("admin123"),
            role="admin",
            is_active=True
        )
        db.add(admin)
        await db.commit()
        print("✅ Администратор создан:")
        print(f"   Email: admin@example.com")
        print(f"   Пароль: admin123")


if __name__ == "__main__":
    asyncio.run(create_admin())