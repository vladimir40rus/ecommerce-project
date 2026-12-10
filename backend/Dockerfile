# Берем официальный образ Python
FROM python:3.12-slim

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файл с зависимостями
COPY requirements.txt .

# Устанавливаем библиотеки
RUN pip install --no-cache-dir -r requirements.txt

# Копируем весь остальной код бэкенда
COPY . .

# Открываем порт
EXPOSE 8000

# Команда запуска (Railway передаст порт через переменную $PORT)
CMD alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --proxy-headers --forwarded-allow-ips="*" --port ${PORT:-8000}