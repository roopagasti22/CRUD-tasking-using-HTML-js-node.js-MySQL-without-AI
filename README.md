# User Manager CRUD project

A beginner-friendly single-page CRUD application built with HTML, CSS, browser JavaScript, Node.js, Express, CORS, and MySQL. Register, list, update, and delete users from one page without a browser redirect.

## What CRUD means here

| Letter | Operation | UI action | API |
| --- | --- | --- | --- |
| C | Create | Create account | `POST /api/users` |
| R | Read | Load/list users | `GET /api/users` |
| U | Update | Edit, then Save changes | `PUT /api/users/:id` |
| D | Delete | Delete and confirm | `DELETE /api/users/:id` |

Passwords are hashed with Node.js `scrypt` and a random salt before database storage. The password or password hash is never included in API responses or the user list. This learning project does not implement login, sessions, or all protections needed for a production account system.

## Requirements

- Node.js 20 or later
- MySQL Server running locally
- A terminal opened in the project folder

## Setup and run on Windows

### 1. Create the database

In MySQL Workbench or a MySQL command line, run:

```sql
CREATE DATABASE IF NOT EXISTS crud_tasking
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
```

The Node server creates the `users` table on startup. See [DATABASE_GUIDE.md](./DATABASE_GUIDE.md) for the schema, SQL queries, and how each CRUD operation changes data.

### 2. Install npm packages

From the project folder:

```powershell
npm.cmd install
```

This installs Express, CORS, and mysql2 based on `package.json` and `package-lock.json`. In Windows Command Prompt, `npm install` also works.

### 3. Configure MySQL if your settings are different

Defaults used by `server.js`:

| Setting | Default |
| --- | --- |
| MySQL host | `localhost` |
| MySQL port | `3306` |
| MySQL user | `root` |
| MySQL password | Empty |
| Database | `crud_tasking` |

If needed, set values in the same PowerShell window before starting Node:

```powershell
$env:DB_HOST = "localhost"
$env:DB_PORT = "3306"
$env:DB_USER = "root"
$env:DB_PASSWORD = "your-mysql-password"
$env:DB_NAME = "crud_tasking"
```

The default CORS origin is `http://localhost:3000`. If you intentionally serve a separate frontend on another origin, set `CORS_ORIGIN` to that exact origin, for example:

```powershell
$env:CORS_ORIGIN = "http://localhost:5500"
```

### 4. Start the Node server

```powershell
node server.js
```

The server checks the MySQL connection, creates the `users` table if needed, and then prints:

```text
Server is running at http://localhost:3000
```

Keep this terminal window open while using the app. If startup reports a MySQL error, check that MySQL is running, that the database exists, and that the connection settings above match your installation.

### 5. Open the application in Chrome

Open **http://localhost:3000** in Chrome. Do not double-click `index.html` or use a separate static-server URL for this setup. Express serves the HTML and browser JavaScript from the same origin as the APIs, so relative `fetch()` requests reach the correct server without redirects.

To stop the server, focus its terminal and press `Ctrl+C`.

## Where the application runs: HTTP, host, and port

- **Node.js** runs `server.js` on your computer. It is the backend process: it validates requests, talks to MySQL, and sends responses.
- **Express** listens on port **3000**. Port `3000` is where this application accepts browser requests.
- **localhost** is a name for your own computer (the loopback address); this app is not automatically public on the internet.
- The application URL uses **HTTP**: `http://localhost:3000`. HTTP is the protocol the browser uses to send the page and API requests. This local learning setup does not configure HTTPS.
- **MySQL** normally listens on port **3306**. Node connects to MySQL separately; the Chrome browser does not connect directly to the database.
- `GET /` sends `index.html`; `GET /script.js` sends the browser code. API routes start with `/api`.

## How one registration moves through the application

1. **Capture in the frontend:** the user types into the four labeled inputs in `index.html`. `script.js` reads them by their element IDs when the form is submitted.
2. **Check in the browser:** HTML `required`, `type="email"`, and length constraints provide immediate feedback. JavaScript trims the names and email. It does not trim the password.
3. **Build the request:** JavaScript makes a user object, then `JSON.stringify(user)` turns that object into JSON text.
4. **Send the API request:** `fetch("/api/users", { method: "POST", ... })` sends that JSON to the same Node/Express server. The form's submit event calls `preventDefault()`, so the page does not navigate away.
5. **Parse on the backend:** `express.json()` reads the JSON request body and makes its values available as `req.body`.
6. **Validate again on the backend:** `validateUser()` checks types, required values, lengths, and email format. Browser validation is useful for users, but is not a security boundary because an API can be called without the page.
7. **Store in MySQL:** the server hashes the password, then executes a parameterized `INSERT` query. MySQL stores the values in the `users` table.
8. **Respond and update the page:** Express returns JSON and an HTTP status. The browser checks `response.ok` and `success`; after a successful registration it requests the user list again and redraws the table.

