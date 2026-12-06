from datetime import datetime
from sqlalchemy import func
from sqlalchemy import Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base

class Reviews(Base):
    """
    Reviews table модель для управления отзывами о товарах
    """
    __tablename__ = 'reviews'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey('users.id'))
    product_id: Mapped[int] = mapped_column(Integer, ForeignKey('products.id'))
    comment: Mapped[str | None] = mapped_column(String(100))
    comment_date: Mapped[datetime] = mapped_column(DateTime,nullable=False, server_default=func.now())
    grade: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)