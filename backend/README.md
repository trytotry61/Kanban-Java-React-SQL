## Схема базы данных 
```mermaid
erDiagram
    boards {
        INTEGER id PK "AUTOINCREMENT"
        TEXT name "NOT NULL"
        TEXT description "NULLABLE"
    }

    columns {
        INTEGER id PK "AUTOINCREMENT"
        INTEGER board_id FK "NOT NULL, -> boards.id"
        TEXT name "NOT NULL"
        INTEGER position "NOT NULL, DEFAULT 0"
    }

    tasks {
        INTEGER id PK "AUTOINCREMENT"
        INTEGER column_id FK "NOT NULL, -> columns.id"
        TEXT title "NOT NULL"
        TEXT description "NULLABLE"
        TEXT deadline "NULLABLE"
        INTEGER position "NOT NULL, DEFAULT 0"
    }
```