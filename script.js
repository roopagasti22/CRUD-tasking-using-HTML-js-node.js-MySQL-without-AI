
document.getElementById("regId").addEventListener("submit", validateForm);
document.getElementById("loadUsers").addEventListener("click", loadUsers);

async function validateForm(event) {

    event.preventDefault();

    const userdata = {

        firstName: document.getElementById("FIRSTName").value.trim(),

        lastName: document.getElementById("LASTName").value.trim(),

        email: document.getElementById("emailId").value.trim(),

        password: document.getElementById("password").value

    };

    try {

        const response = await fetch("http://localhost:3000/register", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(userdata)

        });

        const result = await response.json();

        console.log("Server Response:", result);

        document.getElementById("message").innerText = result.message;

        if (response.ok) {

            document.getElementById("regId").reset();
            await loadUsers();

        }

    } catch (error) {

        console.error("Error:", error);

        document.getElementById("message").innerText =
            "Server connection failed. Please check your backend.";

    }
}

async function loadUsers() {

    const message = document.getElementById("usersMessage");
    const tableBody = document.getElementById("usersTableBody");

    message.innerText = "Loading users...";
    tableBody.replaceChildren();

    try {

        const response = await fetch("http://localhost:3000/users");
        const users = await response.json();

        if (!response.ok) {
            throw new Error(users.message || "Could not retrieve users");
        }

        if (users.length === 0) {
            message.innerText = "No users found.";
            return;
        }

        users.forEach((user) => {
            const row = document.createElement("tr");

            [user.firstName, user.lastName, user.emailId].forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            tableBody.appendChild(row);
        });

        message.innerText = `Loaded ${users.length} user(s).`;

    } catch (error) {

        console.error("Error retrieving users:", error);
        message.innerText =
            error.message || "Could not retrieve users. Check the backend.";

    }
}
