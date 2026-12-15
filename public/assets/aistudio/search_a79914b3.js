
function filterProducts() {
    const searchInput = document.getElementById("productSearch");
    const categoryInput = document.getElementById("categoryFilter");

    const search = searchInput.value.toLowerCase().trim();
    const category = categoryInput.value.toLowerCase();

    const products = document.querySelectorAll(".product-card");

    let visibleCount = 0;

    products.forEach(product => {
        const name = product.textContent.toLowerCase();
        const productCategory =
            (product.dataset.category || "").toLowerCase();

        const matchesSearch = name.includes(search);

        const matchesCategory =
            !category || productCategory === category;

        if (matchesSearch && matchesCategory) {
            product.style.display = "";
            visibleCount++;
        } else {
            product.style.display = "none";
        }
    });

    document.getElementById("noProducts").style.display =
        visibleCount === 0 ? "block" : "none";
}

// Read search and category values from homepage links
document.addEventListener("DOMContentLoaded", function () {
    const params = new URLSearchParams(window.location.search);

    const search = params.get("search") || "";
    const category = params.get("category") || "";

    const searchInput = document.getElementById("productSearch");
    const categoryInput = document.getElementById("categoryFilter");

    if (searchInput) searchInput.value = search;

    if (categoryInput) {
        categoryInput.value = category;
    }

    if (searchInput || categoryInput) {
        filterProducts();
    }
});
