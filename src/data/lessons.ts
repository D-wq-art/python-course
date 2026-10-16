export interface Lesson {
  id: number;
  title: string;
  module: string;
  description: string;
  content: string;
  codeExamples: CodeExample[];
  quiz?: Quiz;
}

export interface CodeExample {
  title: string;
  code: string;
  explanation: string;
}

export interface Quiz {
  question: string;
  options: string[];
  correctAnswer: number;
}

export const modules = [
  {
    id: 1,
    title: "Основы Python",
    description: "Знакомство с языком, установка, первые шаги",
    lessons: [1, 2, 3]
  },
  {
    id: 2,
    title: "Переменные и типы данных",
    description: "Работа с данными, типы, преобразования",
    lessons: [4, 5, 6]
  },
  {
    id: 3,
    title: "Управляющие конструкции",
    description: "Условия, циклы, логика",
    lessons: [7, 8, 9]
  },
  {
    id: 4,
    title: "Функции",
    description: "Создание и использование функций",
    lessons: [10, 11, 12]
  },
  {
    id: 5,
    title: "Структуры данных",
    description: "Списки, словари, множества, кортежи",
    lessons: [13, 14, 15]
  },
  {
    id: 6,
    title: "Работа с файлами и модулями",
    description: "Файловый ввод-вывод, импорт модулей",
    lessons: [16, 17, 18]
  }
];

