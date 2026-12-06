from datetime import datetime


from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from sqlalchemy import select, update, func, and_, desc
from app.models import Category as CategoryModel
from app.schemas import Product as ProductShema, ProductCreate, ProductList
from app.models import Product as ProductModel
from sqlalchemy.ext.asyncio import AsyncSession
from app.db_depends import get_async_db
from app.auth import get_current_seller
from app.models.user import User as UserModel
from app.models.review import Reviews as ReviewModel
from app.schemas import Review as ReviewSchema
from pathlib import Path
import uuid

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MEDIA_ROOT = BASE_DIR / "media" / "products"
MEDIA_ROOT.mkdir(parents=True, exist_ok=True)
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_SIZE = 2 * 1024 * 1024  # 2 097 152 байт
router = APIRouter(
    prefix="/products",
    tags=["products"],
)
# --------------- Асинхронный эндпоинт -------------------------
# @router.get("/", response_model=list[ProductShema], status_code=status.HTTP_200_OK)
# async def get_all_products(db: AsyncSession = Depends(get_async_db)):
#     """
#     Возвращает список всех товаров.
#     """
#     stmt = await db.scalars(select(ProductModel).where(ProductModel.is_active == True))
#     products = stmt.all()
#     return products


# --------------- эндпоинт с пагинацией и поиском PostgreSQL FTS-------------------------
@router.get("/", response_model=ProductList)
async def get_all_products(
        page: int = Query(1, ge=1),
        page_size: int = Query(20, ge=1, le=100),
        category_id: int | None = Query(
            None, description="ID категории для фильтрации"),
        search: str | None = Query(
            None, min_length=1, description="Поиск по названию товара"),
        min_price: float | None = Query(
            None, ge=0, description="Минимальная цена товара"),
        max_price: float | None = Query(
            None, ge=0, description="Максимальная цена товара"),
        in_stock: bool | None = Query(
            None, description="true — только товары в наличии, false — только без остатка"),
        seller_id: int | None = Query(
            None, description="ID продавца для фильтрации"),

        created_after: datetime | None = Query(
            None, description="Созданы после (включительно"),
        created_before: datetime | None = Query(
        None, description="Созданы до (включительно)"),
        updated_after: datetime | None = Query(
            None, description="Обновлены после (включительно)"
        ),
        updated_before: datetime | None = Query(
            None, description="Обновлены до (включительно)"
        ),
        db: AsyncSession = Depends(get_async_db),
):
    """
    Возвращает список всех активных товаров.
    """
    # Проверка логики min_price <= max_price
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_price не может быть больше max_price",
        )

    # Формируем список фильтров
    filters = [ProductModel.is_active == True]

    if category_id is not None:
        filters.append(ProductModel.category_id == category_id)
    if search is not None:
        search_value = search.strip()
        if search_value:
            # Убираем все пробелы из названия в БД и из запроса для сравнения
            name_no_spaces = func.replace(func.lower(ProductModel.name), ' ', '')
            search_no_spaces = search_value.lower().replace(' ', '')
            filters.append(name_no_spaces.like(f"%{search_no_spaces}%"))
    if min_price is not None:
        filters.append(ProductModel.price >= min_price)
    if max_price is not None:
        filters.append(ProductModel.price <= max_price)
    if in_stock is not None:
        filters.append(ProductModel.stock > 0 if in_stock else ProductModel.stock == 0)
    if seller_id is not None:
        filters.append(ProductModel.seller_id == seller_id)

    # Фильтрация по created_at
    if created_after is not None:
        filters.append(ProductModel.created_at >= created_after)  # Созданы ПОСЛЕ даты
    if created_before is not None:
        filters.append(ProductModel.created_at <= created_before)  # Созданы ДО даты

    # Фильтрация по updated_at
    if updated_after is not None:
        filters.append(ProductModel.updated_at >= updated_after)  # Обновлены ПОСЛЕ даты
    if updated_before is not None:
        filters.append(ProductModel.updated_at <= updated_before)  # Обновлены ДО даты

    # Подсчёт общего количества с учётом фильтров
    total_stmt = select(func.count()).select_from(ProductModel).where(*filters)

    rank_col = None
    # if search:
    #     search_value = search.strip()
    #     if search_value:
    #         ts_query = func.websearch_to_tsquery('english', search_value)
    #         filters.append(ProductModel.tsv.op('@@')(ts_query))
    #         rank_col = func.ts_rank_cd(ProductModel.tsv, ts_query).label("rank")
    #         # total с учётом полнотекстового фильтра
    #         total_stmt = select(func.count()).select_from(ProductModel).where(*filters)

    total = await db.scalar(total_stmt) or 0

    # Основной запрос (если есть поиск — добавим ранг в выборку и сортировку)
    if rank_col is not None:
        products_stmt = (
            select(ProductModel, rank_col)
            .where(*filters)
            .order_by(desc(rank_col), ProductModel.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await db.execute(products_stmt)
        rows = result.all()
        items = [row[0] for row in rows]  # сами объекты
        # при желании можно вернуть ранг в ответе
        # ranks = [row.rank for row in rows]
    else:
    # Выборка товаров с фильтрами и пагинацией
        products_stmt = (
            select(ProductModel)
            .where(*filters)
            .order_by(ProductModel.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
    )
    items = (await db.scalars(products_stmt)).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }
@router.post("/", response_model=ProductShema, status_code=status.HTTP_201_CREATED)
async def create_product(
    # product: ProductCreate,

    product: ProductCreate = Depends(ProductCreate.as_form),
    image: UploadFile | None = File(None),

    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_seller)
):
    """
    Создаёт новый товар, привязанный к текущему продавцу (только для 'seller').
    """
    category_result = await db.scalars(
        select(CategoryModel).where(CategoryModel.id == product.category_id, CategoryModel.is_active == True)
    )
    if not category_result.first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category not found or inactive")

    # Сохранение изображения (если есть)
    image_url = await save_product_image(image) if image else None

    # Создание товара
    db_product = ProductModel(
            **product.model_dump(),
            seller_id=current_user.id,
            image_url=image_url,
        )


    db.add(db_product)
    await db.commit()
    await db.refresh(db_product)  # Для получения id и is_active из базы
    return db_product

@router.get("/category/{category_id}", response_model=list[ProductShema], status_code=status.HTTP_200_OK)
async def get_products_by_category(category_id: int, db: AsyncSession = Depends(get_async_db)):
    """
    Возвращает список товаров в указанной категории по её ID.
    """
    stmt_category = await db.scalars(select(CategoryModel).where(CategoryModel.id == category_id).where(
        CategoryModel.is_active == True
    ))
    result = stmt_category.first()
    if not result:
        raise HTTPException(status_code=404, detail='Category not found or not active')
    stmt_product = await db.scalars(select(ProductModel).where(ProductModel.category_id == category_id).where(
        ProductModel.is_active == True
    ))
    result= stmt_product.all()
    return result

@router.get("/{product_id}/reviews/", response_model=list[ReviewSchema], status_code=status.HTTP_200_OK)
async def get_review(product_id: int, db: AsyncSession = Depends(get_async_db)):
    """
    Получение отзывов о конкретном товаре
    """
    #Проверяем, существует ли товар
    product = await (db.scalars(
            select(ProductModel).where(ProductModel.id == product_id,
            ProductModel.is_active == True
        )
    ))
    result1 = product.first()
    if not result1:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Товар не найден или неактивен")
    review = await db.scalars(
        select(ReviewModel).where(ReviewModel.product_id == product_id, ReviewModel.is_active == True))
    result2 = review.all()
    return result2

@router.get("/{product_id}", response_model=ProductShema, status_code=status.HTTP_200_OK)
async def get_product(product_id: int, db: AsyncSession = Depends(get_async_db)):
    """
    Возвращает детальную информацию о товаре по его ID.
    """
    # Проверяем, существует ли активный товар
    product = await db.scalars(
        select(ProductModel).where(ProductModel.id == product_id, ProductModel.is_active == True)
    )
    result = product.first()
    if not result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")

    # Проверяем, существует ли активная категория
    category = await db.scalars(
        select(CategoryModel).where(CategoryModel.id == result.category_id,
                                    CategoryModel.is_active == True)
    )
    result2 = category.first()
    if not result2:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="Category not found or inactive")

    return result

