

from app.models.product import Product
from app.models.category import Category
from app.models.review import Reviews
from app.models.user import User



if __name__ == "__main__":
    # Output CREATE TABLE statements
    from sqlalchemy.schema import CreateTable

    print(CreateTable(Category.__table__))
    print(CreateTable(Product.__table__))
    print(CreateTable(Reviews.__table__))
    print(CreateTable(User.__table__))