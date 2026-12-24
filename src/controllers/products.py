from fastapi import APIRouter, Query
from db import getConnection
from typing import Literal

router = APIRouter(prefix="/products", tags=["products"])

# Получить список всех продуктов
@router.get("/")
async def get_products(field: Literal["name", "price"]=Query("name"), 
                       order: Literal["asc", "desc"]=Query("asc")):
    return getData(field, order)


ORDER_FIELDS = {
    "name": "p.name",
    "price": "p.price",
}


def getData(field: str, order: str):
    order_col = ORDER_FIELDS.get(field, "p.name")
    order_dir = "DESC" if order.lower() == "desc" else "ASC"
    conn = getConnection()
    try:
        with conn.cursor(as_dict=True) as cursor:
            cursor.execute(f"""
                select p.article, p.image, p.name, category.name as 'category', p.price,
                p.description, producer.name as 'producer', supplier.name as 'supplier',
                units.value, p.amount, p.discount
                from products p
                join units on units.id = p.unit_id
                join supplier on supplier.id = p.supplier_id
                join producer on producer.id = p.producer_id
                join category on category.id = p.category_id
                order by {order_col} {order_dir}""")
            return cursor.fetchall()
    finally:
        conn.close()