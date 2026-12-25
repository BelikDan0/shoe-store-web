from datetime import date, timedelta

import pymssql
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from db import getConnection
from src.controllers.auth import get_current_user

router = APIRouter(prefix="/orders", tags=["orders"])


class QuickBuyRequest(BaseModel):
    article: str = Field(min_length=1, max_length=50)
    amount: int = Field(default=1, ge=1, le=50)
    dp_id: int = Field(default=1, ge=1)


@router.post("/quick-buy", status_code=status.HTTP_201_CREATED)
def quick_buy(body: QuickBuyRequest, user: dict = Depends(get_current_user)):
    conn = getConnection()
    try:
        with conn.cursor(as_dict=True) as cursor:
            cursor.execute(
                "SELECT article, name, price, discount, amount FROM products WHERE article = %s",
                (body.article,),
            )
            product = cursor.fetchone()
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Товар не найден.",
                )
            if int(product["amount"]) < body.amount:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Недостаточно товара на складе (доступно: {product['amount']}).",
                )

            cursor.execute(
                "SELECT ISNULL(MAX(order_number), 100) + 1 AS next_num, ISNULL(MAX(code), 800) + 1 AS next_code FROM orders"
            )
            ord_meta = cursor.fetchone()
            order_number = int(ord_meta["next_num"])
            code = int(ord_meta["next_code"])

            cursor.execute("SELECT ISNULL(MAX(id), 0) + 1 AS next_id FROM order_items")
            item_id = int(cursor.fetchone()["next_id"])

            order_date = date.today()
            delivery_date = order_date + timedelta(days=3)

            # status_id = 2 ("Новый")
            cursor.execute(
                """
                INSERT INTO orders (order_number, order_date, delivery_date, dp_id, client_id, code, status_id)
                VALUES (%s, %s, %s, %s, %s, %s, 2)
                """,
                (order_number, order_date, delivery_date, body.dp_id, user["id"], code),
            )
            cursor.execute(
                """
                INSERT INTO order_items (id, order_number, article, amount)
                VALUES (%s, %s, %s, %s)
                """,
                (item_id, order_number, body.article, body.amount),
            )
            cursor.execute(
                "UPDATE products SET amount = amount - %s WHERE article = %s",
                (body.amount, body.article),
            )

        conn.commit()
        unit_price = float(product["price"]) * (1 - float(product["discount"]) / 100)
        total_price = round(unit_price * body.amount, 2)
        return {
            "message": f"Заказ №{order_number} оформлен!",
            "order_number": order_number,
            "code": code,
            "delivery_date": delivery_date.isoformat(),
            "article": body.article,
            "amount": body.amount,
            "total_price": total_price,
        }
    except pymssql.IntegrityError:
        conn.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Указан неверный пункт выдачи.",
        )
    finally:
        conn.close()


@router.get("/my")
def get_my_orders(user: dict = Depends(get_current_user)):
    conn = getConnection()
    try:
        with conn.cursor(as_dict=True) as cursor:
            cursor.execute(
                """
                SELECT o.order_number, o.order_date, o.delivery_date, o.code,
                       s.name AS status, dp.address AS delivery_point,
                       oi.article, p.name AS product_name, oi.amount
                FROM orders o
                JOIN status s ON s.id = o.status_id
                LEFT JOIN delivery_points dp ON dp.id = o.dp_id
                JOIN order_items oi ON oi.order_number = o.order_number
                JOIN products p ON p.article = oi.article
                WHERE o.client_id = %s
                ORDER BY o.order_number DESC
                """,
                (user["id"],),
            )
            return cursor.fetchall()
    finally:
        conn.close()
