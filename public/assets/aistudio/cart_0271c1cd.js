
import { db } from "./firebase-config.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

// CART ELEMENTS
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartTotalSummary = document.getElementById("cartTotalSummary");
const checkoutButton = document.getElementById("checkoutButton");
const cartMessage = document.getElementById("cartMessage");

const CART_KEY = "kujCart";

// GET CART
function getCart() {
    try {
        const cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
        return Array.isArray(cart) ? cart : [];
    } catch (error) {
        console.error("Unable to read cart:", error);
        return [];
    }
}

// SAVE CART
function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

// FORMAT UGX
function formatUGX(amount) {
    return Number(amount || 0).toLocaleString("en-UG");
}

// ESCAPE TEXT
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// DISPLAY CART
function displayCart() {
    if (!cartItems) return;

    const cart = getCart();

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="cart-empty-message">
                <h3>Your cart is empty</h3>
                <p>Explore the marketplace and add products to your cart.</p>
            </div>
        `;

        updateTotal(0);

        if (checkoutButton) checkoutButton.disabled = true;
        return;
    }

    if (checkoutButton) checkoutButton.disabled = false;

    cartItems.innerHTML = cart.map(item => {
        const name = escapeHTML(item.productName || "Unnamed Product");
        const image = escapeHTML(item.imageUrl || "");
        const category = escapeHTML(item.productCategory || "Others");
        const price = Number(item.productPrice || 0);
        const quantity = Math.max(1, Number(item.quantity || 1));

        return `
            <article class="cart-product-item">

                <div class="cart-product-image">
                    ${
                        image
                        ? `<img src="${image}" alt="${name}">`
                        : `<span>📦</span>`
                    }
                </div>

                <div class="cart-product-details">
                    <h3>${name}</h3>
                    <p>${category}</p>
                    <strong>UGX ${formatUGX(price)}</strong>

                    <div class="cart-quantity-controls">
                        <button type="button"
                                class="quantity-button"
                                data-action="decrease"
                                data-id="${escapeHTML(item.id)}"
                                aria-label="Decrease quantity">−</button>

                        <span>${quantity}</span>

                        <button type="button"
                                class="quantity-button"
                                data-action="increase"
                                data-id="${escapeHTML(item.id)}"
                                aria-label="Increase quantity">+</button>

                        <button type="button"
                                class="remove-cart-button"
                                data-action="remove"
                                data-id="${escapeHTML(item.id)}">
                            Remove
                        </button>
                    </div>
                </div>

                <div class="cart-product-subtotal">
                    <strong>UGX ${formatUGX(price * quantity)}</strong>
                </div>

            </article>
        `;
    }).join("");

    const total = cart.reduce((sum, item) => {
        return sum + (
            Number(item.productPrice || 0) *
            Math.max(1, Number(item.quantity || 1))
        );
    }, 0);

    updateTotal(total);
}

// UPDATE TOTAL
function updateTotal(total) {
    if (cartTotal) {
        cartTotal.textContent = formatUGX(total);
    }

    if (cartTotalSummary) {
        cartTotalSummary.textContent = formatUGX(total);
    }
}

// UPDATE QUANTITY OR REMOVE ITEM
if (cartItems) {
    cartItems.addEventListener("click", event => {

        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const productId = button.dataset.id;

        let cart = getCart();

        const itemIndex = cart.findIndex(
            item => String(item.id) === String(productId)
        );

        if (itemIndex === -1) return;

        if (action === "increase") {
            cart[itemIndex].quantity =
                Number(cart[itemIndex].quantity || 1) + 1;
        }

        if (action === "decrease") {
            cart[itemIndex].quantity =
                Number(cart[itemIndex].quantity || 1) - 1;

            if (cart[itemIndex].quantity <= 0) {
                cart.splice(itemIndex, 1);
            }
        }

        if (action === "remove") {
            cart.splice(itemIndex, 1);
        }

        saveCart(cart);
        displayCart();
    });
}

// VERIFY PRODUCT STILL EXISTS IN FIRESTORE
async function verifyCart() {
    const cart = getCart();
    const verifiedCart = [];

    for (const item of cart) {
        if (!item.id) continue;

        try {
            const productRef = doc(db, "products", item.id);
            const productSnapshot = await getDoc(productRef);

            if (!productSnapshot.exists()) continue;

            const productData = productSnapshot.data();

            if (productData.status !== "available") continue;

            verifiedCart.push({
                ...item,
                productName: productData.productName || item.productName,
                productPrice: Number(productData.productPrice ?? item.productPrice),
                productCategory: productData.productCategory || item.productCategory,
                imageUrl: productData.imageUrl || item.imageUrl,
                sellerId: productData.sellerId || item.sellerId,
                sellerName: productData.sellerName || item.sellerName,
                sellerPhone: productData.sellerPhone || item.sellerPhone
            });

        } catch (error) {
            console.error("Product verification failed:", error);
            verifiedCart.push(item);
        }
    }

    saveCart(verifiedCart);
    displayCart();
}

// PROCEED TO CHECKOUT
if (checkoutButton) {
    checkoutButton.addEventListener("click", () => {

        const cart = getCart();

        if (cart.length === 0) {
            if (cartMessage) {
                cartMessage.textContent = "Your cart is empty.";
            }
            return;
        }

        // The checkout filename in this project was previously
        // written as chekout.html. Change this if your file differs.
        window.location.href = "chekout.html";
    });
}

// INITIALISE CART
displayCart();
verifyCart();
