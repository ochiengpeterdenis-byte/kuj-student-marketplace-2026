
import { auth, db } from "./firebase-config.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

// DISPLAY MESSAGES
function showMessage(elementId, message, success = false) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = message;
        element.style.color = success ? "green" : "red";
    }
}

// STUDENT REGISTRATION
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const studentId = document.getElementById("studentId").value.trim();
        const email = document.getElementById("email").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            showMessage("registerMessage", "Passwords do not match.");
            return;
        }

        if (password.length < 6) {
            showMessage("registerMessage", "Password must have at least 6 characters.");
            return;
        }

        try {
            showMessage("registerMessage", "Creating your account...", true);

            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;

            await updateProfile(user, {
                displayName: fullName
            });

            await setDoc(doc(db, "users", user.uid), {
                fullName: fullName,
                studentId: studentId,
                email: email,
                phone: phone,
                role: "student",
                createdAt: serverTimestamp()
            });

            showMessage(
                "registerMessage",
                "Registration successful! Your account has been created.",
                true
            );

            registerForm.reset();

        } catch (error) {
            console.error("Registration error:", error);

            showMessage(
                "registerMessage",
                "Registration failed: " + error.message
            );
        }
    });
}

// STUDENT LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            showMessage("loginMessage", "Signing in...", true);

            await signInWithEmailAndPassword(auth, email, password);

            showMessage("loginMessage", "Login successful!", true);

            window.location.href = "buyer-dashboard.html";

        } catch (error) {
            console.error("Login error:", error);

            showMessage(
                "loginMessage",
                "Login failed. Check your email and password."
            );
        }
    });
}

// DISPLAY STUDENT INFORMATION ON DASHBOARDS
onAuthStateChanged(auth, async (user) => {

    if (!user) {
        return;
    }

    const nameElements = [
        "buyerName",
        "sellerName"
    ];

    const emailElements = [
        "buyerEmail",
        "sellerEmail"
    ];

    nameElements.forEach((id) => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = "Name: " + (user.displayName || "Student");
        }
    });

    emailElements.forEach((id) => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = "Email: " + user.email;
        }
    });
});

// LOGOUT
const logoutButtons = [
    "logoutButton",
    "sellerLogoutButton",
    "adminLogoutButton"
];

logoutButtons.forEach((buttonId) => {
    const button = document.getElementById(buttonId);

    if (button) {
        button.addEventListener("click", async () => {
            try {
                await signOut(auth);
                window.location.href = "login.html";
            } catch (error) {
                console.error("Logout error:", error);
                alert("Unable to log out. Please try again.");
            }
        });
    }
});
