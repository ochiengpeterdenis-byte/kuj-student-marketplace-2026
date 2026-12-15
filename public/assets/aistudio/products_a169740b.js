
import { db } from "./firebase-config.js";

import {
    collection,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

// Store products retrieved from Firebase
let allProducts = [];

const productGrid = document.getElementById("productGrid");
const noProducts = document.getElementById("noProducts");

// Safely display text from Firestore
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Format prices in Ugandan Shillings
function formatPrice(price) {
    return Number(price || 0).toLocaleString("en-UG");
}

// Load products from Firestore
async function loadProducts() {

    if (!productGrid) return;

    productGrid.innerHTML = `
        <p class="loading-products">Loading marketplace products...</p>
    `;

    try {
        const productsQuery = query(
            collection(db, "products"),
            where("status", "==", "available")
        );

        const snapshot = await getDocs(productsQuery);

        allProducts = snapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

        displayProducts(allProducts);

    } catch (error) {
        console.error("Error loading products:", error);

        productGrid.innerHTML = `
            <p>Unable to load products. Please refresh the page.</p>
        `;
    }
}

// Display products
function displayProducts(products) {

    if (!productGrid) return;

    if (products.length === 0) {
        productGrid.innerHTML = "";
        if (noProducts) noProducts.style.display = "block";
        return;
    }

    if (noProducts) noProducts.style.display = "none";

    productGrid.innerHTML = products.map(product => {

        const name = escapeHTML(product.productName || "Unnamed Product");
        const category = escapeHTML(product.productCategory || "Others");
        const description = escapeHTML(product.productDescription || "");
        const image = escapeHTML(product.imageUrl || "");
        const price = formatPrice(product.productPrice);

        return `
            <article class="product-card digital-product-card">

                <div class="product-image digital-product-image">
                    ${
                        image
                        ? `<img src="${image}" alt="${name}" loading="lazy">`
                        : `<span>📦</span>`
                    }
                </div>

                <div class="product-info">

                    <span class="product-category-label">
                        ${category.toUpperCase()}
                    </span>

                    <h3>${name}</h3>

                    <p>${description}</p>

                    <p class="price">UGX ${price}</p>

                    <div class="market-product-actions">

                        <a href="product-details.html?id=${encodeURIComponent(product.id)}"
                           class="market-view-button">
                            View Details →
                        </a>

                        <button type="button"
                                class="market-add-cart-button"
                                data-product-id="${escapeHTML(product.id)}">
                            + Add to Cart
                        </button>

                    </div>

                </div>

            </article>
        `;

    }).join("");

    // Attach Add to Cart events
    productGrid.querySelectorAll(".market-add-cart-button")
        .forEach(button => {

            button.addEventListener("click", () => {

                const productId = button.dataset.productId;

                const selectedProduct = allProducts.find(
                    product => product.id === productId
                );

                if (selectedProduct) {
                    addToCart(selectedProduct, button);
                }

            });

        });
}

// Add product to local shopping cart
function addToCart(product, button) {

    try {

        let cart = JSON.parse(
            localStorage.getItem("kujCart") || "[]"
        );

        const existingProduct = cart.find(
            item => item.id === product.id
        );

        if (existingProduct) {
            existingProduct.quantity += 1;
        } else {

            cart.push({
                id: product.id,
                productName: product.productName || "Unnamed Product",
                productPrice: Number(product.productPrice || 0),
                productCategory: product.productCategory || "Others",
                imageUrl: product.imageUrl || "",
                sellerId: product.sellerId || "",
                sellerName: product.sellerName || "",
                sellerPhone: product.sellerPhone || "",
                quantity: 1
            });

        }

        localStorage.setItem("kujCart", JSON.stringify(cart));

        const originalText = button.textContent;

        button.textContent = "✓ Added to Cart";
        button.disabled = true;

        setTimeout(() => {
            button.textContent = originalText;
            button.disabled = false;
        }, 1200);

    } catch (error) {
        console.error("Cart error:", error);
        alert("Unable to add this product to your cart.");
    }
}

// Search and filter products
function filterProducts() {

    const searchInput = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");

    const searchTerm = searchInput?.value.trim().toLowerCase() || "";
    const selectedCategory = categoryFilter?.value.toLowerCase() || "";

    const filteredProducts = allProducts.filter(product => {

        const name = (product.productName || "").toLowerCase();
        const category = (product.productCategory || "").toLowerCase();
        const description = (product.productDescription || "").toLowerCase();

        const matchesSearch =
            name.includes(searchTerm) ||
            category.includes(searchTerm) ||
            description.includes(searchTerm);

        const matchesCategory =
            !selectedCategory ||
            category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    displayProducts(filteredProducts);
}

// Connect search and category controls
const searchInput = document.getElementById("productSearch");
const categoryFilter = document.getElementById("categoryFilter");
const searchButton = document.getElementById("searchProductsButton");

searchInput?.addEventListener("input", filterProducts);
categoryFilter?.addEventListener("change", filterProducts);
searchButton?.addEventListener("click", filterProducts);

// Load products from Firebase
loadProducts();
