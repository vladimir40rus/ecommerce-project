from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.review import Reviews as ReviewModel
from app.models.order import Order as OrderModel, OrderItem as OrderItemModel
from app.models import Product as ProductModel
from app.models.user import User as UserModel
from app.schemas import Review as ReviewSchema, ReviewCreate
from app.db_depends import get_async_db
from app.auth import get_current_user, get_current_buyer
from app.services.review_service import update_product_rating

router = APIRouter(
    tags=["reviews"],
    prefix="/reviews",
)


# ============================================
# GET /reviews/ — ВСЕ ОТЗЫВЫ (для админа/отладки)
# ============================================

@router.get("/", response_model=list[ReviewSchema], status_code=status.HTTP_200_OK)
async def get_all_reviews(db: AsyncSession = Depends(get_async_db)):
    """Возвращает список всех активных отзывов."""
    stmt = await db.scalars(
        select(ReviewModel).where(ReviewModel.is_active == True)
    )
    return stmt.all()


# ============================================
# POST /reviews/ — СОЗДАТЬ ОТЗЫВ
# ============================================

@router.post("/", response_model=ReviewSchema, status_code=status.HTTP_201_CREATED)
async def create_review(
    payload: ReviewCreate,
    db: AsyncSession = Depends(get_async_db),
    current_buyer: UserModel = Depends(get_current_buyer),
):
    """Создаёт новый отзыв (только для покупателя)."""
    # 1. Проверяем товар
    product = await db.scalar(
        select(ProductModel).where(
            ProductModel.id == payload.product_id,
            ProductModel.is_active == True,
        )
    )
    if not product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Товар не существует или неактивен",
        )

    # 2. Проверяем, не оставлял ли уже отзыв
    existing = await db.scalar(
        select(ReviewModel).where(
            ReviewModel.product_id == payload.product_id,
            ReviewModel.user_id == current_buyer.id,
            ReviewModel.is_active == True,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Вы уже оставили отзыв на этот товар",
        )
    # 3. НОВАЯ ПРОВЕРКА: Покупал ли пользователь этот товар?
    purchase_check = await db.scalar(
        select(OrderItemModel.id)
        .join(OrderModel, OrderModel.id == OrderItemModel.order_id)
        .where(
            OrderModel.user_id == current_buyer.id,
            OrderItemModel.product_id == payload.product_id,
            OrderModel.status.in_(["delivered", "ready"])  # Товар получен или готов к выдаче
        )
    )

    if not purchase_check:
        raise HTTPException(
            status_code=400,
            detail="Вы можете оставить отзыв только на товар, который приобрели и получили."
        )


    # 4. Создаём отзыв
    db_review = ReviewModel(
        product_id=payload.product_id,
        grade=payload.grade,
        comment=payload.comment,
        user_id=current_buyer.id,
        is_active=True,
    )
    db.add(db_review)

    # 5. СНАЧАЛА commit — чтобы новый отзыв попал в БД
    await db.commit()
    await db.refresh(db_review)

    # 6. ПОТОМ пересчитываем рейтинг (уже с новым отзывом)
    await update_product_rating(db, payload.product_id)
    await db.commit()

    return db_review


# ============================================
# PUT /reviews/{id} — РЕДАКТИРОВАТЬ ОТЗЫВ
# ============================================

@router.put("/{review_id}", response_model=ReviewSchema)
async def update_review(
    review_id: int,
    payload: ReviewCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    """Редактирует отзыв (только автор или админ)."""
    review = await db.scalar(
        select(ReviewModel).where(
            ReviewModel.id == review_id,
            ReviewModel.is_active == True,
        )
    )
    if not review:
        raise HTTPException(status_code=404, detail="Отзыв не найден")

    # Проверка прав
    if review.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Можно редактировать только свой отзыв",
        )

    review.grade = payload.grade
    review.comment = payload.comment
    await db.commit()

    # Пересчитываем рейтинг
    await update_product_rating(db, review.product_id)
    await db.commit()

    await db.refresh(review)
    return review


# ============================================
# DELETE /reviews/{id} — УДАЛИТЬ ОТЗЫВ (мягко)
# ============================================

@router.delete("/{review_id}", response_model=ReviewSchema)
async def delete_review(
    review_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    """Мягко удаляет отзыв (автор или админ)."""
    review = await db.scalar(
        select(ReviewModel).where(
            ReviewModel.id == review_id,
            ReviewModel.is_active == True,
        )
    )
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Отзыв не найден или уже удалён",
        )

    # Проверка прав
    is_author = review.user_id == current_user.id
    is_admin = current_user.role == "admin"
    if not is_author and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Можно удалять только свои отзывы",
        )

    review.is_active = False
    await db.commit()

    # Пересчитываем рейтинг
    await update_product_rating(db, review.product_id)
    await db.commit()

    await db.refresh(review)
    return review