# Аренда квартир

> **Лабораторная работа по дисциплине «Рефакторинг программного обеспечения»**

## Описание проекта

Веб-приложение для поиска и публикации объявлений об аренде. На главной странице есть каталог с фильтрами и картой. Пользователи могут сохранять объявления в избранное, управлять своими публикациями, оставлять отзывы и переписываться в чате.

## Диаграммы системы

### Было

Диаграмма компонентов построена по первому коммиту `e9c1705`. Страницы сгруппированы по назначению, а маршруты сервера показаны вместе в `server.js`, как в исходной версии.

```mermaid
flowchart TB
    subgraph Client["Клиент · React"]
        App["main.tsx → App"]
        Shell["MainLayout · Navbar · ProtectedRoute"]
        Auth["AuthContext"]
        Catalog["Каталог и объявления<br/>HomePage · ApartmentPage · ApartmentCard<br/>CreateApartmentPage · MyApartmentsPage"]
        Account["Аккаунт и избранное<br/>LoginPage · RegisterPage · ProfilePage · FavoritesPage"]
        Chat["Переписка<br/>MessagesPage · ChatPage"]
        Api["apartmentsApi · favoritesApi · authApi<br/>общий apiFetch"]

        App --> Shell
        App --> Auth
        App --> Catalog
        App --> Account
        App --> Chat
        Shell --> Auth
        Account --> Auth
        Catalog --> Auth
        Catalog & Account --> Api
    end

    subgraph Server["Сервер · Node.js"]
        Http["server.js · Express<br/>объявления, аккаунт, избранное, отзывы, сообщения"]
        Socket["server.js · Socket.IO"]
        Middleware["authMiddleware.js"]
        Pool["db.js · пул подключений"]
        Uploads["Папка uploads"]

        Http --> Middleware
        Http --> Pool
        Http --> Uploads
    end

    Db[("PostgreSQL<br/>users · apartments · favorites<br/>messages · reviews")]
    Storage[("localStorage")]
    Maps["OpenStreetMap · Nominatim"]

    Api -->|HTTP| Http
    Catalog & Account & Chat -->|прямой fetch| Http
    Chat & Shell <-->|события| Socket
    Auth --> Storage
    Catalog -->|карта и геокодирование| Maps
    Pool --> Db
```

Клиент загружает объявления и избранное через общий API-модуль и через прямые HTTP-запросы из страниц. Express обрабатывает HTTP и обращается к PostgreSQL через `db.js`. Socket.IO доставляет события чата, а фотографии объявлений выдаются из `uploads`.

