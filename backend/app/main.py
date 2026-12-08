import uvicorn
from fastapi import FastAPI
from app.routers import categories, products, users, reviews, cart, order, admin
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from fastapi.staticfiles import StaticFiles


# Поднимаемся на один уровень выше (в корень проекта)
BASE_DIR = Path(__file__).resolve().parent.parent  # app/ -> project/
media_path = BASE_DIR / "media"  # project/media
app = FastAPI(
    title="FastAPI Интернет-магазин",
    version="0.1.0",
)
# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",     # VS Code Live Server
        "http://localhost:5500",     # VS Code Live Server
        "http://ecommerce-project-production-73f65226.up.railway.app"
        "http://127.0.0.1:3000",     # Альтернативный порт
        "http://localhost:3000",     # Альтернативный порт
        "http://127.0.0.1:8000",     # Ваш бэкенд
        "http://localhost:8000",     # Ваш бэкенд
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)
# ✅ Монтируем статику ТОЛЬКО ОДИН РАЗ
media_path = BASE_DIR / "media"
print(f"📁 Media path: {media_path}")  # Для отладки
print(f"📁 Path exists: {media_path.exists()}")  # Для отладки

app.mount("/media", StaticFiles(directory=str(media_path)), name="media")

app.include_router(categories.router)
app.include_router(products.router)
app.include_router(users.router)

app.include_router(reviews.router)
app.include_router(cart.router)
app.include_router(order.router)
app.include_router(admin.router)
@app.get("/")
async def root():
    """
    Корневой маршрут, подтверждающий, что API работает.

    """
    return {"message": "Добро пожаловать в API интернет-магазина!"}



# if __name__ == "__main__":
#     uvicorn.run(app, host="127.0.0.1", port=8000)