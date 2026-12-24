# Обувной магазин (ShoeStore)

Учебный веб-проект по профессиональному модулю **ПМ.04 «Разработка веб-приложения»** (специальность 09.02.07 «Информационные системы и программирование»).

## Стек технологий
- **База данных:** Microsoft SQL Server 2025 (`shoeStore2`, 3НФ, 11 таблиц, 10 внешних ключей)
- **Бэкенд:** Python 3.13, FastAPI, Uvicorn, `pymssql`, `bcrypt`, `python-jose` (JWT)
- **Фронтенд:** React, Vite, `axios`, `react-router-dom`

## Структура проекта
- `main.py` — точка входа FastAPI, CORS, раздача статики `/images`
- `db.py` — подключение к MS SQL Server
- `hash.py` — утилита хеширования паролей (`bcrypt`)
- `src/controllers/auth.py` — авторизация (`POST /auth/`) и проверка токена (`POST /auth/checkToken`)
- `src/controllers/products.py` — каталог товаров с сортировкой (`GET /products/`)
- `src/static/images/` — изображения товаров
- `frontend/` — клиентская часть на React (страница входа, гостевой режим, каталог с ролевым доступом и подсветкой скидок)
- `sql/create_tables.sql` — SQL-скрипт создания таблиц БД `shoeStore2`

## Запуск

### 1. Бэкенд
```bash
uv run python main.py
```
Документация Swagger UI: `http://127.0.0.1:8002/docs`

### 2. Фронтенд
```bash
cd frontend
npm install
npm run dev
```
Приложение откроется на `http://localhost:5173`.
