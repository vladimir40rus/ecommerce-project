from decimal import Decimal
from sqlalchemy import Column, Integer, String, DateTime, Numeric, ForeignKey, Text, Table, Date
from sqlalchemy.orm import DeclarativeBase, relationship, Mapped, mapped_column
from datetime import datetime, date


# Базовый класс для всех моделей
class Base(DeclarativeBase):
    pass
class Author(Base):
    __tablename__ = 'authors'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = Column(String(100), nullable=False)
    books: Mapped[list["Book"]] = relationship("Book", back_populates="author", cascade="all, delete-orphan")

class Book(Base):
    __tablename__ = 'books'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = Column(String(200), nullable=False)
    author_id: Mapped[int] = mapped_column(Integer, ForeignKey('authors.id'))
    author: Mapped[Author] = relationship("Author", back_populates="books")

class User(Base):
    __tablename__ = 'users'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = Column(String(50), nullable=False)
    profile: Mapped["Profile"] = relationship("Profile", back_populates="user", uselist=False,cascade="all, delete-orphan")
class Profile(Base):
    __tablename__ = 'profiles'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey('users.id'))
    bio: Mapped[str] = mapped_column(Text, nullable=False)
    user: Mapped["User"] = relationship("User", back_populates="profile")


class Category(Base):
    __tablename__ = 'categories'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = Column(String(50), nullable=False)
    products: Mapped["Product"] = relationship("Product", back_populates="category",cascade="all, delete-orphan")

class Product(Base):
    __tablename__ = 'products'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(10,2), nullable=False)
    category_id: Mapped[int] = mapped_column(Integer, ForeignKey('categories.id'), nullable=False)
    category: Mapped["Category"] = relationship("Category", back_populates="products")

class Customer(Base):
    __tablename__ = 'customers'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = Column(String(100), nullable=False)
    email: Mapped[str] = Column(String(120), nullable=False, unique=True)
    orders: Mapped[list["Order"]] = relationship("Order", back_populates="customer", cascade="all, delete-orphan")
class Order(Base):
    __tablename__ = 'orders'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_number: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(10,2), nullable=False)
    customer_id: Mapped[int] = mapped_column(Integer, ForeignKey('customers.id'))
    customers: Mapped["Customer"] = relationship("Customer", back_populates="orders")

class Student(Base):
    __tablename__ = 'students'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    student_number: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    grades: Mapped[list["Grade"]] = relationship("Grade", back_populates="student")
class Grade(Base):
    __tablename__ = 'grades'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    value: Mapped[int] = mapped_column(Integer, nullable=False)
    subject: Mapped[str] = mapped_column(String(50), nullable=False)
    student_id: Mapped[int] = mapped_column(ForeignKey('students.id'), nullable=False)
    student:Mapped["Student"] = relationship("Student", back_populates="grades")

class Post(Base):
    __tablename__ = 'posts'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    comments: Mapped[list["Comment"]] = relationship("Comment", back_populates="post")
class Comment(Base):
    __tablename__ = 'comments'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=date.today())
    post_id: Mapped[int] = mapped_column(ForeignKey('posts.id'), nullable=False)
    post: Mapped["Post"] = relationship("Post", back_populates="comments")

#++++++++++++++++++++++++Многие ко многим+++++++++++++++++++++++++++++++++=

article_tags = Table('article_tags', Base.metadata,
                     Column('article_id',Integer, ForeignKey('articles.id'), nullable=False),
                     Column( "tag_id",Integer, ForeignKey('tags.id'), nullable=False),
                    )

class Article(Base):
    __tablename__ = 'articles'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    tags: Mapped[list["Tag"]] = relationship("Tag", secondary=article_tags, back_populates="articles")

class Tag(Base):
    __tablename__ = 'tags'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    articles: Mapped[list["Article"]] = relationship("Article", secondary=article_tags, back_populates="tags")


class Project(Base):
    __tablename__ = 'projects'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    employees: Mapped[list["Employee"]] = relationship("Employee", back_populates="projects", secondary="participations")
    participations: Mapped[list["Participation"]] = relationship("Participation", back_populates="project", cascade="all, delete-orphan")

class Employee(Base):
    __tablename__ = 'employees'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(120), nullable=False, unique=True)
    projects: Mapped[list["Project"]] = relationship("Project", back_populates="employees", secondary="participations")
    participations: Mapped[list["Participation"]] = relationship("Participation", back_populates="employee", cascade="all, delete-orphan")
class Participation(Base):
    __tablename__ = 'participations'
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey('projects.id'),primary_key=True)
    employee_id: Mapped[int] = mapped_column(Integer, ForeignKey('employees.id'),primary_key=True)
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    project: Mapped[Project] = relationship("Project", back_populates="participations")
    employee: Mapped[Employee] = relationship("Employee", back_populates="participations")

