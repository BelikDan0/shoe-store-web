import bcrypt
from db import getConnection

# Внимание: перед запуском увеличь размер колонки pass в shoeStore2 (bcrypt-хеш = 60 символов):
# ALTER TABLE [users.] ALTER COLUMN pass nvarchar(255) NOT NULL;

conn = getConnection()
try:
    with conn.cursor(as_dict=True) as cursor:
        cursor.execute(
            """
            SELECT CHARACTER_MAXIMUM_LENGTH AS max_len
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_NAME = 'users.' AND COLUMN_NAME = 'pass'
            """
        )
        col = cursor.fetchone()
        if col and col["max_len"] is not None and col["max_len"] < 60:
            raise RuntimeError(
                f"Колонка [users.].pass имеет размер {col['max_len']}, а bcrypt-хешу нужно минимум 60. "
                "Выполни: ALTER TABLE [users.] ALTER COLUMN pass nvarchar(255) NOT NULL;"
            )

        cursor.execute("SELECT id, pass FROM [users.]")
        users = cursor.fetchall()

        updated = 0
        for user in users:
            raw_pass = user["pass"] or ""
            if raw_pass.startswith(("$2a$", "$2b$", "$2y$")):
                continue
            hashed_pass = bcrypt.hashpw(
                raw_pass.encode("utf-8"), bcrypt.gensalt()
            ).decode("utf-8")
            cursor.execute(
                "UPDATE [users.] SET pass = %s WHERE id = %s",
                (hashed_pass, user["id"]),
            )
            updated += 1

    conn.commit()
    print(f"Готово! Захешировано паролей: {updated}")
finally:
    conn.close()