[Исходники клиента](https://github.com/wepopbottles/apartment_rent_project/tree/e9c1705fcf92f2232204af42c4041213cb11c4b5/client/src) · [Исходники сервера](https://github.com/wepopbottles/apartment_rent_project/tree/e9c1705fcf92f2232204af42c4041213cb11c4b5/server)

### Стало

Диаграмма показывает основные компоненты по коду коммита `a5c6f7e` ветки `final/refactored`. Группировка страниц совпадает с исходной диаграммой.

```mermaid
flowchart TB
    subgraph Client["Клиент · React"]
        App["main.tsx → App"]
        Shell["MainLayout · Navbar · ProtectedRoute"]
        Auth["AuthContext"]
        Catalog["Каталог и объявления<br/>HomePage · ApartmentPage · ApartmentCard<br/>CreateApartmentPage · MyApartmentsPage"]
        Account["Аккаунт и избранное<br/>LoginPage · RegisterPage · ProfilePage · FavoritesPage"]
        Chat["Переписка<br/>MessagesPage · ChatPage"]
        ChatApi["chatApi.ts"]
        ChatSocket["chatSocket.ts"]
        Api["apartmentsApi · favoritesApi · authApi<br/>общий apiFetch"]
        Config["config.ts · VITE_SERVER_URL"]

        App --> Shell
        App --> Auth
        App --> Catalog
        App --> Account
        App --> Chat
        Shell & Chat --> Auth
        Catalog & Account --> Auth
        Catalog & Account --> Api
        Chat -->|ChatPage| ChatApi & ChatSocket
        Api & Catalog & Account & Chat & Shell -.-> Config
        ChatApi & ChatSocket -.-> Config
    end

    subgraph Server["Сервер · Node.js"]
        Http["server.js · Express"]
        Socket["server.js · Socket.IO"]
        Favorites["routes/favorites.js · Express Router"]
        Query["apartmentsQuery.js<br/>buildApartmentsQuery()"]
        Middleware["authMiddleware.js"]
        Pool["db.js · пул PostgreSQL<br/>настройки из переменных окружения"]
        Uploads["Папка uploads"]

        Http -->|/favorites| Favorites
        Http -->|GET /apartments| Query
        Http & Favorites --> Middleware
        Http & Favorites --> Pool
        Http --> Uploads
    end

    Db[("PostgreSQL<br/>users · apartments · favorites<br/>messages · reviews")]
    Storage[("localStorage")]
    Maps["OpenStreetMap · Nominatim"]

    Api -->|HTTP| Http
    Catalog & Account -->|прямой fetch| Http
    Chat -->|MessagesPage · GET /dialogs| Http
    ChatApi -->|HTTP · /messages| Http
    ChatSocket & Shell <-->|события| Socket
    Auth --> Storage
    Catalog -->|карта и геокодирование| Maps
    Pool --> Db
```

`HomePage` использует `favoritesApi`, а `Navbar`, `ChatPage` и `ProfilePage` получают данные пользователя из `AuthContext`. `ChatPage` загружает историю и сохраняет сообщения через `chatApi.ts`, а подключение к комнате, подписки и отправку событий делегирует `chatSocket.ts`. Оба модуля используют общий адрес сервера из `config.ts`. На сервере маршруты избранного вынесены в Express Router, а SQL для каталога строит `buildApartmentsQuery()`. Функция один раз проверяет границы карты, выбирает сортировку из таблицы и формирует SQL и параметры из общего списка условий. Пул PostgreSQL читает настройки из переменных окружения, а middleware авторизации проверяет токен без записи заголовка `Authorization` в журнал.

[Код клиента после рефакторинга](https://github.com/wepopbottles/apartment_rent_project/tree/a5c6f7e33e4918420a25546a109a3ec51181f2f8/client/src) · [Код сервера после рефакторинга](https://github.com/wepopbottles/apartment_rent_project/tree/a5c6f7e33e4918420a25546a109a3ec51181f2f8/server)

## Запахи кода в исходной версии

Одна строка соответствует одному будущему Issue.

| № | Запах | Где проявляется и что можно изменить |
| --- | --- | --- |
| 1 | Повторяющийся код | `HomePage` вручную загружает, добавляет и удаляет избранное, хотя эти операции уже есть в `favoritesApi`. Переиспользовать существующий модуль и проверить все три сценария. |
| 2 | Смешение обязанностей | `server.js` запускает приложение, настраивает загрузку файлов и Socket.IO, объявляет маршруты и выполняет SQL. Начать с выноса маршрутов избранного в отдельный Express Router, сохранив пути и ответы API. |
| 3 | Длинный метод | Обработчик `GET /apartments` в `server.js` разбирает параметры, собирает условия поиска и фильтрации, применяет сортировку и пагинацию и формирует ответ. Выделить построение запроса в отдельный метод. |
| 4 | Нарушение инкапсуляции | `Navbar` и `ChatPage` читают сведения о пользователе напрямую из `localStorage`, хотя входом и выходом управляет `AuthContext`. Получать текущего пользователя через контекст. |
| 5 | Жёстко заданная конфигурация | Адрес HTTP-сервера зашит в `client/src/api/api.ts` и в страницах, а адрес Socket.IO указан в `ChatPage` и `Navbar`. Задать адрес в одном месте и использовать его в HTTP-клиенте и подключениях Socket.IO. |

В истории `main` уже есть [переход HomePage на favoritesApi](https://github.com/wepopbottles/apartment_rent_project/commit/31e4f28) и [вынос маршрутов избранного в Router](https://github.com/wepopbottles/apartment_rent_project/commit/b998402) из предыдущего цикла. Диаграмма «Было» показывает состояние до этих изменений.
