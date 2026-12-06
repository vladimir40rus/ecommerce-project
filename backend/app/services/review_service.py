from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.product import Product as ProductModel
from app.models.review import Reviews as ReviewModel


async def update_product_rating(db: AsyncSession, product_id: int) -> None:
    """
    Пересчитывает средний рейтинг товара и сохраняет в БД.
    Если товара нет — тихо выходит.
    """
    result = await db.execute(
        select(func.avg(ReviewModel.grade)).where(
            ReviewModel.product_id == product_id,
            ReviewModel.is_active == True,
        )
    )
    avg_rating = result.scalar() or 0.0

    product = await db.get(ProductModel, product_id)
    if product:
        product.rating = round(float(avg_rating), 2)
        await db.commit()