The browser only keeps the form values and returned user list in page memory while the page is open. The database is the persistent source of user records. Passwords are never saved in browser local storage.

## Frontend validation, conditions, and loops

The HTML form gives the browser basic input rules. For example:

```html
<input id="emailID" type="email" maxlength="254" required>
<input id="password" type="password" minlength="8" maxlength="128" required>
```

The submit handler prevents a page reload, captures values, and includes a password only when one was entered. This lets an edit leave the existing password unchanged:

```js
event.preventDefault();

const user = {
    firstName: firstNameInput.value.trim(),
    lastName: lastNameInput.value.trim(),
    emailID: emailInput.value.trim()
};

if (passwordInput.value !== "") {
    user.password = passwordInput.value;
}
```

The `if` conditions choose between create and update, show the matching message, and handle success or failure. After the API returns, a `for...of` loop creates one table row per user:

```js
for (const user of users) {
    const row = document.createElement("tr");
    // Create cells for this user's name and email.
    usersTableBody.appendChild(row);
}
```

An empty array means no users were returned; the UI displays its empty-state message instead of rows. The loop never inserts user values as HTML: it uses `textContent`, which displays text safely.

## Backend validation and error handling

The server validates input independently of the browser. It trims names/email, normalizes email to lowercase, checks email format, enforces field limits, and requires a password on create. Password is optional on update; if supplied, it must be 8–128 characters.

Every SQL value from a request is passed through a `?` placeholder, rather than combined into the SQL string. This is called a parameterized query and helps prevent SQL injection.

The API responds with JSON. Important statuses in this project:

| Status | Meaning in this app |
| --- | --- |
| `200` | Read, update, or delete succeeded |
| `201` | User created |
| `400` | Invalid request body, field, or ID |
| `404` | Requested user ID does not exist |
| `409` | Email is already registered |
| `413` | JSON request body is too large |
| `500` | Unexpected server or database error |

Example validation error:

```json
{
  "success": false,
  "message": "Please correct the invalid fields.",
  "errors": {
    "emailID": "Enter a valid email address (maximum 254 characters)."
  }
}
```

## API reference

All request and response bodies use JSON where a body is needed. The frontend calls these APIs on the same origin, `http://localhost:3000`.

| Method | Path | Request body | Result |
| --- | --- | --- | --- |
| `POST` | `/api/users` | `firstName`, `lastName`, `emailID`, `password` | Creates a user; returns `201` and the public user fields |
| `GET` | `/api/users` | None | Returns `{ "success": true, "users": [...] }` |
| `PUT` | `/api/users/:id` | `firstName`, `lastName`, `emailID`; optional `password` | Updates the user's public details and optionally the password |
| `DELETE` | `/api/users/:id` | None | Deletes the user with that ID |

Example create request:

```json
{
  "firstName": "Asha",
  "lastName": "Rao",
  "emailID": "asha@example.com",
  "password": "at-least-8-characters"
}
```

`GET` never returns `passwordHash`. For an update, leave out `password` to keep the current hash. The user ID belongs in the URL, for example `PUT /api/users/12`.

## Why `package.json` matters

The file is named **`package.json`**, not `package.js`. It is the npm manifest for this Node project. It tells npm:

- The project name and entry point (`server.js`).
- Which external packages the application needs: `express`, `cors`, and `mysql2`.
- Which repeatable commands are available: `npm start` starts the server; `npm run check` checks JavaScript syntax.

`package-lock.json` records the resolved package versions so installs are reproducible. Run `npm.cmd install` after cloning or when package dependencies change. Node's built-in modules such as `node:crypto` do not need to be listed as npm dependencies.

## Project files

- `index.html` — the single-page form, user table, and CSS.
- `script.js` — browser input capture, validation handoff, API calls, conditions, loops, and DOM updates.
- `server.js` — Express app, CORS, JSON parsing, validation, password hashing, CRUD routes, and MySQL setup.
- `package.json` — npm project metadata, dependencies, and commands.
- `package-lock.json` — exact npm dependency resolution.
- `DATABASE_GUIDE.md` — database schema, SQL queries, and data lifecycle.
- `INTERVIEW_QA.md` — interview questions and short answers for this project.
