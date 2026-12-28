const userForm = document.getElementById("user-form");
const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const emailInput = document.getElementById("emailID");
const passwordInput = document.getElementById("password");
const passwordHint = document.getElementById("password-hint");
const submitButton = document.getElementById("submit-button");
const cancelButton = document.getElementById("cancel-edit");
const formMessage = document.getElementById("form-message");
const listMessage = document.getElementById("list-message");
const usersTableBody = document.getElementById("users-table-body");
const usersEmpty = document.getElementById("users-empty");
const userCount = document.getElementById("user-count");

let editingUserId = null;

async function apiRequest(url, options) {
    let response;
    try {
        response = await fetch(url, options);
    } catch {
        throw new Error("Cannot reach the server. Make sure `node server.js` is running.");
    }

    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || result.success !== true) {
        throw new Error(result.message || "The request could not be completed.");
    }

    return result;
}

function showFormMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = `message ${type || ""}`;
}

function showListMessage(message, type) {
    listMessage.textContent = message;
    listMessage.className = `message ${type || ""}`;
}

function setFormMode(isEditing) {
    submitButton.textContent = isEditing ? "Save changes" : "Create account";
    cancelButton.hidden = !isEditing;
    passwordInput.required = !isEditing;
    passwordHint.textContent = isEditing
        ? "Leave blank to keep the current password."
        : "Use at least 8 characters.";
}

function resetForm() {
    userForm.reset();
    editingUserId = null;
    setFormMode(false);
    showFormMessage("", "");
}

function addCell(row, value, label) {
    const cell = document.createElement("td");
    cell.dataset.label = label;
    cell.textContent = value == null ? "" : String(value);
    row.appendChild(cell);
}

function renderUsers(users) {
    usersTableBody.replaceChildren();
    usersEmpty.hidden = users.length > 0;
    userCount.textContent = String(users.length);

    for (const user of users) {
        const row = document.createElement("tr");
        addCell(row, user.firstName, "First name");
        addCell(row, user.lastName, "Last name");
        addCell(row, user.emailID, "Email");

        const actionsCell = document.createElement("td");
        actionsCell.className = "actions";
        actionsCell.dataset.label = "Actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "button button-secondary";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => beginEdit(user));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "button button-danger";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteUser(user));

        actionsCell.append(editButton, deleteButton);
        row.appendChild(actionsCell);
        usersTableBody.appendChild(row);
    }
}

async function loadUsers() {
    showListMessage("Loading users...", "");

    try {
        const result = await apiRequest("/api/users");
        renderUsers(result.users);
        showListMessage(
            result.users.length === 0
                ? "No users yet. Register the first user using the form."
                : `${result.users.length} user(s)`,
            ""
        );
    } catch (error) {
        usersTableBody.replaceChildren();
        usersEmpty.hidden = true;
        userCount.textContent = "—";
        showListMessage(error.message, "error");
    }
}

function beginEdit(user) {
    editingUserId = user.id;
    firstNameInput.value = user.firstName;
    lastNameInput.value = user.lastName;
    emailInput.value = user.emailID;
    passwordInput.value = "";
    setFormMode(true);
    showFormMessage("Editing this user. The password is not displayed.", "");
    userForm.scrollIntoView({ behavior: "smooth", block: "start" });
    firstNameInput.focus();
}

async function deleteUser(user) {
    const confirmed = window.confirm(
        `Delete ${user.firstName} ${user.lastName}? This cannot be undone.`
    );
    if (!confirmed) {
        return;
    }

    try {
        const result = await apiRequest(`/api/users/${user.id}`, {
            method: "DELETE"
        });
        if (editingUserId === user.id) {
            resetForm();
        }
        showListMessage(result.message, "success");
        await loadUsers();
    } catch (error) {
        showListMessage(error.message, "error");
    }
}

userForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const user = {
        firstName: firstNameInput.value.trim(),
        lastName: lastNameInput.value.trim(),
        emailID: emailInput.value.trim()
    };

    if (passwordInput.value !== "") {
        user.password = passwordInput.value;
    }

    const isEditing = editingUserId !== null;
    const url = isEditing ? `/api/users/${editingUserId}` : "/api/users";
    const method = isEditing ? "PUT" : "POST";
    submitButton.disabled = true;
    showFormMessage(isEditing ? "Saving changes..." : "Creating account...", "");

    try {
        const result = await apiRequest(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(user)
        });
        resetForm();
        showFormMessage(result.message, "success");
        await loadUsers();
    } catch (error) {
        showFormMessage(error.message, "error");
    } finally {
        submitButton.disabled = false;
    }
});

cancelButton.addEventListener("click", resetForm);
loadUsers();
