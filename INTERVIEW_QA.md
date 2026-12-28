# Full-stack CRUD interview questions and answers

These answers describe this project. They are short practice answers; explain the relevant code and trade-offs in your own words during an interview.

## CRUD and HTTP

### 1. What does CRUD mean?

CRUD means Create, Read, Update, and Delete. In this application they map to `POST /api/users`, `GET /api/users`, `PUT /api/users/:id`, and `DELETE /api/users/:id`.

### 2. What is the difference between GET and POST?

GET reads data and normally has no request body. POST sends data to create a resource. Here, `GET /api/users` returns the user list and `POST /api/users` creates a user.

### 3. Why is PUT used for editing?

PUT is used here to update the selected user's fields. The ID is in the URL, such as `PUT /api/users/12`, and the updated values are in the JSON body.

### 4. Which HTTP status codes does this API use?

`200` for successful reads/updates/deletes, `201` for creation, `400` for invalid input, `404` for a missing ID, `409` for duplicate email, and `500` for an unexpected server/database failure.

### 5. What does “same origin” mean here?

The page and API share the scheme, host, and port: `http://localhost:3000`. The browser requests `/api/users` from the server that delivered the page, so it does not need a separate frontend host or a redirect.

## Frontend and data flow

### 6. How does form data reach the server?

The submit handler reads the input values, builds a JavaScript object, serializes it with `JSON.stringify`, and sends it using `fetch` with method POST or PUT and the `Content-Type: application/json` header.

### 7. Why call `event.preventDefault()`?

It stops the browser's normal form submission and page navigation. JavaScript can send the API request asynchronously and update the current page with the response.

### 8. What is the difference between frontend and backend validation?

Frontend validation gives quick feedback and improves usability. Backend validation protects the application because clients can bypass HTML and send requests directly. This app performs both.

### 9. How are conditions used in the frontend?

An `if` checks whether the user is editing or creating, whether a password was entered, whether the API response succeeded, and whether the user list is empty.

### 10. Where does the frontend loop through users?

`renderUsers(users)` uses `for (const user of users)` to create one table row per object. Each value is assigned using `textContent`, not inserted as HTML.

### 11. Why use `textContent` instead of `innerHTML` for database values?

`textContent` treats a value as plain text. Using untrusted database values with `innerHTML` could cause the browser to interpret that text as HTML or script.

### 12. Does this app store form data in local storage?

No. The form data exists in the page while the user is working, and the database is the persistent source of user records. Passwords are not placed in local storage.

## Node.js, Express, and APIs

### 13. What is Node.js doing?

Node.js runs `server.js` outside the browser. It starts the HTTP server, receives requests, validates data, talks to MySQL, and sends responses.

### 14. What does Express do?

Express routes HTTP methods and paths to handler functions. For example, `app.get("/api/users", ...)` handles a GET request to the user-list endpoint.

### 15. What does `express.json()` do?

It parses a JSON request body and makes the parsed object available as `req.body`. Without this middleware, the handlers would not have the parsed fields.

### 16. Why is CORS included?

CORS controls whether browser JavaScript from another origin may read an API response. The app serves its own page and API from `localhost:3000`; CORS is configured for that origin by default and can be changed with `CORS_ORIGIN`.

### 17. Why use `async`/`await`?

Database operations are asynchronous. `await` lets a route wait for a query result without blocking Node's event loop; `try`/`catch` or Express error middleware handles failures.

### 18. How are API errors shown in the UI?

The browser checks `response.ok` and the JSON `success` property. It shows the response message for a failed request and refreshes the list after a successful create, update, or delete.

## MySQL and security

### 19. Why use parameterized SQL?

The application sends SQL and user-provided values separately using `?` placeholders. This prevents user input from being treated as executable SQL and reduces SQL injection risk.

### 20. Why is the password not returned by GET?

The API selects only public fields. A password hash is still sensitive authentication data and should not be sent to a browser unnecessarily.

### 21. How are passwords stored?

Node's built-in `crypto.scrypt` derives a password hash using a cryptographically random salt. The database stores the algorithm label, salt, and derived hash; it does not store the submitted password as plain text.

### 22. What does the unique email constraint do?

MySQL rejects a second row with the same email. The API translates the duplicate-key error into HTTP `409 Conflict` and a readable JSON message.

### 23. What does `AUTO_INCREMENT` do?

MySQL assigns the next integer ID to each inserted user. The ID is the primary key used to identify a row for update and delete operations.

### 24. Why is a connection pool used?

A pool reuses database connections across requests and limits how many connections the application opens. `mysql2/promise` provides promise-based query methods that work with `async`/`await`.

### 25. How does update distinguish an unchanged user from a missing user?

MySQL can report zero changed rows when the submitted values are identical. The update handler then selects that ID: if it exists the update is still successful; if not, the API returns `404`.

### 26. What happens when the user clicks Delete?

The browser asks for confirmation, sends `DELETE /api/users/:id`, and reloads the list when the API confirms success. The backend deletes only the row matching the parameterized ID.

## Running and package management

### 27. What is the role of `package.json`?

It describes the Node project, its npm dependencies, and commands such as `start` and `check`. `package-lock.json` records the exact resolved package tree for repeatable installs.

### 28. Where does this app run?

The Node/Express process listens on HTTP port `3000`, and MySQL normally listens on port `3306`. Chrome opens `http://localhost:3000`; the browser does not connect directly to MySQL.

### 29. How do you start it on Windows?

Create the `crud_tasking` database, install packages with `npm.cmd install`, then run `node server.js` in the project folder. Keep the terminal open and browse to `http://localhost:3000`.

### 30. Is this production-ready?

No. It is a learning CRUD example. A production system also needs authentication and authorization, HTTPS, secure configuration/secrets, stronger operational monitoring, rate limiting, backups, and a reviewed deployment setup.