@router.put("/{product_id}", response_model=ProductShema)
async def update_product(
    product_id: int,
    # product: ProductCreate,
    product: ProductCreate = Depends(ProductCreate.as_form),
    image: UploadFile | None = File(None),

    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_seller)
):
    """
    Обновляет товар, если он принадлежит текущему продавцу (только для 'seller').
    """
    result = await db.scalars(select(ProductModel).where(ProductModel.id == product_id, ProductModel.is_active == True))
    db_product = result.first()
    if not db_product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    if db_product.seller_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own products")
    category_result = await db.scalars(
        select(CategoryModel).where(CategoryModel.id == product.category_id, CategoryModel.is_active == True)
    )
    if not category_result.first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category not found or inactive")
    await db.execute(
        update(ProductModel).where(ProductModel.id == product_id).values(**product.model_dump())
    )
    if image:
        remove_product_image(db_product.image_url)
        db_product.image_url = await save_product_image(image)

    await db.commit()
    await db.refresh(db_product)  # Для консистентности данных
    return db_product

@router.delete("/{product_id}", response_model=ProductShema)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: UserModel = Depends(get_current_seller)
):
    """
    Выполняет мягкое удаление товара, если он принадлежит текущему продавцу (только для 'seller').
    """
    result = await db.scalars(
        select(ProductModel).where(ProductModel.id == product_id, ProductModel.is_active == True)
    )
    product = result.first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")
    if product.seller_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only delete your own products")

    remove_product_image(product.image_url)

    await db.execute(
        update(ProductModel).where(ProductModel.id == product_id).values(is_active=False)
    )
    await db.commit()
    await db.refresh(product)  # Для возврата is_active = False
    return product



