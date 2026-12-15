
import { auth, db } from "./firebase-config.js";

import {
    collection,
    addDoc,
    serverTimestamp,
    getDocs,
    query,
    where,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";


/* =========================================
   SHARED SETTINGS
========================================= */

const CART_KEY = "kujCart";

const checkoutForm = document.getElementById("checkoutForm");
const checkoutSummary = document.getElementById("checkoutSummary");
const checkoutMessage = document.getElementById("checkoutMessage");

const buyerNameInput = document.getElementById("buyerName");
const buyerPhoneInput = document.getElementById("buyerPhone");
const deliveryLocationInput = document.getElementById("deliveryLocation");
const paymentMethodInput = document.getElementById("paymentMethod");

// Orders page elements
const ordersList = document.getElementById("ordersList");
const orderSearch = document.getElementById("orderSearch");
const orderStatusFilter = document.getElementById("orderStatusFilter");
const orderDateFilter = document.getElementById("orderDateFilter");

let allOrders = [];


/* =========================================
   GENERAL FUNCTIONS
========================================= */

function getCart() {
    try {
        const cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
        return Array.isArray(cart) ? cart : [];
    } catch (error) {
        console.error("Cart reading error:", error);
        return [];
    }
}


function formatUGX(amount) {
    return Number(amount || 0).toLocaleString("en-UG");
}


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


function calculateTotal(cart) {
    return cart.reduce((total, item) => {
        return total +
            Number(item.productPrice || 0) *
            Math.max(1, Number(item.quantity || 1));
    }, 0);
}


function getOrderDate(order) {
    if (order.createdAt?.toDate) {
        return order.createdAt.toDate();
    }

    if (order.createdAt instanceof Date) {
        return order.createdAt;
    }

    return null;
}


function formatDate(order) {
    const date = getOrderDate(order);

    if (!date) return "Date unavailable";

    return date.toLocaleString("en-UG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


function showMessage(message, type = "success") {
    if (!checkoutMessage) return;

    checkoutMessage.textContent = message;

    checkoutMessage.style.color =
        type === "error" ? "#c43d3d" : "#087b3e";
}


/* =========================================
   CHECKOUT SUMMARY
========================================= */

function displayCheckoutSummary() {
    if (!checkoutSummary) return;

    const cart = getCart();

    if (cart.length === 0) {
        checkoutSummary.innerHTML = `
            <p>Your shopping cart is empty.</p>
            <a href="products.html">Explore Products</a>
        `;
        return;
    }

    const total = calculateTotal(cart);

    const itemsHTML = cart.map(item => `
        <div class="checkout-summary-item"
             style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #e5eee7;">

            <div>
                <strong>${escapeHTML(item.productName)}</strong>

                <p style="margin:5px 0;color:#718078;font-size:13px;">
                    Quantity: ${Math.max(1, Number(item.quantity || 1))}
                </p>
            </div>

            <strong>
                UGX ${formatUGX(
                    Number(item.productPrice || 0) *
                    Math.max(1, Number(item.quantity || 1))
                )}
            </strong>

        </div>
    `).join("");

    checkoutSummary.innerHTML = `
        ${itemsHTML}

        <div style="display:flex;justify-content:space-between;gap:10px;padding-top:18px;">
            <strong>Grand Total</strong>

            <strong style="color:#087b3e;">
                UGX ${formatUGX(total)}
            </strong>
        </div>
    `;
}


/* =========================================
   PLACE ORDER - CHECKOUT PAGE
========================================= */

displayCheckoutSummary();

if (checkoutForm) {

    checkoutForm.addEventListener("submit", async event => {

        event.preventDefault();

        if (checkoutForm.dataset.submitting === "true") return;

        const buyer = auth.currentUser;

        if (!buyer) {
            showMessage(
                "Please log in before placing your order.",
                "error"
            );
            return;
        }

        const buyerName = buyerNameInput?.value.trim() || "";
        const buyerPhone = buyerPhoneInput?.value.trim() || "";
        const deliveryLocation =
            deliveryLocationInput?.value.trim() || "";
        const paymentMethod = paymentMethodInput?.value || "";

        if (!buyerName || !buyerPhone ||
            !deliveryLocation || !paymentMethod) {

            showMessage(
                "Please complete all checkout fields.",
                "error"
            );
            return;
        }

        if (!/^[0-9+\s()-]{7,20}$/.test(buyerPhone)) {
            showMessage(
                "Please enter a valid phone number.",
                "error"
            );
            return;
        }

        const cart = getCart();

        if (cart.length === 0) {
            showMessage(
                "Your cart is empty. Please add products first.",
                "error"
            );
            return;
        }

        const invalidProduct = cart.some(item =>
            !item.id ||
            !item.productName ||
            !Number.isFinite(Number(item.productPrice)) ||
            Number(item.productPrice) < 0 ||
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1
        );

        if (invalidProduct) {
            showMessage(
                "Some cart items have invalid information. Please review your cart.",
                "error"
            );
            return;
        }

        const totalAmount = calculateTotal(cart);

        const orderItems = cart.map(item => ({
            productId: item.id,
            productName: item.productName,
            productPrice: Number(item.productPrice),
            quantity: Number(item.quantity),
            imageUrl: item.imageUrl || "",
            sellerId: item.sellerId || "",
            sellerName: item.sellerName || "",
            sellerPhone: item.sellerPhone || ""
        }));

        const orderData = {
            buyerId: buyer.uid,
            buyerEmail: buyer.email || "",
            buyerName,
            buyerPhone,
            deliveryLocation,
            paymentMethod,
            items: orderItems,
            totalAmount,
            currency: "UGX",
            orderStatus: "Pending",
            paymentStatus: "Pending",
            cancellationRequested: false,
            createdAt: serverTimestamp()
        };

        const submitButton =
            checkoutForm.querySelector('button[type="submit"]') ||
            document.querySelector(".checkout-place-button");

        checkoutForm.dataset.submitting = "true";

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Placing Order...";
        }

        showMessage("Submitting your order...");

        try {

            const orderReference = await addDoc(
                collection(db, "orders"),
                orderData
            );

            localStorage.removeItem(CART_KEY);

            displayCheckoutSummary();

            showMessage(
                `Order placed successfully! Reference: ${orderReference.id}`
            );

            checkoutForm.reset();

        } catch (error) {

            console.error("Order submission failed:", error);

            showMessage(
                "Unable to place your order. Please try again. " +
                error.message,
                "error"
            );

        } finally {

            checkoutForm.dataset.submitting = "false";

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML =
                    'Place Order <span>→</span>';
            }
        }
    });
}


/* =========================================
   ORDER STATUS
========================================= */

function normalizeStatus(status) {
    return String(status || "Pending").trim().toLowerCase();
}


function getStatusClass(status) {
    const normalized = normalizeStatus(status);

    const classes = {
        pending: "status-pending",
        confirmed: "status-confirmed",
        processing: "status-processing",
        ready: "status-ready",
        "ready for collection": "status-ready",
        "ready for delivery": "status-ready",
        completed: "status-completed",
        delivered: "status-completed",
        cancelled: "status-cancelled"
    };

    return classes[normalized] || "status-pending";
}


function getTrackingIndex(status) {
    const normalized = normalizeStatus(status);

    if (normalized === "cancelled") return -1;

    if (normalized === "pending") return 0;

    if (normalized === "confirmed") return 1;

    if (normalized === "processing") return 2;

    if (
        normalized === "ready" ||
        normalized === "ready for collection" ||
        normalized === "ready for delivery"
    ) return 3;

    if (
        normalized === "completed" ||
        normalized === "delivered"
    ) return 4;

    return 0;
}


function createTrackingTimeline(status) {

    if (normalizeStatus(status) === "cancelled") {
        return `
            <p style="color:#b04444;font-size:13px;">
                This order has been cancelled.
            </p>
        `;
    }

    const steps = [
        "Pending",
        "Confirmed",
        "Processing",
        "Ready",
        "Completed"
    ];

    const activeIndex = getTrackingIndex(status);

    return `
        <div class="order-tracking">

            ${steps.map((step, index) => `
                <div class="order-tracking-step
                    ${index <= activeIndex ? "active" : ""}">

                    <div class="order-tracking-line"></div>

                    ${step}

                </div>
            `).join("")}

        </div>
    `;
}


/* =========================================
   ORDER STATISTICS
========================================= */

function updateOrderStatistics(orders) {

    const total = orders.length;

    const pending = orders.filter(order =>
        normalizeStatus(order.orderStatus) === "pending"
    ).length;

    const processing = orders.filter(order =>
        ["confirmed", "processing"].includes(
            normalizeStatus(order.orderStatus)
        )
    ).length;

    const completed = orders.filter(order =>
        ["completed", "delivered"].includes(
            normalizeStatus(order.orderStatus)
        )
    ).length;

    const spending = orders.reduce((sum, order) => {
        return sum + Number(order.totalAmount || 0);
    }, 0);

    const totalOrdersElement =
        document.getElementById("totalOrders");

    const pendingOrdersElement =
        document.getElementById("pendingOrders");

    const processingOrdersElement =
        document.getElementById("processingOrders");

    const completedOrdersElement =
        document.getElementById("completedOrders");

    const totalSpendingElement =
        document.getElementById("totalSpending");

    if (totalOrdersElement)
        totalOrdersElement.textContent = total;

    if (pendingOrdersElement)
        pendingOrdersElement.textContent = pending;

    if (processingOrdersElement)
        processingOrdersElement.textContent = processing;

    if (completedOrdersElement)
        completedOrdersElement.textContent = completed;

    if (totalSpendingElement)
        totalSpendingElement.textContent = "UGX " + formatUGX(spending);
}


/* =========================================
   LOAD ORDERS FROM FIRESTORE
========================================= */

async function loadStudentOrders(user) {

    if (!ordersList) return;

    ordersList.innerHTML = `
        <div class="orders-loading">
            <span class="orders-spinner"></span>
            <p>Loading your orders...</p>
        </div>
    `;

    try {

        const ordersQuery = query(
            collection(db, "orders"),
            where("buyerId", "==", user.uid)
        );

        const snapshot = await getDocs(ordersQuery);

        allOrders = snapshot.docs.map(orderDocument => ({
            id: orderDocument.id,
            ...orderDocument.data()
        }));

        // Sort newest orders first
        allOrders.sort((a, b) => {
            const dateA = getOrderDate(a)?.getTime() || 0;
            const dateB = getOrderDate(b)?.getTime() || 0;

            return dateB - dateA;
        });

        updateOrderStatistics(allOrders);

        displayOrders(allOrders);

    } catch (error) {

        console.error("Unable to load orders:", error);

        ordersList.innerHTML = `
            <div class="orders-empty">
                <div class="orders-empty-icon">⚠️</div>
                <h3>Unable to load your orders</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}


/* =========================================
   DISPLAY ORDER CARDS
========================================= */

function displayOrders(orders) {

    if (!ordersList) return;

    if (orders.length === 0) {

        ordersList.innerHTML = `
            <div class="orders-empty">
                <div class="orders-empty-icon">🛍️</div>

                <h3>No orders found</h3>

                <p>
                    Your purchases will appear here after
                    you place an order.
                </p>

                <a href="products.html"
                   class="order-action-button">
                    Explore Products
                </a>
            </div>
        `;

        return;
    }

    ordersList.innerHTML = orders.map(order => {

        const status = order.orderStatus || "Pending";

        const statusClass = getStatusClass(status);

        const items = Array.isArray(order.items)
            ? order.items
            : [];

        const productsHTML = items.map(item => `
            <div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #edf1ed;">

                <span>
                    ${escapeHTML(item.productName)}
                    × ${Number(item.quantity || 1)}
                </span>

                <strong>
                    UGX ${formatUGX(
                        Number(item.productPrice || 0) *
                        Number(item.quantity || 1)
                    )}
                </strong>

            </div>
        `).join("");

        const cancellationRequested =
            order.cancellationRequested === true;

        const eligibleForCancellation = [
            "pending",
            "confirmed"
        ].includes(normalizeStatus(status)) &&
            !cancellationRequested;

        const sellerPhone = items.find(item =>
            item.sellerPhone
        )?.sellerPhone || "";

        const safePhone = sellerPhone.replace(/\D/g, "");

        const whatsappLink = safePhone
            ? `https://wa.me/${safePhone}?text=${encodeURIComponent(
                "Hello, I am following up on order " + order.id
            )}`
            : "";

        return `

            <article class="order-item-card"
                     data-order-id="${escapeHTML(order.id)}">

                <div class="order-item-heading">

                    <div>
                        <span class="orders-card-label">
                            ORDER REFERENCE
                        </span>

                        <h3>${escapeHTML(order.id)}</h3>
                    </div>

                    <span class="order-status ${statusClass}">
                        ${escapeHTML(status)}
                    </span>

                </div>


                <p class="order-item-meta">
                    Placed on: ${escapeHTML(formatDate(order))}
                </p>


                <div style="margin-top:15px;">
                    <strong style="color:#17472b;font-size:13px;">
                        Purchased Products
                    </strong>

                    ${productsHTML}
                </div>


                ${createTrackingTimeline(status)}


                <div class="order-item-total">
                    Total: UGX ${formatUGX(order.totalAmount)}
                </div>


                <div class="order-item-meta">
                    Payment method:
                    ${escapeHTML(order.paymentMethod || "Not specified")}
                    <br>

                    Payment status:
                    ${escapeHTML(order.paymentStatus || "Pending")}
                    <br>

                    Delivery:
                    ${escapeHTML(order.deliveryLocation || "Not specified")}
                </div>


                ${cancellationRequested ? `
                    <p style="color:#a56a13;font-size:12px;">
                        Cancellation request submitted. Awaiting seller review.
                    </p>
                ` : ""}


                ${order.issueReported ? `
                    <p style="color:#a56a13;font-size:12px;">
                        Problem report submitted.
                    </p>
                ` : ""}


                <div class="order-item-actions">

                    <button
                        class="order-action-button"
                        data-action="print"
                        data-id="${escapeHTML(order.id)}">
                        🖨️ Print Receipt
                    </button>

                    ${whatsappLink ? `
                        <a class="order-action-button"
                           href="${whatsappLink}"
                           target="_blank"
                           rel="noopener noreferrer">
                            💬 Contact Seller
                        </a>
                    ` : ""}

                    ${eligibleForCancellation ? `
                        <button
                            class="order-action-button order-action-danger"
                            data-action="cancel"
                            data-id="${escapeHTML(order.id)}">
                            Cancel Request
                        </button>
                    ` : ""}

                    <button
                        class="order-action-button"
                        data-action="report"
                        data-id="${escapeHTML(order.id)}">
                        ⚑ Report Problem
                    </button>

                </div>

            </article>

        `;

    }).join("");
}


/* =========================================
   SEARCH AND FILTER ORDERS
========================================= */

function filterOrders() {

    const searchTerm =
        orderSearch?.value.trim().toLowerCase() || "";

    const selectedStatus =
        orderStatusFilter?.value || "all";

    const selectedDate =
        orderDateFilter?.value || "";

    const filteredOrders = allOrders.filter(order => {

        const items = Array.isArray(order.items)
            ? order.items
            : [];

        const productNames = items.map(item =>
            item.productName || ""
        ).join(" ").toLowerCase();

        const matchesSearch =
            order.id.toLowerCase().includes(searchTerm) ||
            productNames.includes(searchTerm);

        const status = normalizeStatus(order.orderStatus);

        const matchesStatus =
            selectedStatus === "all" ||
            status === selectedStatus;

        const orderDate = getOrderDate(order);

        const dateString = orderDate
            ? [
                orderDate.getFullYear(),
                String(orderDate.getMonth() + 1).padStart(2, "0"),
                String(orderDate.getDate()).padStart(2, "0")
            ].join("-")
            : "";

        const matchesDate =
            !selectedDate || dateString === selectedDate;

        return matchesSearch && matchesStatus && matchesDate;
    });

    displayOrders(filteredOrders);
}


orderSearch?.addEventListener("input", filterOrders);

orderStatusFilter?.addEventListener("change", filterOrders);

orderDateFilter?.addEventListener("change", filterOrders);


/* =========================================
   PRINT INDIVIDUAL ORDER RECEIPT
========================================= */

function printOrder(orderId) {

    const order = allOrders.find(item => item.id === orderId);

    if (!order) {
        alert("Order could not be found.");
        return;
    }

    const printWindow = window.open(
        "",
        "_blank",
        "width=900,height=750"
    );

    if (!printWindow) {
        alert("Please allow pop-ups to print your receipt.");
        return;
    }

    const items = Array.isArray(order.items)
        ? order.items
        : [];

    const itemsHTML = items.map(item => `
        <tr>
            <td>${escapeHTML(item.productName)}</td>
            <td>${Number(item.quantity || 1)}</td>
            <td>UGX ${formatUGX(item.productPrice)}</td>
            <td>
                UGX ${formatUGX(
                    Number(item.productPrice || 0) *
                    Number(item.quantity || 1)
                )}
            </td>
        </tr>
    `).join("");

    const sellersHTML = items.map(item => `
        <p>
            <strong>${escapeHTML(item.productName)}:</strong>
            ${escapeHTML(item.sellerName || "Not specified")}
            ${item.sellerPhone
                ? " - " + escapeHTML(item.sellerPhone)
                : ""}
        </p>
    `).join("");

    const receiptHTML = `

        <!DOCTYPE html>
        <html>
        <head>

            <title>KUJ Order Receipt</title>

            <meta charset="UTF-8">

            <style>

                body {
                    font-family: Arial, sans-serif;
                    color: #26352b;
                    margin: 35px;
                    line-height: 1.5;
                }

                .receipt-header {
                    text-align: center;
                    border-bottom: 3px solid #176b3a;
                    padding-bottom: 20px;
                }

                .receipt-header img {
                    width: 85px;
                    height: 85px;
                    object-fit: contain;
                }

                .receipt-header h1 {
                    color: #176b3a;
                    margin: 8px 0;
                }

                .receipt-subtitle {
                    color: #6d7c71;
                    font-size: 13px;
                }

                .receipt-section {
                    margin-top: 25px;
                }

                .receipt-section h3 {
                    color: #176b3a;
                    border-bottom: 1px solid #ddd;
                    padding-bottom: 8px;
                }

                .receipt-details {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 10px;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 15px;
                }

                th, td {
                    padding: 11px;
                    border: 1px solid #ddd;
                    text-align: left;
                    font-size: 12px;
                }

                th {
                    background: #eaf4ed;
                    color: #176b3a;
                }

                .receipt-total {
                    text-align: right;
                    font-size: 21px;
                    color: #176b3a;
                    font-weight: bold;
                    margin-top: 20px;
                }

                .receipt-footer {
                    text-align: center;
                    border-top: 1px solid #ddd;
                    margin-top: 40px;
                    padding-top: 15px;
                    font-size: 12px;
                }

                .payment-note {
                    padding: 12px;
                    background: #f3f7f3;
                    border-radius: 8px;
                    font-size: 13px;
                }

                @media print {
                    body {
                        margin: 15mm;
                    }
                }

            </style>

        </head>

        <body>

            <div class="receipt-header">

                <img src="./images/ku-logo.webp"
                     alt="Kampala University Logo">

                <h1>KAMPALA UNIVERSITY</h1>

                <h2>KUJ STUDENT MARKETPLACE</h2>

                <p class="receipt-subtitle">
                    ORDER RECEIPT
                </p>

            </div>


            <div class="receipt-section">

                <h3>Order Information</h3>

                <div class="receipt-details">

                    <p>
                        <strong>Order Reference:</strong><br>
                        ${escapeHTML(order.id)}
                    </p>

                    <p>
                        <strong>Order Date:</strong><br>
                        ${escapeHTML(formatDate(order))}
                    </p>

                    <p>
                        <strong>Buyer:</strong><br>
                        ${escapeHTML(order.buyerName)}
                    </p>

                    <p>
                        <strong>Phone:</strong><br>
                        ${escapeHTML(order.buyerPhone)}
                    </p>

                    <p>
                        <strong>Email:</strong><br>
                        ${escapeHTML(order.buyerEmail)}
                    </p>

                    <p>
                        <strong>Order Status:</strong><br>
                        ${escapeHTML(order.orderStatus)}
                    </p>

                </div>

            </div>


            <div class="receipt-section">

                <h3>Purchased Products</h3>

                <table>

                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Unit Price</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${itemsHTML}
                    </tbody>

                </table>

                <div class="receipt-total">
                    TOTAL: UGX ${formatUGX(order.totalAmount)}
                </div>

            </div>


            <div class="receipt-section">

                <h3>Delivery and Payment</h3>

                <p>
                    <strong>Delivery Location:</strong>
                    ${escapeHTML(order.deliveryLocation)}
                </p>

                <p>
                    <strong>Payment Method:</strong>
                    ${escapeHTML(order.paymentMethod)}
                </p>

                <div class="payment-note">
                    <strong>Payment Status:</strong>
                    ${escapeHTML(order.paymentStatus || "Pending")}
                    <br>

                    This receipt records the order details.
                    It does not independently confirm payment.
                </div>

            </div>


            <div class="receipt-section">

                <h3>Seller Information</h3>

                ${sellersHTML}

            </div>


            <div class="receipt-footer">

                <strong>Thank you for shopping with KUJ Marketplace!</strong>

                <p>
                    Kampala University Jinja Student Marketplace
                </p>

                <p>
                    Keep this receipt for your records.
                </p>

            </div>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>

        </body>
        </html>

    `;

    printWindow.document.open();
    printWindow.document.write(receiptHTML);
    printWindow.document.close();
}


/* =========================================
   CANCEL ORDER REQUEST
========================================= */

async function requestCancellation(orderId) {

    const order = allOrders.find(item => item.id === orderId);

    if (!order) return;

    const status = normalizeStatus(order.orderStatus);

    if (!["pending", "confirmed"].includes(status)) {
        alert("This order is no longer eligible for cancellation.");
        return;
    }

    if (order.cancellationRequested) {
        alert("A cancellation request has already been submitted.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to request cancellation of this order?"
    );

    if (!confirmed) return;

    try {

        await updateDoc(
            doc(db, "orders", orderId),
            {
                cancellationRequested: true,
                cancellationRequestedAt: serverTimestamp()
            }
        );

        alert("Your cancellation request has been submitted.");

        await loadStudentOrders(auth.currentUser);

    } catch (error) {

        console.error("Cancellation request error:", error);

        alert("Unable to submit your cancellation request: " + error.message);
    }
}


/* =========================================
   REPORT ORDER PROBLEM
========================================= */

async function reportOrderProblem(orderId) {

    const order = allOrders.find(item => item.id === orderId);

    if (!order) return;

    const description = prompt(
        "Describe the problem with this order:"
    );

    if (!description || !description.trim()) return;

    try {

        await updateDoc(
            doc(db, "orders", orderId),
            {
                issueReported: true,
                issueDescription: description.trim(),
                issueReportedAt: serverTimestamp()
            }
        );

        alert(
            "Your problem report has been recorded."
        );

        await loadStudentOrders(auth.currentUser);

    } catch (error) {

        console.error("Problem report error:", error);

        alert("Unable to report the problem: " + error.message);
    }
}


/* =========================================
   ORDER ACTION BUTTONS
========================================= */

if (ordersList) {

    ordersList.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const orderId = button.dataset.id;

        if (action === "print") {
            printOrder(orderId);
        }

        if (action === "cancel") {
            requestCancellation(orderId);
        }

        if (action === "report") {
            reportOrderProblem(orderId);
        }

    });
}


/* =========================================
   FIREBASE AUTHENTICATION
========================================= */

if (ordersList) {

    onAuthStateChanged(auth, user => {

        if (!user) {

            allOrders = [];

            updateOrderStatistics([]);

            ordersList.innerHTML = `
                <div class="orders-empty">

                    <div class="orders-empty-icon">🔐</div>

                    <h3>Login required</h3>

                    <p>
                        Please log in to view your marketplace orders.
                    </p>

                    <a href="login.html"
                       class="order-action-button">
                        Login to Continue
                    </a>

                </div>
            `;

            return;
        }

        loadStudentOrders(user);

    });
}
