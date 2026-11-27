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
The REST API was chosen as a way to interact with the interface and backend of HTTP requests. In our project, it was chosen due to the simplicity of implementation, versatility, and independence of the client and server parts: react will be able to interact with Java from the spring of download through standard methods of obtaining, posting, installing, and deleting, which will ensure convenient application development and the ability to connect different devices, including computers and smartphones.
```mermaid

flowchart LR
    F["<b>Frontend</b><br/>fetch / axios<br/>JSON Request"]
    API["<b>REST API</b><br/>HTTP Methods (GET, POST, PUT, PATCH, DELETE)<br/>URI Endpoints · JSON · HTTP Statuses"]
    B["<b>Spring Boot Controller</b><br/>DTO Validation<br/>JSON Response"]

    F -->|"HTTP / JSON"| API
    API -->|"Routing & DTO"| B
    B -->|"JSON / HTTP Status"| API
    API -->|"HTTP / JSON"| F
```