"""
функция, которая сохраняет изображение товара и возвращает относительный URL
"""
async def save_product_image(file: UploadFile) -> str:
    """
    Сохраняет изображение товара и возвращает относительный URL.
    """
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only JPG, PNG or WebP images are allowed")

    content = await file.read()
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Image is too large")

    extension = Path(file.filename or "").suffix.lower() or ".jpg"
    file_name = f"{uuid.uuid4()}{extension}"
    file_path = MEDIA_ROOT / file_name
    file_path.write_bytes(content)

    return f"/media/products/{file_name}"

"""
функцию remove_product_image, которая будет заниматься удалением изображения
"""
def remove_product_image(url: str | None) -> None:
    """
    Удаляет файл изображения, если он существует.
    """
    if not url:
        return
    relative_path = url.lstrip("/")
    file_path = BASE_DIR / relative_path
    if file_path.exists():
        file_path.unlink()
# --------------- Синхронный эндпоинт для себя -------------------------
# @router.get("/", response_model=list[ProductShema], status_code=status.HTTP_200_OK)
# async def get_all_products(db: Session = Depends(get_db)):
#     """
#     Возвращает список всех товаров.
#     """
#     stmt = select(ProductModel).where(ProductModel.is_active == True)
#     products = db.scalars(stmt).all()
#     return products

# @router.post("/", response_model=ProductShema, status_code=status.HTTP_201_CREATED)
# async def create_product(product: ProductCreate, db: Session = Depends(get_db)):
#     """
#     Создаёт новый товар.
#     """
#     # Проверяем, существует ли активная категория
#     stmt = select(CategoryModel).where(
#         CategoryModel.id == product.category_id).where(
#         CategoryModel.is_active == True)
#     result = db.scalars(stmt).first()
#     if not result:
#         raise HTTPException(
#             status_code=400, detail='Category not found or not active'
#         )
#     # Создаём товар
#     db_product = ProductModel(**product.model_dump())
#     db.add(db_product)
#     db.commit()
#     db.refresh(db_product)
#     return db_product


