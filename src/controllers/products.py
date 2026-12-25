from decimal import Decimal
from typing import Literal

import pymssql
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from db import getConnection
from src.controllers.auth import require_admin

router = APIRouter(prefix="/products", tags=["products"])

ORDER_FIELDS = {
    "name": "p.name",
    "price": "p.price",
    "amount": "p.amount",
}


class ProductCreate(BaseModel):
    article: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=50)
    unit_id: int = Field(ge=1)
    price: Decimal = Field(ge=0)
    supplier_id: int = Field(ge=1)
    producer_id: int = Field(ge=1)
    category_id: int = Field(ge=1)
    discount: int = Field(default=0, ge=0, le=100)
    amount: int = Field(default=0, ge=0, le=255)
    description: str = Field(min_length=1, max_length=100)
    image: str | None = Field(default=None, max_length=100)


class ProductUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    unit_id: int = Field(ge=1)
    price: Decimal = Field(ge=0)
    supplier_id: int = Field(ge=1)
    producer_id: int = Field(ge=1)
    category_id: int = Field(ge=1)
    discount: int = Field(default=0, ge=0, le=100)
    amount: int = Field(default=0, ge=0, le=255)
    description: str = Field(min_length=1, max_length=100)
    image: str | None = Field(default=None, max_length=100)


@router.get("/")
def get_products(
    field: Literal["name", "price", "amount"] = Query("name"),
    order: Literal["asc", "desc"] = Query("asc"),
):
    order_col = ORDER_FIELDS.get(field, "p.name")
    order_dir = "DESC" if order.lower() == "desc" else "ASC"
    conn = getConnection()
    try:
        with conn.cursor(as_dict=True) as cursor:
            cursor.execute(
                f"""
                SELECT p.article, p.image, p.name,
                       p.category_id, category.name AS category,
                       p.price, p.description,
                       p.producer_id, producer.name AS producer,
                       p.supplier_id, supplier.name AS supplier,
                       p.unit_id, units.value,
                       p.amount, p.discount
                FROM products p
                JOIN units ON units.id = p.unit_id
                JOIN supplier ON supplier.id = p.supplier_id
                JOIN producer ON producer.id = p.producer_id
                JOIN category ON category.id = p.category_id
                ORDER BY {order_col} {order_dir}
                """
            )
            return cursor.fetchall()
    finally:
        conn.close()


@router.get("/lookups")
def get_lookups():
    conn = getConnection()
    try:
        with conn.cursor(as_dict=True) as cursor:
            cursor.execute("SELECT id, name FROM category ORDER BY id")
            categories = cursor.fetchall()
            cursor.execute("SELECT id, name FROM producer ORDER BY id")
            producers = cursor.fetchall()
            cursor.execute("SELECT id, name FROM supplier ORDER BY id")
            suppliers = cursor.fetchall()
            cursor.execute("SELECT id, value FROM units ORDER BY id")
            units = cursor.fetchall()
            cursor.execute("SELECT id, address FROM delivery_points ORDER BY id")
            delivery_points = cursor.fetchall()
            return {
                "categories": categories,
                "producers": producers,
                "suppliers": suppliers,
                "units": units,
                "delivery_points": delivery_points,
            }
    finally:
        conn.close()


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_product(body: ProductCreate, _admin: dict = Depends(require_admin)):
    conn = getConnection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO products
                    (article, name, unit_id, price, supplier_id, producer_id,
                     category_id, discount, amount, description, image)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    body.article.strip(),
                    body.name.strip(),
                    body.unit_id,
                    body.price,
                    body.supplier_id,
                    body.producer_id,
                    body.category_id,
                    body.discount,
                    body.amount,
                    body.description.strip(),
                    body.image.strip() if body.image and body.image.strip() else None,
                ),
            )
        conn.commit()
        return {"message": "Товар добавлен.", "article": body.article.strip()}
    except pymssql.IntegrityError:
        conn.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Товар с таким артикулом уже существует или указан неверный справочник.",
        )
    finally:
        conn.close()


@router.put("/{article}")
def update_product(article: str, body: ProductUpdate, _admin: dict = Depends(require_admin)):
    conn = getConnection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                """
                UPDATE products
                SET name = %s,
                    unit_id = %s,
                    price = %s,
                    supplier_id = %s,
                    producer_id = %s,
                    category_id = %s,
                    discount = %s,
                    amount = %s,
                    description = %s,
                    image = %s
                WHERE article = %s
                """,
                (
                    body.name.strip(),
                    body.unit_id,
                    body.price,
                    body.supplier_id,
                    body.producer_id,
                    body.category_id,
                    body.discount,
                    body.amount,
                    body.description.strip(),
                    body.image.strip() if body.image and body.image.strip() else None,
                    article,
                ),
            )
            if cursor.rowcount == 0:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Товар не найден.",
                )
        conn.commit()
        return {"message": "Товар обновлён.", "article": article}
    except pymssql.IntegrityError:
        conn.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Указан неверный идентификатор справочника.",
        )
    finally:
        conn.close()


@router.delete("/{article}")
def delete_product(article: str, _admin: dict = Depends(require_admin)):
    conn = getConnection()
    try:
        with conn.cursor() as cursor:
            cursor.execute("DELETE FROM products WHERE article = %s", (article,))
            if cursor.rowcount == 0:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Товар не найден.",
                )
        conn.commit()
        return {"message": "Товар удалён.", "article": article}
    except pymssql.IntegrityError:
        conn.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Нельзя удалить товар, так как он присутствует в заказе.",
        )
    finally:
        conn.close()
