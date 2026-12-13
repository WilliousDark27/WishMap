# WishMap
Интерактивная карта желаний с визуальным холстом, трекером первых шагов и генерацией ИИ

## Инструкция по установке
- Склонировать репозиторий
- Создать виртуальное окружение: `py -m venv venv`
- Активировать виртуальное окружение: `venv\Scripts\activate` (для Mac/Linux — `source venv/bin/activate`)
- Установить требуемые библиотеки `pip install -r requirements.txt`
- Создать файл `.env` в корне проекта, скопировать в него `.env.example` и ввести свои данные:
  - Для создания SECRET_KEY использовать команду: `py -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"`
  - Удалить или закомментировать DB_NAME, чтобы работать на SQLite
- Выполнить миграцию моделей в БД: `py manage.py migrate`
- Запустить приложение локально: `py manage.py runserver`
- Для администрирования создать пароль админа: `py manage.py createsuperuser`