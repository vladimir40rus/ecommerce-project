from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth import get_current_user
from app.db_depends import get_async_db
from app.models.cart_items import CartItem as CartItemModel
from app.models.order import Order as OrderModel, OrderItem as OrderItemModel
from app.models.user import User as UserModel
from app.schemas import Order as OrderSchema, OrderList
from pydantic import BaseModel, Field
router = APIRouter(
    prefix="/orders",
    tags=["orders"],
)

"""
в вспомогательной функции _load_order_with_items, которая будет заниматься загрузкой заказа с товарами,
вместо того чтобы сначала получить заказ, а затем по отдельному запросу для каждой позиции заказа
подгружать товары, мы сразу указываем: «загрузи заказ --> его позиции --> и для каждой позиции - сам продукт».
В результате выполняется один эффективный запрос с подзапросами, и в памяти сразу доступна полная структура: 
Order --> OrderItem --> Product. 
"""

async def _load_order_with_items(db: AsyncSession, order_id: int) -> OrderModel | None:
    result = await db.scalars(
        select(OrderModel)
        .options(
            selectinload(OrderModel.items).selectinload(OrderItemModel.product),
        )
        .where(OrderModel.id == order_id)
    )
    return result.first()

@router.post("/checkout", response_model=OrderSchema, status_code=status.HTTP_201_CREATED)
async def checkout_order(
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    """
    Создаёт заказ на основе текущей корзины пользователя.
    Сохраняет позиции заказа, вычитает остатки и очищает корзину.
    """
    cart_result = await db.scalars(
        select(CartItemModel)
        .options(selectinload(CartItemModel.product))
        .where(CartItemModel.user_id == current_user.id)
        .order_by(CartItemModel.id)
    )
    cart_items = cart_result.all()
    if not cart_items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")

    order = OrderModel(user_id=current_user.id)
    total_amount = Decimal("0")

    for cart_item in cart_items:
        product = cart_item.product
        if not product.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product {cart_item.product_id} is unavailable",
            )
        if product.stock < cart_item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Not enough stock for product {product.name}",
            )

        unit_price = product.price
        total_price = unit_price * cart_item.quantity
        total_amount += total_price

        order_item = OrderItemModel(
            product_id=cart_item.product_id,
            quantity=cart_item.quantity,
            unit_price=unit_price,
            total_price=total_price,
        )
        order.items.append(order_item)

        product.stock -= cart_item.quantity

    order.total_amount = total_amount
    db.add(order)

    await db.execute(delete(CartItemModel).where(CartItemModel.user_id == current_user.id))
    await db.commit()

    created_order = await _load_order_with_items(db, order.id)
    if not created_order:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load created order",
        )
    return created_order

"""
Он берёт все товары из корзины, проверяет, что она не пуста.
Затем для каждого товара смотрит: активен ли продукт, хватает ли на складе, есть ли цена.
Считает стоимость позиции и общую сумму.
Добавляет позиции в заказ, уменьшает остатки на складе.
Сохраняет заказ, очищает корзину и возвращает готовый заказ с кодом 201.
"""
@router.get("/", response_model=OrderList)
async def list_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    """
    Возвращает заказы текущего пользователя с простой пагинацией.
    """
    total = await db.scalar(
        select(func.count(OrderModel.id)).where(OrderModel.user_id == current_user.id)
    )
    result = await db.scalars(
        select(OrderModel)
        .options(selectinload(OrderModel.items).selectinload(OrderItemModel.product))
        .where(OrderModel.user_id == current_user.id)
        .order_by(OrderModel.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    orders = result.all()

    return OrderList(items=orders, total=total or 0, page=page, page_size=page_size)


"""
Этот эндпоинт возвращает полную информацию об одном заказе, включая все позиции и товары. Доступен только владельцу заказа.
"""
@router.get("/{order_id}", response_model=OrderSchema)
async def get_order(
    order_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    """
    Возвращает детальную информацию по заказу, если он принадлежит пользователю.
    Мы используем уже реализованную функцию _load_order_with_items, которая загружает заказ с позициями и товарами
    в одном эффективном запросе.
    А затем проверяем права доступа, и если заказ не найден или принадлежит другому пользователю возвращаем именно
    404 код ошибки, а не 403. Это важно с точки зрения безопасности, так как мы не раскрываем, существует ли заказ
    с таким ID у другого пользователя. И если проверка пройдена, то возвращаем заказ.
    """
    order = await _load_order_with_items(db, order_id)
    if not order or order.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order

"""
Эндпоинт отмены заказа
"""
@router.post("/{order_id}/cancel", response_model=OrderSchema)
async def cancel_order(
    order_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    """Отменяет заказ, если он в статусе 'pending'."""
    order = await _load_order_with_items(db, order_id)
    if not order or order.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.status != "pending":
        raise HTTPException(
            status_code=400,
            detail=f"Нельзя отменить заказ в статусе '{order.status}'"
        )

    # Возвращаем stock
    for item in order.items:
        if item.product:
            item.product.stock += item.quantity

    order.status = "cancelled"
    await db.commit()

    #  ПЕРЕЗАГРУЖАЕМ заказ с items + product, а не db.refresh()
    updated_order = await _load_order_with_items(db, order_id)
    if not updated_order:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load updated order",
        )
    return updated_order

# ============================================
# СМЕНА СТАТУСА (админ / покупатель)
# ============================================

class OrderStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(ready|delivered|cancelled)$")


# Допустимые переходы
STATUS_TRANSITIONS = {
    "pending": {
        "ready":     {"admin"},
        "cancelled": {"admin", "buyer"},
    },
    "ready": {
        "delivered": {"admin"},
        "cancelled": {"admin"},
    },
    "delivered": {},
    "cancelled": {},
}


@router.patch("/{order_id}/status", response_model=OrderSchema)
async def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_user),
):
    """
    Меняет статус заказа.

    - `pending → ready` — админ (заказ собран и готов к выдаче)
    - `ready → delivered` — админ (заказ выдан клиенту)
    - `pending → cancelled` — админ или покупатель
    - `ready → cancelled` — админ
    """
    order = await _load_order_with_items(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    new_status = payload.status
    role = current_user.role

    # Проверка прав владельца для покупателя
    if role == "buyer" and order.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Order not found")

    # Проверка допустимости перехода
    allowed_roles = STATUS_TRANSITIONS.get(order.status, {}).get(new_status)
    if not allowed_roles:
        raise HTTPException(
            status_code=400,
            detail=f"Нельзя перевести заказ из '{order.status}' в '{new_status}'",
        )

    if role not in allowed_roles:
        raise HTTPException(
            status_code=403,
            detail=f"Роль '{role}' не может сделать этот переход",
        )

    # При отмене — вернуть stock
    if new_status == "cancelled":
        for item in order.items:
            if item.product:
                item.product.stock += item.quantity

    order.status = new_status
    await db.commit()

    # Перезагружаем, чтобы не было MissingGreenlet
    updated = await _load_order_with_items(db, order_id)
    if not updated:
        raise HTTPException(
            status_code=500,
            detail="Failed to load updated order",
        )
    return updated