# @router.get("/category/{category_id}", response_model=list[ProductShema], status_code=status.HTTP_200_OK)
# async def get_products_by_category(category_id: int, db: Session = Depends(get_db)):
#     """
#     Возвращает список товаров в указанной категории по её ID.
#     """
#     stmt_category = select(CategoryModel).where(CategoryModel.id == category_id).where(
#         CategoryModel.is_active == True
#     )
#     result= db.scalars(stmt_category).first()
#     if not result:
#         raise HTTPException(status_code=404, detail='Category not found or not active')
#     stmt_product = select(ProductModel).where(ProductModel.category_id == category_id).where(
#         ProductModel.is_active == True
#     )
#     result= db.scalars(stmt_product).all()
#     return result



# @router.get("/{product_id}", response_model=ProductShema, status_code=status.HTTP_200_OK)
# async def get_product(product_id: int, db: Session = Depends(get_db)):
#     """
#     Возвращает детальную информацию о товаре по его ID.
#     """
#     # Проверяем, существует ли активный товар
#     product = db.scalars(
#         select(ProductModel).where(ProductModel.id == product_id, ProductModel.is_active == True)
#     ).first()
#     if not product:
#         raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")
#
#     # Проверяем, существует ли активная категория
#     category = db.scalars(
#         select(CategoryModel).where(CategoryModel.id == product.category_id,
#                                     CategoryModel.is_active == True)
#     ).first()
#     if not category:
#         raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
#                             detail="Category not found or inactive")
#
#     return product


# @router.put("/{product_id}", response_model=ProductShema, status_code=status.HTTP_200_OK)
# async def update_product(product_id: int, product: ProductCreate, db: Session = Depends(get_db)):
#     """
#     Обновляет товар по его ID.
#     """
#     # Проверяем, существует ли товар
#     stmt_active = select(ProductModel).where(ProductModel.id == product_id).where(
#         ProductModel.is_active == True)
#     result_product = db.scalars(stmt_active).first()
#     if not result_product:
#         raise HTTPException(status_code=404, detail='Product not found or not active')
#     # Проверяем, существует ли товар
#     stmt_category_active = select(CategoryModel).where(
#         CategoryModel.id == product.category_id).where(
#         CategoryModel.is_active == True)
#     result_category = db.scalars(stmt_category_active).first()
#     if not result_category:
#         raise HTTPException(status_code=400, detail='Category not found or not active')
#
#  #    # 3. Подготавливаем данные для обновления
#  #    update_data = product.model_dump()
#  #
#  #    # Сохраняем is_active без изменений
#  #    # Если хотите разрешить обновление is_active, удалите эту строку
#  #    update_data.pop('is_active', None)
#  #
#  # # 4. Обновляем товар
#
#     db.execute(
#         update(ProductModel).where(ProductModel.id == product_id).values(
#             **product.model_dump()
#         )
#     )
#     db.commit()
#     db.refresh(result_product)
#     return result_product


# @router.delete("/{product_id}", response_model=dict, status_code=status.HTTP_200_OK)
# async def delete_product(product_id: int, db: Session = Depends(get_db)):
#     """
#     Удаляет товар по его ID.
#     """
#     # Проверяем, существует ли активный товар
#     stmt_active_product = select(ProductModel).where(ProductModel.id == product_id).where(
#         ProductModel.is_active == True
#     )
#     result_product_active = db.scalars(stmt_active_product).first()
#     if not result_product_active:
#         raise HTTPException(status_code=404, detail='Product not found or not active')
#     # # db.execute(
#     # #     update(ProductModel).where(ProductModel.category_id == product.category_id).values(
#     # #         is_active=False
#     # #     )
#     # )
#     result_product_active.is_active = False
#     db.commit()
#     db.refresh(result_product_active)
#     return {"message": f"Товар {product_id} удалён {result_product_active.name}"}
