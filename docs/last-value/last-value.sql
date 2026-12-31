-- Окна SQL · какой статус у заказа сейчас?
-- https://pelfegor.github.io/sql-window-lab/last-value/
-- Запускайте целиком в SQLite с поддержкой оконных функций.
-- Только SELECT. Все данные вымышлены и существуют внутри запроса.
-- Порядок событий за один день задаёт пара (tm, id), id уникален.
-- Задача 1. Какой столбец на каждой строке показывает последний
-- известный статус того же заказа? Для 41 нужен «возврат», для 52 «оплачен».
-- Задача 2. Поменяйте время события 6 на '09:29'. Что станет со строкой 4?
-- Задача 3. Замените у события 6 статус на NULL. Каким будет итог у 41?
WITH events(id, ticket, tm, status) AS (
  VALUES (1,41,'09:00','создан'),
         (2,52,'09:01','создан'),
         (3,41,'09:10','оплачен'),
         (4,41,'09:30','выдан'),
         (5,52,'09:32','оплачен'),
         (6,41,'09:30','возврат')
)
SELECT id, ticket, tm, status,
  LAST_VALUE(status) OVER (
    PARTITION BY ticket ORDER BY tm, id
  ) AS a,
  LAST_VALUE(status) OVER (
    PARTITION BY ticket ORDER BY tm
    RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS b,
  LAST_VALUE(status) OVER (
    PARTITION BY ticket ORDER BY tm, id
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS c
FROM events ORDER BY ticket, tm, id;

-- Сверка
-- 1. Столбец c. У a рамка кончается на текущей строке при уникальной
--    паре ключей. У b одинаковое время образует группу, и SQL не задаёт
--    порядок событий 4 и 6 внутри неё. На первой строке b всё ещё «создан».
-- 2. В c у всего заказа 41 станет «выдан». Время главнее номера.
-- 3. На исходных временах, если вернуть '09:30', в c у заказа 41
--    получится NULL. LAST_VALUE в SQLite не пропускает NULL.
