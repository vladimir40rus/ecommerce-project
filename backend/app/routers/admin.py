# routers/admin.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func
from sqlalchemy.orm import selectinload
from app.db_depends import get_async_db
from app.auth import get_current_user
from app.models.user import User as UserModel
from app.models.product import Product as ProductModel
from app.models.category import Category as CategoryModel
from app.models.order import Order as OrderModel, OrderItem as OrderItemModel
from app.schemas import User as UserSchema, OrderList

router = APIRouter(prefix="/admin", tags=["admin"])


# Проверка прав администратора
async def get_current_admin(
        current_user: UserModel = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только администраторы могут выполнять это действие"
        )
    return current_user


# ============================================
# УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ
# ============================================

@router.get("/users", response_model=list[UserSchema])
async def get_all_users(
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Получить всех пользователей"""
    result = await db.scalars(select(UserModel))
    return result.all()


@router.put("/users/{user_id}/role")
async def change_user_role(
        user_id: int,
        new_role: str,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Изменить роль пользователя"""
    if new_role not in ["admin", "seller", "buyer"]:
        raise HTTPException(400, "Недопустимая роль")

    user = await db.get(UserModel, user_id)
    if not user:
        raise HTTPException(404, "Пользователь не найден")

    # ⚠️ Защита: нельзя изменить роль самого себя
    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Вы не можете изменить свою собственную роль"
        )

    await db.execute(
        update(UserModel)
        .where(UserModel.id == user_id)
        .values(role=new_role)
    )
    await db.commit()
    return {"message": f"Роль изменена на {new_role}"}


@router.delete("/users/{user_id}")
async def delete_user(
        user_id: int,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Мягкое удаление пользователя"""
    user = await db.get(UserModel, user_id)
    if not user:
        raise HTTPException(404, "Пользователь не найден")

    # ⚠️ Защита: нельзя удалить самого себя
    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Вы не можете удалить самого себя"
        )

    # ⚠️ Защита: нельзя удалить последнего администратора
    if user.role == "admin":
        # Проверяем, есть ли еще активные администраторы
        result = await db.scalars(
            select(UserModel).where(
                UserModel.role == "admin",
                UserModel.is_active == True,
                UserModel.id != user_id
            )
        )
        other_admins = result.all()

        if not other_admins:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Нельзя удалить последнего администратора"
            )

    await db.execute(
        update(UserModel)
        .where(UserModel.id == user_id)
        .values(is_active=False)
    )
    await db.commit()
    return {"message": "Пользователь удален"}


@router.put("/users/{user_id}/restore")
async def restore_user(
        user_id: int,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Восстановить удаленного пользователя"""
    user = await db.get(UserModel, user_id)
    if not user:
        raise HTTPException(404, "Пользователь не найден")

    await db.execute(
        update(UserModel)
        .where(UserModel.id == user_id)
        .values(is_active=True)
    )
    await db.commit()
    return {"message": "Пользователь восстановлен"}


# ============================================
# УПРАВЛЕНИЕ ТОВАРАМИ
# ============================================

@router.get("/products")
async def get_all_products(
        include_inactive: bool = False,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Получить все товары (включая удаленные)"""
    stmt = select(ProductModel)
    if not include_inactive:
        stmt = stmt.where(ProductModel.is_active == True)
    result = await db.scalars(stmt)
    return result.all()


@router.delete("/products/{product_id}")
async def delete_product_by_admin(
        product_id: int,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Мягкое удаление товара"""
    product = await db.get(ProductModel, product_id)
    if not product:
        raise HTTPException(404, "Товар не найден")

    await db.execute(
        update(ProductModel)
        .where(ProductModel.id == product_id)
        .values(is_active=False)
    )
    await db.commit()
    return {"message": "Товар удален"}


@router.put("/products/{product_id}/restore")
async def restore_product_by_admin(
        product_id: int,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Восстановить удаленный товар"""
    product = await db.get(ProductModel, product_id)
    if not product:
        raise HTTPException(404, "Товар не найден")

    await db.execute(
        update(ProductModel)
        .where(ProductModel.id == product_id)
        .values(is_active=True)
    )
    await db.commit()
    return {"message": "Товар восстановлен"}


# ============================================
# УПРАВЛЕНИЕ КАТЕГОРИЯМИ
# ============================================

@router.post("/categories")
async def create_category_by_admin(
        name: str,
        parent_id: int | None = None,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Создать категорию"""
    new_category = CategoryModel(
        name=name,
        parent_id=parent_id,
        is_active=True
    )
    db.add(new_category)
    await db.commit()
    await db.refresh(new_category)
    return new_category


@router.delete("/categories/{category_id}")
async def delete_category_by_admin(
        category_id: int,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Мягкое удаление категории"""
    category = await db.get(CategoryModel, category_id)
    if not category:
        raise HTTPException(404, "Категория не найдена")

    await db.execute(
        update(CategoryModel)
        .where(CategoryModel.id == category_id)
        .values(is_active=False)
    )
    await db.commit()
    return {"message": "Категория удалена"}


@router.put("/categories/{category_id}/restore")
async def restore_category(
        category_id: int,
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """Восстановить удаленную категорию"""
    category = await db.get(CategoryModel, category_id)
    if not category:
        raise HTTPException(404, "Категория не найдена")

    await db.execute(
        update(CategoryModel)
        .where(CategoryModel.id == category_id)
        .values(is_active=True)
    )
    await db.commit()
    return {"message": "Категория восстановлена"}

# ============================================
# УПРАВЛЕНИЕ ЗАКАЗАМИ
# ============================================

@router.get("/orders", response_model=OrderList)
async def get_all_orders(
        page: int = Query(1, ge=1),
        page_size: int = Query(20, ge=1, le=200),
        status_filter: str | None = Query(None, description="Фильтр по статусу"),
        db: AsyncSession = Depends(get_async_db),
        admin: UserModel = Depends(get_current_admin)
):
    """
    Получить все заказы всех пользователей с пагинацией.

    Опционально можно фильтровать по статусу: `pending`, `ready`, `delivered`, `cancelled`.
    """
    # Базовый запрос
    base_stmt = select(OrderModel)
    count_stmt = select(func.count(OrderModel.id))

    if status_filter:
        if status_filter not in ("pending", "ready", "delivered", "cancelled"):
            raise HTTPException(400, "Недопустимый статус")
        base_stmt = base_stmt.where(OrderModel.status == status_filter)
        count_stmt = count_stmt.where(OrderModel.status == status_filter)

    # Всего заказов
    total = await db.scalar(count_stmt)

    # Список заказов с позициями и товарами
    result = await db.scalars(
        base_stmt
        .options(
            selectinload(OrderModel.items).selectinload(OrderItemModel.product),
        )
        .order_by(OrderModel.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    orders = result.all()

    return OrderList(
        items=orders,
        total=total or 0,
        page=page,
        page_size=page_size,
    )