export const lessons: Lesson[] = [
  {
    id: 1,
    title: "Что такое Python?",
    module: "Основы Python",
    description: "Знакомство с языком программирования Python",
    content: `## Что такое Python?

Python — это высокоуровневый язык программирования, который был создан Гвидо ван Россумом и впервые выпущен в 1991 году.

### Почему Python?

- **Простой синтаксис** — код на Python читается почти как английский текст
- **Универсальность** — от веб-разработки до искусственного интеллекта
- **Огромное сообщество** — миллионы разработчиков по всему миру
- **Богатая библиотека** — тысячи готовых решений для любых задач

### Где применяется Python?

1. 🌐 Веб-разработка (Django, Flask)
2. 🤖 Машинное обучение и AI (TensorFlow, PyTorch)
3. 📊 Анализ данных (Pandas, NumPy)
4. 🎮 Разработка игр (Pygame)
5. 🔧 Автоматизация задач
6. 🕷️ Веб-скрапинг (BeautifulSoup, Scrapy)

Python идеально подходит для начинающих, потому что позволяет сосредоточиться на логике программирования, а не на сложном синтаксисе.`,
    codeExamples: [
      {
        title: "Ваша первая программа на Python",
        code: `# Это ваша первая программа на Python!
print("Привет, мир!")
print("Добро пожаловать в мир программирования!")`,
        explanation: "Функция print() выводит текст на экран. Это одна из самых базовых функций в Python."
      }
    ],
    quiz: {
      question: "Кто создал язык Python?",
      options: ["Линус Торвальдс", "Гвидо ван Россум", "Джеймс Гослинг", "Бьёрн Страуструп"],
      correctAnswer: 1
    }
  },
  {
    id: 2,
    title: "Установка Python",
    module: "Основы Python",
    description: "Как установить Python и настроить среду разработки",
    content: `## Установка Python

### Шаг 1: Скачайте Python

Перейдите на официальный сайт [python.org](https://python.org) и скачайте последнюю версию Python.

### Шаг 2: Установка

**Для Windows:**
- Запустите установщик
- ✅ Обязательно отметьте "Add Python to PATH"
- Нажмите "Install Now"

**Для macOS:**
- Скачайте установщик для macOS
- Или используйте Homebrew: \`brew install python\`

**Для Linux:**
- Python обычно уже установлен
- Если нет: \`sudo apt install python3\`

### Шаг 3: Проверка установки

Откройте терминал (командную строку) и введите:

### Шаг 4: Выбор редактора кода

Рекомендуемые редакторы:
- **VS Code** — бесплатный, мощный, с отличной поддержкой Python
- **PyCharm** — специализированная IDE для Python
- **Thonny** — идеален для начинающих`,
    codeExamples: [
      {
        title: "Проверка версии Python",
        code: `# В терминале введите:
# python --version
# или
# python3 --version

# Вы должны увидеть что-то вроде:
# Python 3.12.0`,
        explanation: "Эта команда показывает установленную версию Python. Убедитесь, что версия 3.x."
      },
      {
        title: "Запуск Python в интерактивном режиме",
        code: `# В терминале введите:
# python

# Появится приглашение >>>
# Попробуйте:
>>> print("Hello!")
Hello!
>>> 2 + 2
4
>>> exit()`,
        explanation: "Интерактивный режим позволяет выполнять код построчно. Отлично подходит для экспериментов!"
      }
    ],
    quiz: {
      question: "Что нужно обязательно отметить при установке Python на Windows?",
      options: ["Install for all users", "Add Python to PATH", "Download debug binaries", "Install pip"],
      correctAnswer: 1
    }
  },
  {
    id: 3,
    title: "Первая программа",
    module: "Основы Python",
    description: "Создаём и запускаем свою первую программу",
    content: `## Ваша первая программа

Давайте создадим полноценную программу!

### Создание файла

1. Откройте ваш редактор кода
2. Создайте новый файл с расширением \`.py\`
3. Например: \`hello.py\`

### Написание кода

В Python файлы с кодом имеют расширение \`.py\`. Это указывает системе, что файл содержит код на Python.

### Запуск программы

**Из терминала:**
\`\`\`
python hello.py
\`\`\`

**В VS Code:** нажмите кнопку ▶️ (Play) в правом верхнем углу

### Комментарии

Комментарии — это заметки в коде, которые Python игнорирует. Они помогают понять код.

- \`# \` — однострочный комментарий
- Многострочные комментарии используют \`"""текст"""\``,
    codeExamples: [
      {
        title: "Программа приветствия",
        code: `# Моя первая программа
# Автор: Начинающий программист

print("Привет! Как тебя зовут?")
name = input()
print(f"Приятно познакомиться, {name}!")
print("Ты только что написал свою первую программу! 🎉")`,
        explanation: "Эта программа спрашивает имя пользователя и приветствует его. Функция input() получает данные от пользователя."
      },
      {
        title: "Простой калькулятор",
        code: `# Простой калькулятор
print("=== Калькулятор ===")

num1 = float(input("Введите первое число: "))
num2 = float(input("Введите второе число: "))

print(f"Сумма: {num1 + num2}")
print(f"Разность: {num1 - num2}")
print(f"Произведение: {num1 * num2}")
print(f"Частное: {num1 / num2}")`,
        explanation: "Этот калькулятор демонстрирует ввод данных, преобразование типов и арифметические операции."
      }
    ],
    quiz: {
      question: "Какое расширение имеют файлы Python?",
      options: [".python", ".py", ".pn", ".pt"],
      correctAnswer: 1
    }
  },
  {
    id: 4,
    title: "Переменные",
    module: "Переменные и типы данных",
    description: "Что такое переменные и как их использовать",
    content: `## Переменные в Python

Переменная — это именованная область памяти, которая хранит значение. Представьте переменную как коробку с наклейкой (именем), в которую можно положить данные.

### Правила именования переменных

✅ **Можно:**
- Начинать с буквы или подчёркивания
- Содержать буквы, цифры, подчёркивания
- Использовать snake_case (имя_переменной)

❌ **Нельзя:**
- Начинать с цифры
- Использовать пробелы
- Использовать специальные символы (@, #, $, %)
- Использовать зарезервированные слова (if, for, class)

### Присваивание значений

В Python не нужно указывать тип переменной — он определяется автоматически.`,
    codeExamples: [
      {
        title: "Создание и использование переменных",
        code: `# Создание переменных
name = "Алиса"        # строка (str)
age = 25              # целое число (int)
height = 1.68         # дробное число (float)
is_student = True     # логическое значение (bool)

# Использование переменных
print(f"Имя: {name}")
print(f"Возраст: {age}")
print(f"Рост: {height}")
print(f"Студент: {is_student}")

# Переменные можно переприсваивать
age = 26
print(f"Новый возраст: {age}")`,
        explanation: "Переменные хранят данные разных типов. Python автоматически определяет тип по значению."
      },
      {
        title: "Множественное присваивание",
        code: `# Можно присвоить несколько переменных сразу
x, y, z = 1, 2, 3
print(x, y, z)  # 1 2 3

# Одинаковые значения
a = b = c = 0
print(a, b, c)  # 0 0 0

# Обмен значений (без временной переменной!)
x, y = y, x
print(x, y)  # 2 1`,
        explanation: "Python позволяет элегантно работать с переменными — присваивать несколько сразу и даже менять значения местами."
      }
    ],
    quiz: {
      question: "Какое из этих имён переменных НЕДОПУСТИМО в Python?",
      options: ["_name", "my_var", "2nd_place", "firstName"],
      correctAnswer: 2
    }
  },
  {
    id: 5,
    title: "Типы данных",
    module: "Переменные и типы данных",
    description: "Основные типы данных в Python",
    content: `## Типы данных в Python

Python имеет несколько встроенных типов данных. Понимание типов — ключ к написанию правильных программ.

### Основные типы

| Тип | Описание | Пример |
|-----|----------|--------|
| \`int\` | Целые числа | 42, -7, 0 |
| \`float\` | Дробные числа | 3.14, -0.5 |
| \`str\` | Строки | "Привет" |
| \`bool\` | Логический | True, False |
| \`NoneType\` | Пустое значение | None |

### Проверка типа

Функция \`type()\` позволяет узнать тип любого значения.

### Преобразование типов

Иногда нужно преобразовать один тип в другой — это называется "кастинг".`,
    codeExamples: [
      {
        title: "Работа с типами данных",
        code: `# Целые числа (int)
age = 25
print(type(age))       # <class 'int'>
print(age + 5)         # 30

# Дробные числа (float)
price = 19.99
print(type(price))     # <class 'float'>
print(price * 2)       # 39.98

# Строки (str)
name = "Python"
print(type(name))      # <class 'str'>
print(name * 3)        # PythonPythonPython
print(len(name))       # 6

# Логический тип (bool)
is_active = True
print(type(is_active)) # <class 'bool'>
print(not is_active)   # False`,
        explanation: "Каждое значение в Python имеет тип. Тип определяет, какие операции можно выполнять с данными."
      },
      {
        title: "Преобразование типов",
        code: `# Преобразование типов (кастинг)

# Строка в число
text_number = "42"
number = int(text_number)
print(number + 8)  # 50

# Число в строку
age = 25
message = "Мне " + str(age) + " лет"
print(message)

# В дробное число
price = float("19.99")
print(price + 1)  # 20.99

# В логический тип
print(bool(0))      # False
print(bool(1))      # True
print(bool(""))     # False
print(bool("text")) # True`,
        explanation: "Функции int(), float(), str(), bool() преобразуют значения из одного типа в другой."
      }
    ],
    quiz: {
      question: "Какой тип данных будет у результата выражения type(3.14)?",
      options: ["int", "float", "str", "number"],
      correctAnswer: 1
    }
  },
  {
    id: 6,
    title: "Строки",
    module: "Переменные и типы данных",
    description: "Подробная работа со строками",
    content: `## Строки в Python

Строки — это последовательности символов. Один из самых часто используемых типов данных.

### Создание строк

Строки можно создавать с помощью одинарных или двойных кавычек.

### Операции со строками

- **Конкатенация** — соединение строк (\`+\`)
- **Повторение** — умножение строки (\`*\`)
- **Индексация** — доступ к символам по номеру
- **Срезы** — получение подстроки

### Методы строк

Строки имеют множество встроенных методов для работы с текстом.`,
    codeExamples: [
      {
        title: "Основы работы со строками",
        code: `# Создание строк
greeting = "Привет"
name = 'Мир'

# Конкатенация (сложение)
message = greeting + ", " + name + "!"
print(message)  # Привет, Мир!

# Повторение
line = "-" * 20
print(line)  # --------------------

# Индексация (нумерация с 0!)
word = "Python"
print(word[0])   # P (первый символ)
print(word[-1])  # n (последний символ)
print(word[2])   # t (третий символ)

# Срезы
print(word[0:3])   # Pyt (с 0 по 2)
print(word[2:])    # thon (с 2 до конца)
print(word[:4])    # Pyth (с начала до 3)`,
        explanation: "Строки индексируются с нуля. Отрицательные индексы считают с конца."
      },
      {
        title: "Методы строк и форматирование",
        code: `# Методы строк
text = "  Hello, World!  "

print(text.strip())       # "Hello, World!" (убрать пробелы)
print(text.upper())       # "  HELLO, WORLD!  "
print(text.lower())       # "  hello, world!  "
print(text.replace("World", "Python"))
print(text.strip().split(","))  # ['Hello', ' World!']

# F-строки (форматирование) — лучший способ!
name = "Алиса"
age = 25
print(f"Меня зовут {name}, мне {age} лет")
print(f"Через 5 лет мне будет {age + 5}")
print(f"{'Python':*^20}")  # *******Python********`,
        explanation: "F-строки (f\"...\") — современный и удобный способ вставлять переменные в текст."
      }
    ],
    quiz: {
      question: "Что вернёт 'Python'[1]?",
      options: ["P", "y", "Py", "P"],
      correctAnswer: 1
    }
  },
  {
    id: 7,
    title: "Условные конструкции (if/else)",
    module: "Управляющие конструкции",
    description: "Учим программу принимать решения",
    content: `## Условные конструкции

Условные конструкции позволяют программе выполнять разные действия в зависимости от условий.

### Операторы сравнения

| Оператор | Значение | Пример |
|----------|----------|--------|
| \`==\` | Равно | 5 == 5 → True |
| \`!=\` | Не равно | 5 != 3 → True |
| \`>\` | Больше | 5 > 3 → True |
| \`<\` | Меньше | 3 < 5 → True |
| \`>=\` | Больше или равно | 5 >= 5 → True |
| \`<=\` | Меньше или равно | 3 <= 5 → True |

### Логические операторы

- \`and\` — И (оба условия истинны)
- \`or\` — ИЛИ (хотя бы одно истинно)
- \`not\` — НЕ (инвертирует условие)`,
    codeExamples: [
      {
        title: "Простые условия",
        code: `# if — если условие истинно
age = 18

if age >= 18:
    print("Вы совершеннолетний")

# if/else — если/иначе
temperature = 15

if temperature > 20:
    print("Тепло! ☀️")
else:
    print("Холодно! 🧥")

# if/elif/else — множественные условия
score = 85

if score >= 90:
    print("Оценка: Отлично! 🌟")
elif score >= 70:
    print("Оценка: Хорошо! 👍")
elif score >= 50:
    print("Оценка: Удовлетворительно")
else:
    print("Оценка: Нужно подтянуть 📚")`,
        explanation: "Блоки кода в Python выделяются отступами (обычно 4 пробела). Это обязательное правило!"
      },
      {
        title: "Сложные условия",
        code: `# Логические операторы
age = 25
has_license = True

# and — оба условия должны быть True
if age >= 18 and has_license:
    print("Можете водить машину 🚗")

# or — хотя бы одно условие True
day = "Saturday"
if day == "Saturday" or day == "Sunday":
    print("Выходной! 🎉")

# not — инверсия
is_raining = False
if not is_raining:
    print("Можно гулять! 🌤️")

# Вложенные условия
num = 15
if num > 0:
    if num % 2 == 0:
        print("Положительное чётное")
    else:
        print("Положительное нечётное")
else:
    print("Неположительное")`,
        explanation: "Комбинируя условия с помощью and, or, not можно создавать сложную логику."
      }
    ],
    quiz: {
      question: "Что выведет код: x = 5; print(x > 3 and x < 10)?",
      options: ["True", "False", "5", "Error"],
      correctAnswer: 0
    }
  },
  {
    id: 8,
    title: "Цикл while",
    module: "Управляющие конструкции",
    description: "Повторение действий с помощью while",
    content: `## Цикл while

Цикл \`while\` повторяет блок кода, пока условие истинно.

### Синтаксис

\`\`\`python
while условие:
    # код, который повторяется
\`\`\`

### Важно!

- Убедитесь, что условие когда-нибудь станет False
- Иначе получите бесконечный цикл!
- Используйте \`break\` для досрочного выхода
- Используйте \`continue\` для перехода к следующей итерации`,
    codeExamples: [
      {
        title: "Основы цикла while",
        code: `# Простой счётчик
count = 1
while count <= 5:
    print(f"Итерация {count}")
    count += 1  # Не забудьте увеличить!

print("Цикл завершён!")

# Обратный отсчёт
print("Запуск ракеты через:")
timer = 5
while timer > 0:
    print(timer)
    timer -= 1
print("Пуск! 🚀")`,
        explanation: "Цикл while проверяет условие перед каждой итерацией. Если условие False — цикл завершается."
      },
      {
        title: "break, continue и бесконечные циклы",
        code: `# break — выход из цикла
while True:
    answer = input("Введите 'quit' для выхода: ")
    if answer == "quit":
        break
    print(f"Вы ввели: {answer}")

# continue — пропуск итерации
num = 0
while num < 10:
    num += 1
    if num % 2 == 0:
        continue  # Пропустить чётные
    print(num, end=" ")  # 1 3 5 7 9

# Практический пример: угадай число
import random
secret = random.randint(1, 10)
attempts = 0

while True:
    guess = int(input("Угадайте число (1-10): "))
    attempts += 1
    if guess == secret:
        print(f"Верно! Попыток: {attempts}")
        break
    elif guess < secret:
        print("Больше!")
    else:
        print("Меньше!")`,
        explanation: "break немедленно завершает цикл, continue пропускает оставшийся код и переходит к следующей итерации."
      }
    ],
    quiz: {
      question: "Что делает оператор break в цикле?",
      options: ["Пропускает итерацию", "Завершает цикл", "Перезапускает цикл", "Пауза в цикле"],
      correctAnswer: 1
    }
  },
  {
    id: 9,
    title: "Цикл for",
    module: "Управляющие конструкции",
    description: "Перебор элементов с помощью for",
    content: `## Цикл for

Цикл \`for\` используется для перебора элементов последовательности.

### Синтаксис

\`\`\`python
for элемент in последовательность:
    # код для каждого элемента
\`\`\`

### Функция range()

\`range()\` генерирует последовательность чисел:
- \`range(5)\` → 0, 1, 2, 3, 4
- \`range(2, 8)\` → 2, 3, 4, 5, 6, 7
- \`range(0, 10, 2)\` → 0, 2, 4, 6, 8`,
    codeExamples: [
      {
        title: "Основы цикла for",
        code: `# Перебор строки
for char in "Python":
    print(char, end=" ")  # P y t h o n

# Перебор списка
fruits = ["яблоко", "банан", "вишня"]
for fruit in fruits:
    print(f"Я люблю {fruit}!")

# Использование range()
for i in range(5):
    print(f"Число: {i}")  # 0, 1, 2, 3, 4

# range с шагом
for i in range(0, 20, 3):
    print(i, end=" ")  # 0 3 6 9 12 15 18

# Обратный порядок
for i in range(10, 0, -1):
    print(i, end=" ")  # 10 9 8 7 6 5 4 3 2 1`,
        explanation: "Цикл for перебирает каждый элемент последовательности. range() — удобный способ генерировать числа."
      },
      {
        title: "enumerate и вложенные циклы",
        code: `# enumerate — индексы + значения
fruits = ["яблоко", "банан", "вишня"]
for index, fruit in enumerate(fruits):
    print(f"{index}: {fruit}")

# Вложенные циклы — таблица умножения
for i in range(1, 10):
    for j in range(1, 10):
        print(f"{i}*{j}={i*j:2d}", end="  ")
    print()  # Новая строка

# Практика: сумма чисел
total = 0
for num in range(1, 101):
    total += num
print(f"Сумма от 1 до 100 = {total}")  # 5050

# Паттерн: пирамида
for i in range(1, 6):
    print("*" * i)
# *
# **
# ***
# ****
# *****`,
        explanation: "enumerate даёт и индекс, и значение. Вложенные циклы позволяют создавать сложные паттерны."
      }
    ],
    quiz: {
      question: "Что вернёт list(range(1, 10, 3))?",
      options: ["[1, 4, 7]", "[1, 3, 6, 9]", "[3, 6, 9]", "[1, 4, 7, 10]"],
      correctAnswer: 0
    }
  },
  {
    id: 10,
    title: "Создание функций",
    module: "Функции",
    description: "Как создавать и вызывать функции",
    content: `## Функции в Python

Функция — это блок кода с именем, который выполняет определённую задачу и может быть вызван многократно.

### Зачем нужны функции?

- **Повторное использование** — напиши один раз, используй много раз
- **Организация кода** — разбиваем программу на логические части
- **Читаемость** — понятные имена функций описывают что делает код
- **Тестируемость** — легче проверять отдельные части

### Синтаксис

\`\`\`python
def имя_функции(параметры):
    # тело функции
    return результат
\`\`\``,
    codeExamples: [
      {
        title: "Простые функции",
        code: `# Функция без параметров
def greet():
    print("Привет, мир!")

greet()  # Вызов функции

# Функция с параметрами
def greet_person(name):
    print(f"Привет, {name}!")

greet_person("Алиса")
greet_person("Боб")

# Функция с возвращаемым значением
def add(a, b):
    return a + b

result = add(3, 5)
print(result)  # 8

# Функция с параметрами по умолчанию
def power(base, exponent=2):
    return base ** exponent

print(power(3))     # 9 (3^2)
print(power(2, 10)) # 1024 (2^10)`,
        explanation: "def — ключевое слово для создания функции. return возвращает значение из функции."
      },
      {
        title: "Практические примеры функций",
        code: `# Функция проверки возраста
def check_age(age):
    if age < 0:
        return "Некорректный возраст"
    elif age < 18:
        return "Несовершеннолетний"
    else:
        return "Совершеннолетний"

print(check_age(25))  # Совершеннолетний

# Функция с несколькими возвращаемыми значениями
def min_max(numbers):
    return min(numbers), max(numbers)

minimum, maximum = min_max([3, 1, 7, 2, 9])
print(f"Мин: {minimum}, Макс: {maximum}")

# Функция-калькулятор
def calculate(a, b, operation="+"):
    if operation == "+":
        return a + b
    elif operation == "-":
        return a - b
    elif operation == "*":
        return a * b
    elif operation == "/":
        return a / b if b != 0 else "Деление на 0!"

print(calculate(10, 3))      # 13
print(calculate(10, 3, "*")) # 30`,
        explanation: "Функции могут возвращать несколько значений и иметь параметры по умолчанию."
      }
    ],
    quiz: {
      question: "Какое ключевое слово используется для возврата значения из функции?",
      options: ["give", "send", "return", "output"],
      correctAnswer: 2
    }
  },
  {
    id: 11,
    title: "Аргументы функций",
    module: "Функции",
    description: "Различные способы передачи аргументов",
    content: `## Аргументы функций

Python предоставляет гибкие способы передачи аргументов в функции.

### Виды аргументов

1. **Позиционные** — передаются по порядку
2. **Именованные** — передаются по имени
3. **По умолчанию** — имеют значение по умолчанию
4. **Произвольное количество** — *args и **kwargs`,
    codeExamples: [
      {
        title: "Именованные аргументы и *args",
        code: `# Именованные аргументы (keyword arguments)
def create_profile(name, age, city="Неизвестно"):
    print(f"Имя: {name}")
    print(f"Возраст: {age}")
    print(f"Город: {city}")

# Передаём по имени (порядок не важен)
create_profile(age=25, name="Алиса", city="Москва")

# *args — произвольное количество позиционных аргументов
def sum_all(*args):
    total = 0
    for num in args:
        total += num
    return total

print(sum_all(1, 2, 3))       # 6
print(sum_all(10, 20, 30, 40)) # 100

# **kwargs — произвольное количество именованных аргументов
def print_info(**kwargs):
    for key, value in kwargs.items():
        print(f"{key}: {value}")

print_info(name="Алиса", age=25, job="Python Developer")`,
        explanation: "*args собирает позиционные аргументы в кортеж, **kwargs — именованные в словарь."
      }
    ],
    quiz: {
      question: "Что собирает *args в функции?",
      options: ["Словарь", "Список", "Кортеж", "Множество"],
      correctAnswer: 2
    }
  },
  {
    id: 12,
    title: "Lambda и встроенные функции",
    module: "Функции",
    description: "Анонимные функции и полезные встроенные функции",
    content: `## Lambda-функции и встроенные функции

### Lambda-функции

Lambda — это маленькая анонимная функция в одну строку.

### Встроенные функции для работы с коллекциями

- \`map()\` — применяет функцию к каждому элементу
- \`filter()\` — фильтрует элементы по условию
- \`sorted()\` — сортирует
- \`zip()\` — объединяет последовательности`,
    codeExamples: [
      {
        title: "Lambda и функциональное программирование",
        code: `# Lambda-функция
square = lambda x: x ** 2
print(square(5))  # 25

# Lambda с несколькими аргументами
add = lambda a, b: a + b
print(add(3, 4))  # 7

# map — применить функцию ко всем элементам
numbers = [1, 2, 3, 4, 5]
squared = list(map(lambda x: x**2, numbers))
print(squared)  # [1, 4, 9, 16, 25]

# filter — отфильтровать элементы
even = list(filter(lambda x: x % 2 == 0, numbers))
print(even)  # [2, 4]

# sorted с ключом
words = ["banana", "apple", "cherry"]
by_length = sorted(words, key=lambda w: len(w))
print(by_length)  # ['apple', 'banana', 'cherry']

# zip — объединить списки
names = ["Алиса", "Боб", "Чарли"]
ages = [25, 30, 35]
for name, age in zip(names, ages):
    print(f"{name}: {age} лет")`,
        explanation: "Lambda — компактная функция для простых операций. map/filter/sorted — мощные инструменты для работы с данными."
      }
    ],
    quiz: {
      question: "Что делает функция filter()?",
      options: ["Сортирует элементы", "Применяет функцию к каждому", "Отбирает элементы по условию", "Объединяет списки"],
      correctAnswer: 2
    }
  },
  {
    id: 13,
    title: "Списки (list)",
    module: "Структуры данных",
    description: "Работа со списками — основная структура данных",
    content: `## Списки в Python

Список — это упорядоченная изменяемая коллекция элементов. Одна из самых важных структур данных.

### Особенности списков

- Упорядоченные (порядок сохраняется)
- Изменяемые (можно добавлять, удалять, менять)
- Могут содержать элементы разных типов
- Поддерживают дубликаты`,
    codeExamples: [
      {
        title: "Создание и операции со списками",
        code: `# Создание списков
fruits = ["яблоко", "банан", "вишня"]
numbers = [1, 2, 3, 4, 5]
mixed = [1, "hello", True, 3.14]
empty = []

# Доступ к элементам
print(fruits[0])   # яблоко
print(fruits[-1])  # вишня

# Изменение элементов
fruits[1] = "апельсин"
print(fruits)  # ['яблоко', 'апельсин', 'вишня']

# Добавление элементов
fruits.append("манго")        # В конец
fruits.insert(1, "груша")     # На позицию 1
fruits.extend(["киви", "персик"])  # Несколько в конец

# Удаление
fruits.remove("вишня")    # По значению
popped = fruits.pop()     # Последний элемент
del fruits[0]             # По индексу

# Полезные методы
numbers = [3, 1, 4, 1, 5, 9, 2, 6]
numbers.sort()            # Сортировка
numbers.reverse()         # Реверс
print(len(numbers))       # Длина
print(numbers.count(1))   # Количество 1
print(5 in numbers)       # Проверка наличия`,
        explanation: "Списки — самая универсальная структура данных. append() добавляет в конец, pop() удаляет последний."
      },
      {
        title: "Срезы и списковые включения",
        code: `# Срезы списков
nums = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
print(nums[2:5])    # [2, 3, 4]
print(nums[:3])     # [0, 1, 2]
print(nums[7:])     # [7, 8, 9]
print(nums[::2])    # [0, 2, 4, 6, 8] (каждый второй)
print(nums[::-1])   # [9, 8, ..., 0] (реверс)

# List comprehension — списковые включения
# Создать список квадратов
squares = [x**2 for x in range(10)]
print(squares)  # [0, 1, 4, 9, 16, 25, 36, 49, 64, 81]

# С условием
evens = [x for x in range(20) if x % 2 == 0]
print(evens)  # [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]

# Вложенные списки (матрица)
matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
print(matrix[1][2])  # 6 (вторая строка, третий столбец)`,
        explanation: "List comprehension — элегантный способ создания списков. Срезы позволяют получать подсписки."
      }
    ],
    quiz: {
      question: "Что вернёт [1,2,3,4,5][1:4]?",
      options: ["[1,2,3,4]", "[2,3,4]", "[2,3,4,5]", "[1,2,3]"],
      correctAnswer: 1
    }
  },
  {
    id: 14,
    title: "Словари (dict)",
    module: "Структуры данных",
    description: "Работа со словарями — пары ключ-значение",
    content: `## Словари в Python

Словарь — это неупорядоченная коллекция пар "ключ: значение". Как настоящий словарь: по слову (ключу) находим определение (значение).

### Особенности словарей

- Быстрый доступ по ключу
- Ключи должны быть уникальными и неизменяемыми
- Значения могут быть любыми
- С Python 3.7+ сохраняют порядок вставки`,
    codeExamples: [
      {
        title: "Основы работы со словарями",
        code: `# Создание словаря
person = {
    "name": "Алиса",
    "age": 25,
    "city": "Москва",
    "hobbies": ["чтение", "программирование"]
}

# Доступ к значениям
print(person["name"])       # Алиса
print(person.get("age"))    # 25
print(person.get("job", "Не указано"))  # Не указано

# Добавление и изменение
person["email"] = "alice@mail.ru"  # Добавить
person["age"] = 26                  # Изменить

# Удаление
del person["city"]
removed = person.pop("email")

# Перебор словаря
for key in person:
    print(f"{key}: {person[key]}")

# Или более элегантно:
for key, value in person.items():
    print(f"{key}: {value}")

# Полезные методы
print(person.keys())    # Все ключи
print(person.values())  # Все значения
print(person.items())   # Все пары`,
        explanation: "Словари — мощный инструмент для хранения связанных данных. get() безопаснее [] — не вызывает ошибку при отсутствии ключа."
      },
      {
        title: "Dict comprehension и вложенные словари",
        code: `# Dict comprehension
squares = {x: x**2 for x in range(6)}
print(squares)  # {0: 0, 1: 1, 2: 4, 3: 9, 4: 16, 5: 25}

# С условием
even_squares = {x: x**2 for x in range(10) if x % 2 == 0}
print(even_squares)  # {0: 0, 2: 4, 4: 16, 6: 36, 8: 64}

# Вложенные словари
students = {
    "Алиса": {"age": 20, "grade": "A"},
    "Боб": {"age": 22, "grade": "B"},
    "Чарли": {"age": 21, "grade": "A"}
}

for name, info in students.items():
    print(f"{name}: возраст {info['age']}, оценка {info['grade']}")

# Подсчёт элементов
text = "hello world"
char_count = {}
for char in text:
    char_count[char] = char_count.get(char, 0) + 1
print(char_count)
# {'h': 1, 'e': 1, 'l': 3, 'o': 2, ' ': 1, 'w': 1, 'r': 1, 'd': 1}`,
        explanation: "Dict comprehension создаёт словари в одну строку. Вложенные словари позволяют хранить сложные структуры."
      }
    ],
    quiz: {
      question: "Что произойдёт при обращении к несуществующему ключу через dict['key']?",
      options: ["Вернёт None", "Вернёт 0", "Вызовет ошибку KeyError", "Создаст ключ"],
      correctAnswer: 2
    }
  },
  {
    id: 15,
    title: "Кортежи и множества",
    module: "Структуры данных",
    description: "Неизменяемые кортежи и уникальные множества",
    content: `## Кортежи (tuple) и множества (set)

### Кортежи
Кортеж — это неизменяемый список. Создаётся один раз и не может быть изменён.

### Множества
Множество — это коллекция уникальных элементов. Порядок не гарантирован.`,
    codeExamples: [
      {
        title: "Кортежи",
        code: `# Создание кортежей
coordinates = (10, 20)
rgb = (255, 128, 0)
single = (42,)  # Кортеж из одного элемента (запятая обязательна!)

# Доступ к элементам
print(coordinates[0])  # 10
print(rgb[1])          # 128

# Распаковка кортежа
x, y = coordinates
print(f"x={x}, y={y}")

# Кортеж как возвращаемое значение
def get_min_max(numbers):
    return min(numbers), max(numbers)  # Это кортеж!

minimum, maximum = get_min_max([3, 1, 7, 2, 9])
print(f"Мин: {minimum}, Макс: {maximum}")

# Кортежи неизменяемы
# coordinates[0] = 50  # Ошибка! TypeError

# Когда использовать кортежи:
# - Возврат нескольких значений из функции
# - Ключи словаря
# - Данные, которые не должны меняться`,
        explanation: "Кортежи быстрее списков и могут использоваться как ключи словаря. Распаковка — удобный способ извлечь значения."
      },
      {
        title: "Множества",
        code: `# Создание множеств
colors = {"красный", "зелёный", "синий"}
numbers = set([1, 2, 3, 2, 1])  # {1, 2, 3} — дубликаты удалены!

# Добавление и удаление
colors.add("жёлтый")
colors.remove("красный")  # Ошибка если нет
colors.discard("фиолетовый")  # Не ошибка если нет

# Операции с множествами
a = {1, 2, 3, 4, 5}
b = {4, 5, 6, 7, 8}

print(a | b)   # Объединение: {1,2,3,4,5,6,7,8}
print(a & b)   # Пересечение: {4, 5}
print(a - b)   # Разность: {1, 2, 3}
print(a ^ b)   # Симм. разность: {1,2,3,6,7,8}

# Практика: уникальные элементы
words = ["hello", "world", "hello", "python", "world"]
unique_words = set(words)
print(unique_words)  # {'hello', 'world', 'python'}

# Проверка вхождения (быстрее чем в списке!)
valid_users = {"alice", "bob", "charlie"}
print("alice" in valid_users)  # True (мгновенно!)`,
        explanation: "Множества хранят только уникальные элементы и поддерживают математические операции. Проверка вхождения очень быстрая."
      }
    ],
    quiz: {
      question: "Какой результат у {1,2,3} & {2,3,4}?",
      options: ["{1,2,3,4}", "{2,3}", "{1,4}", "{}"],
      correctAnswer: 1
    }
  },
  {
    id: 16,
    title: "Чтение и запись файлов",
    module: "Работа с файлами и модулями",
    description: "Работа с файловой системой",
    content: `## Работа с файлами

Python позволяет читать и записывать файлы различных форматов.

### Режимы открытия файлов

| Режим | Описание |
|-------|----------|
| \`r\` | Чтение (по умолчанию) |
| \`w\` | Запись (перезаписывает файл) |
| \`a\` | Добавление в конец |
| \`r+\` | Чтение и запись |
| \`b\` | Бинарный режим |

### Конструкция with

\`with\` автоматически закрывает файл после работы с ним.`,
    codeExamples: [
      {
        title: "Запись и чтение файлов",
        code: `# Запись в файл
with open("hello.txt", "w", encoding="utf-8") as f:
    f.write("Привет, мир!\\n")
    f.write("Это мой первый файл.\\n")
    f.write("Python — лучший!\\n")

# Чтение всего файла
with open("hello.txt", "r", encoding="utf-8") as f:
    content = f.read()
    print(content)

# Чтение построчно
with open("hello.txt", "r", encoding="utf-8") as f:
    for line in f:
        print(line.strip())

# Чтение в список строк
with open("hello.txt", "r", encoding="utf-8") as f:
    lines = f.readlines()
    print(lines)  # ['Привет, мир!\\n', ...]

# Добавление в файл
with open("hello.txt", "a", encoding="utf-8") as f:
    f.write("Новая строка!\\n")`,
        explanation: "Всегда используйте with для работы с файлами — это гарантирует закрытие файла даже при ошибке."
      },
      {
        title: "Практические примеры",
        code: `# Подсчёт строк и слов в файле
def count_words(filename):
    with open(filename, "r", encoding="utf-8") as f:
        text = f.read()
    words = text.split()
    lines = text.split("\\n")
    return len(lines), len(words)

lines, words = count_words("hello.txt")
print(f"Строк: {lines}, Слов: {words}")

# Запись списка в файл
names = ["Алиса", "Боб", "Чарли"]
with open("names.txt", "w", encoding="utf-8") as f:
    for name in names:
        f.write(f"{name}\\n")

# Чтение и обработка
with open("names.txt", "r", encoding="utf-8") as f:
    names = [line.strip() for line in f]
print(names)  # ['Алиса', 'Боб', 'Чарли']

# Работа с CSV (простой вариант)
import csv

# Запись CSV
with open("data.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["Имя", "Возраст", "Город"])
    writer.writerow(["Алиса", 25, "Москва"])
    writer.writerow(["Боб", 30, "СПб"])`,
        explanation: "Модуль csv упрощает работу с табличными данными. strip() удаляет лишние пробелы и переносы строк."
      }
    ],
    quiz: {
      question: "Какой режим файла перезаписывает его содержимое?",
      options: ["r", "w", "a", "r+"],
      correctAnswer: 1
    }
  },
  {
    id: 17,
    title: "Модули и импорты",
    module: "Работа с файлами и модулями",
    description: "Организация кода и использование библиотек",
    content: `## Модули и импорты

Модуль — это файл с Python-кодом, который можно импортировать и использовать в других программах.

### Зачем нужны модули?

- Организация кода в логические блоки
- Повторное использование кода
- Использование сторонних библиотек
- Стандартная библиотека Python содержит сотни модулей!`,
    codeExamples: [
      {
        title: "Импорт модулей",
        code: `# Способ 1: импортировать весь модуль
import math
print(math.pi)        # 3.14159...
print(math.sqrt(16))  # 4.0

# Способ 2: импортировать конкретные функции
from math import sqrt, pi
print(sqrt(25))  # 5.0
print(pi)        # 3.14159...

# Способ 3: импортировать с псевдонимом
import datetime as dt
now = dt.datetime.now()
print(now)

# Способ 4: импортировать всё (не рекомендуется)
from math import *

# Полезные стандартные модули
import random
print(random.randint(1, 100))    # Случайное число
print(random.choice(["a", "b", "c"]))  # Случайный элемент

import os
print(os.getcwd())  # Текущая директория
print(os.listdir()) # Файлы в директории

import json
data = {"name": "Алиса", "age": 25}
json_string = json.dumps(data, ensure_ascii=False)
print(json_string)  # {"name": "Алиса", "age": 25}`,
        explanation: "import — основа организации кода. Стандартная библиотека Python содержит модули для любых задач."
      },
      {
        title: "Создание своего модуля",
        code: `# Файл: myutils.py
def greet(name):
    return f"Привет, {name}!"

def calculate_bmi(weight, height):
    """Рассчитывает индекс массы тела"""
    return weight / (height ** 2)

PI = 3.14159

# Файл: main.py (использование модуля)
import myutils

print(myutils.greet("Алиса"))
bmi = myutils.calculate_bmi(70, 1.75)
print(f"Ваш BMI: {bmi:.1f}")

# Установка сторонних пакетов
# В терминале: pip install requests

# Использование стороннего модуля
import requests
response = requests.get("https://api.github.com")
print(response.status_code)  # 200
print(response.json())       # Данные в формате JSON`,
        explanation: "Любой .py файл — это модуль. pip — менеджер пакетов для установки сторонних библиотек."
      }
    ],
    quiz: {
      question: "Какой способ импорта считается лучшим для читаемости?",
      options: ["import *", "import module", "from module import func", "from module import *"],
      correctAnswer: 2
    }
  },
  {
    id: 18,
    title: "Обработка исключений",
    module: "Работа с файлами и модулями",
    description: "Обработка ошибок в программах",
    content: `## Обработка исключений (try/except)

Исключения — это ошибки, возникающие во время выполнения программы. Python позволяет их обрабатывать.

### Зачем обрабатывать ошибки?

- Программа не "падает" при ошибке
- Можно показать понятное сообщение пользователю
- Можно предпринять альтернативные действия
- Код становится надёжнее`,
    codeExamples: [
      {
        title: "Основы try/except",
        code: `# Без обработки — программа упадёт
# result = 10 / 0  # ZeroDivisionError

# С обработкой — программа продолжит работу
try:
    result = 10 / 0
except ZeroDivisionError:
    print("Ошибка: деление на ноль!")

# Обработка нескольких типов ошибок
try:
    number = int(input("Введите число: "))
    result = 100 / number
    print(f"Результат: {result}")
except ValueError:
    print("Это не число!")
except ZeroDivisionError:
    print("Нельзя делить на ноль!")
except Exception as e:
    print(f"Неизвестная ошибка: {e}")

# try/except/else/finally
try:
    f = open("file.txt", "r")
    content = f.read()
except FileNotFoundError:
    print("Файл не найден!")
else:
    print(f"Файл прочитан: {len(content)} символов")
    f.close()
finally:
    print("Этот блок выполнится всегда!")`,
        explanation: "try — пробует выполнить код, except — обрабатывает ошибку, else — если ошибок нет, finally — всегда выполняется."
      },
      {
        title: "Практические примеры",
        code: `# Безопасное преобразование
def safe_int(value, default=0):
    try:
        return int(value)
    except (ValueError, TypeError):
        return default

print(safe_int("42"))    # 42
print(safe_int("abc"))   # 0
print(safe_int(None))    # 0

# Валидация ввода пользователя
def get_age():
    while True:
        try:
            age = int(input("Введите возраст: "))
            if age < 0 or age > 150:
                print("Возраст должен быть от 0 до 150")
                continue
            return age
        except ValueError:
            print("Пожалуйста, введите число")

# Создание собственных исключений
class InsufficientFundsError(Exception):
    def __init__(self, balance, amount):
        self.balance = balance
        self.amount = amount
        super().__init__(
            f"Недостаточно средств! Баланс: {balance}, Запрос: {amount}"
        )

def withdraw(balance, amount):
    if amount > balance:
        raise InsufficientFundsError(balance, amount)
    return balance - amount

try:
    new_balance = withdraw(100, 150)
except InsufficientFundsError as e:
    print(f"Ошибка: {e}")`,
        explanation: "Собственные исключения делают код понятнее. raise — выбрасывает исключение вручную."
      }
    ],
    quiz: {
      question: "Какой блок выполнится ВСЕГДА, независимо от наличия ошибок?",
      options: ["try", "except", "else", "finally"],
      correctAnswer: 3
    }
  }
];

export function getLessonById(id: number): Lesson | undefined {
  return lessons.find(l => l.id === id);
}

export function getLessonsByModule(moduleId: number): Lesson[] {
  const mod = modules.find(m => m.id === moduleId);
  if (!mod) return [];
  return lessons.filter(l => mod.lessons.includes(l.id));
}
