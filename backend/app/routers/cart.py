from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth import get_current_user
from app.db_depends import get_async_db
from app.models.cart_items import CartItem as CartItemModel
from app.models.product import Product as ProductModel
from app.models.user import User as UserModel
from app.models.order import Order as OrderModel, OrderItem as OrderItemModel
from app.schemas import (
    Cart as CartSchema,
    CartItem as CartItemSchema,
    CartItemCreate,
    CartItemUpdate,
    Order as OrderSchema,
)

router = APIRouter(prefix="/cart", tags=["cart"])


# ============================================
# ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
# ============================================

async def _ensure_product_available(db: AsyncSession, product_id: int) -> ProductModel:
    """Проверяет, что товар существует и активен. Возвращает товар."""
    result = await db.scalars(
        select(ProductModel).where(
            ProductModel.id == product_id,
            ProductModel.is_active == True,
        )
    )
    product = result.first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found or inactive",
        )
    return product


async def _get_cart_item(
    db: AsyncSession, user_id: int, product_id: int
) -> CartItemModel | None:
    """Ищет позицию корзины по user_id + product_id."""
    result = await db.scalars(
        select(CartItemModel)
        .options(selectinload(CartItemModel.product))
        .where(
            CartItemModel.user_id == user_id,
            CartItemModel.product_id == product_id,
        )
    )
    return result.first()


async def _build_cart(db: AsyncSession, user_id: int) -> CartSchema:
    """Собирает корзину с итогами (items, total_quantity, total_price)."""
    result = await db.scalars(
        select(CartItemModel)
        .options(selectinload(CartItemModel.product))
        .where(CartItemModel.user_id == user_id)
        .order_by(CartItemModel.id)
    )
    items = result.all()

    total_quantity = sum(item.quantity for item in items)
    total_price = sum(
        (Decimal(item.quantity) * (item.product.price or Decimal("0")))
        for item in items if item.product
    ) or Decimal("0.00")

    return CartSchema(
        user_id=user_id,
        items=items,
        total_quantity=total_quantity,
        total_price=total_price,
    )


# ============================================
# GET /cart — ПОЛУЧИТЬ КОРЗИНУ
# ============================================

@router.get("/", response_model=CartSchema)
async def get_cart(
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    return await _build_cart(db, current_user.id)


# ============================================
# POST /cart/items — ДОБАВИТЬ ТОВАР
# ============================================

@router.post("/items", response_model=CartSchema, status_code=status.HTTP_201_CREATED)
async def add_item_to_cart(
    payload: CartItemCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    product = await _ensure_product_available(db, payload.product_id)

    if product.stock <= 0:
        raise HTTPException(status_code=400, detail="Товар отсутствует на складе")

    cart_item = await _get_cart_item(db, current_user.id, payload.product_id)

    if cart_item:
        new_qty = cart_item.quantity + payload.quantity
        if new_qty > product.stock:
            raise HTTPException(
                status_code=400,
                detail=f"На складе только {product.stock} шт.",
            )
        cart_item.quantity = new_qty
    else:
        if payload.quantity > product.stock:
            raise HTTPException(
                status_code=400,
                detail=f"На складе только {product.stock} шт.",
            )
        db.add(CartItemModel(
            user_id=current_user.id,
            product_id=payload.product_id,
            quantity=payload.quantity,
        ))

    await db.commit()
    return await _build_cart(db, current_user.id)


# ============================================
# PUT /cart/items/{item_id} — ИЗМЕНИТЬ КОЛИЧЕСТВО
# ============================================

@router.put("/items/{item_id}", response_model=CartSchema)
async def update_cart_item(
    item_id: int,
    payload: CartItemUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    # Ищем по ID ПОЗИЦИИ КОРЗИНЫ (item.id), а не product_id
    cart_item = await db.scalar(
        select(CartItemModel)
        .options(selectinload(CartItemModel.product))
        .where(
            CartItemModel.id == item_id,
            CartItemModel.user_id == current_user.id,
        )
    )
    if not cart_item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if cart_item.product and payload.quantity > cart_item.product.stock:
        raise HTTPException(
            status_code=400,
            detail=f"На складе только {cart_item.product.stock} шт.",
        )

    cart_item.quantity = payload.quantity
    await db.commit()
    return await _build_cart(db, current_user.id)


# ============================================
# DELETE /cart/items/{item_id} — УДАЛИТЬ ПОЗИЦИЮ
# ============================================

@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_item_from_cart(
    item_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    item = await db.scalar(
        select(CartItemModel).where(
            CartItemModel.id == item_id,
            CartItemModel.user_id == current_user.id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    await db.delete(item)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ============================================
# DELETE /cart — ОЧИСТИТЬ КОРЗИНУ
# ============================================

@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
async def clear_cart(
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    await db.execute(
        delete(CartItemModel).where(CartItemModel.user_id == current_user.id)
    )
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ============================================
# POST /cart/checkout — ОФОРМИТЬ ЗАКАЗ
# ============================================

@router.post("/checkout", response_model=OrderSchema, status_code=status.HTTP_201_CREATED)
async def checkout(
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    # Загружаем корзину
    result = await db.scalars(
        select(CartItemModel)
        .options(selectinload(CartItemModel.product))
        .where(CartItemModel.user_id == current_user.id)
    )
    items = result.all()

    if not items:
        raise HTTPException(status_code=400, detail="Корзина пуста")

    # Проверяем наличие каждого товара
    for item in items:
        if not item.product or not item.product.is_active:
            raise HTTPException(
                status_code=400,
                detail=f"Товар ID {item.product_id} больше не доступен",
            )
        if item.quantity > item.product.stock:
            raise HTTPException(
                status_code=400,
                detail=f"«{item.product.name}»: на складе только {item.product.stock} шт.",
            )

    # Считаем итог
    total = sum(
        (item.product.price * item.quantity) for item in items if item.product
    ) or Decimal("0.00")

    # Создаём заказ
    order = OrderModel(
        user_id=current_user.id,
        status="pending",
        total_amount=total,
    )
    db.add(order)
    await db.flush()  # получаем order.id

    # Создаём позиции + уменьшаем stock
    for item in items:
        db.add(OrderItemModel(
            order_id=order.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=item.product.price,
            total_price=item.product.price * item.quantity,
        ))
        item.product.stock -= item.quantity

    # Очищаем корзину
    await db.execute(
        delete(CartItemModel).where(CartItemModel.user_id == current_user.id)
    )
    await db.commit()

    # Возвращаем заказ с позициями
    order_result = await db.scalar(
        select(OrderModel)
        .where(OrderModel.id == order.id)
        .options(selectinload(OrderModel.items).selectinload(OrderItemModel.product))
    )
    return order_result