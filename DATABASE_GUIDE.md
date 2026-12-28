# MySQL database guide

This document covers only the database and the SQL/data operations used by the CRUD application.

## 1. Database server and database name

The application connects from Node.js to MySQL at `localhost:3306` by default. `localhost` means the same computer. MySQL credentials and the database name are read from environment variables, with these defaults:

| Environment variable | Default |
| --- | --- |
| `DB_HOST` | `localhost` |
| `DB_PORT` | `3306` |
| `DB_USER` | `root` |
| `DB_PASSWORD` | empty string |
| `DB_NAME` | `crud_tasking` |

Create the database once in MySQL Workbench or a MySQL terminal:

```sql
CREATE DATABASE IF NOT EXISTS crud_tasking
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
```

The database must exist before starting Node. On startup, `server.js` runs `CREATE TABLE IF NOT EXISTS users ...` to create the table if it is missing.

## 2. Table schema

The server creates this table:

```sql
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    firstName VARCHAR(100) NOT NULL,
    lastName VARCHAR(100) NOT NULL,
    emailID VARCHAR(254) NOT NULL UNIQUE,
    passwordHash VARCHAR(255) NOT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

| Column | Type | Meaning |
| --- | --- | --- |
| `id` | `INT UNSIGNED` | Unique automatically assigned ID; primary key |
| `firstName` | `VARCHAR(100)` | Required first name |
| `lastName` | `VARCHAR(100)` | Required last name |
| `emailID` | `VARCHAR(254)` | Required email, unique across rows |
| `passwordHash` | `VARCHAR(255)` | Salted `scrypt` output; never the original password |
| `createdAt` | `TIMESTAMP` | Set automatically when MySQL inserts the row |

The browser sends the field named `password`; the server hashes it and writes the result to `passwordHash`. This is why SQL for insert/update uses `passwordHash`, not a plaintext `password` column.

> `CREATE TABLE IF NOT EXISTS` does not change an older table's structure. If a pre-existing `users` table has different columns, use a separate compatible database or carefully migrate that table. Do not drop a table that contains data you need.

## 3. Inspect the database

Run these commands in MySQL Workbench or a MySQL terminal:

```sql
SHOW DATABASES;
USE crud_tasking;
SHOW TABLES;
DESCRIBE users;
```

To safely inspect public user fields without reading hashes:

```sql
SELECT id, firstName, lastName, emailID, createdAt
FROM users
ORDER BY id DESC;
```

Avoid selecting, displaying, or copying `passwordHash`. The API intentionally omits it.

## 4. Data flow and SQL operations

Node uses `mysql2/promise` and a connection pool. Each value supplied by the browser is passed separately from the SQL text through `?` placeholders. Do not concatenate request data into SQL.

### Create: INSERT

The server hashes the submitted password first. It then inserts the user's names, normalized email, and hash:

```sql
INSERT INTO users (firstName, lastName, emailID, passwordHash)
VALUES (?, ?, ?, ?);
```

In the code, the corresponding call is:

```js
const [result] = await db.execute(sql, [
    user.firstName,
    user.lastName,
    user.emailID,
    passwordHash
]);
```

MySQL assigns `id` automatically. The server returns that ID and public fields only, with HTTP `201 Created`. If the unique email constraint rejects the insert, the API returns `409 Conflict`.

### Read: SELECT

The API selects only the fields needed for the screen:

```sql
SELECT id, firstName, lastName, emailID, createdAt
FROM users
ORDER BY id DESC;
```

Newest IDs are listed first. The query deliberately leaves out `passwordHash`. MySQL returns rows; Express serializes them into JSON:

```json
{
  "success": true,
  "users": [
    {
      "id": 12,
      "firstName": "Asha",
      "lastName": "Rao",
      "emailID": "asha@example.com",
      "createdAt": "2026-01-01T10:00:00.000Z"
    }
  ]
}
```

When there are no rows, `users` is `[]`. An empty result is a successful read, not a database error.

### Update: UPDATE

The ID identifies the row. The three public values are always updated; the password hash is updated only if a new password was supplied:

```sql
UPDATE users
SET firstName = ?, lastName = ?, emailID = ?
WHERE id = ?;
```

When the request includes a new password, server code adds `passwordHash = ?` and supplies a new salted hash. If the password is omitted, the current hash remains unchanged.

The server checks the update result. MySQL may report zero changed rows if the submitted values are identical; it then checks whether the ID exists. A missing ID returns HTTP `404`; an existing unchanged row is reported as a successful update.

### Delete: DELETE

Only the selected ID is deleted:

```sql
DELETE FROM users
WHERE id = ?;
```

If MySQL reports no matching row, the API returns `404`. The browser asks the user to confirm before sending this request, then refreshes the list after success.

## 5. Constraints and validation

- The primary key prevents duplicate IDs.
- `AUTO_INCREMENT` creates the next ID on insert.
- `NOT NULL` requires names, email, and hash to have values.
- `UNIQUE` on `emailID` prevents duplicate accounts using the same email.
- Backend validation checks string types, trims names/email, lowercases email, validates its format, and enforces field lengths.
- Passwords are 8–128 characters when provided. Create requires a password; update may omit it.
- The user ID in update/delete paths must be a positive safe integer.
- The database constraint remains important even though the server also reports duplicate email errors: multiple requests can arrive at almost the same time.

## 6. Password storage

The database must never receive the raw password as its stored value. Node generates a random salt and derives a key using `crypto.scrypt`; the string containing the algorithm label, salt, and derived key is stored in `passwordHash`.

Hashing is one-way: the application cannot retrieve the original password. This CRUD learning project has no login/password verification route.

## 7. Errors and status codes

| Situation | API status | Meaning |
| --- | --- | --- |
| Row inserted | `201` | Created |
| Rows selected | `200` | Read succeeded |
| Row updated/deleted | `200` | Operation succeeded |
| Invalid field or ID | `400` | Client must correct input |
| No matching ID | `404` | User does not exist |
| Duplicate email | `409` | Unique constraint rejected the write |
| SQL/connection failure | `500` | Backend/database problem; details are logged on the server |

The API returns errors as JSON. Database connection details and SQL errors should be checked in the Node terminal, not exposed to the browser.

## 8. Safe SQL examples for manual use

Count records without exposing user details:

```sql
SELECT COUNT(*) AS userCount FROM users;
```

Find one public record by ID:

```sql
SELECT id, firstName, lastName, emailID, createdAt
FROM users
WHERE id = 12;
```

The application always uses prepared/parameterized statements for request values. For example, the code binds the ID instead of placing it directly into SQL:

```js
await db.execute("DELETE FROM users WHERE id = ?", [id]);
```

Never run a broad `DELETE FROM users` or `DROP TABLE users` unless you deliberately intend to erase that data and have a backup.
