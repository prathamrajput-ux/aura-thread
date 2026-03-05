// ==========================================================================
// PRATHOMIX ENGINE - Aura Threads Storefront Logic
// ==========================================================================

import { db } from "./firebase-config.js";
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// --- 1. GLOBAL STATE & MEMORY ---
let allProducts = [];
// Cart ko LocalStorage se load karo taaki page refresh hone par items delete na hon
let cart = JSON.parse(localStorage.getItem('aura_cart')) || [];

// --- 2. FALLBACK LUXURY ASSETS (Offline/Empty State) ---
const fallbackProducts = [
    { id: 'lux1', name: "Midnight Onyx T-Shirt", price: 1299, originalPrice: 2499, category: "Men", stockStatus: "In Stock", mainImage: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80" },
    { id: 'lux2', name: "Crimson Velvet Jacket", price: 3499, originalPrice: 5999, category: "Women", stockStatus: "In Stock", mainImage: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80" },
    { id: 'lux3', name: "Aura Chronograph Edition", price: 4999, originalPrice: 8999, category: "Accessories", stockStatus: "Out of Stock", mainImage: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80" },
    { id: 'lux4', name: "Urban Street Hoodie", price: 1899, originalPrice: 2999, category: "Men", stockStatus: "In Stock", mainImage: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80" }
];

// --- 3. TOAST NOTIFICATION SYSTEM ---
window.showToast = (msg, type = "success") => {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.borderLeftColor = type === "error" ? "var(--danger)" : "var(--accent)";
    toast.innerHTML = `<strong>${type === "error" ? "⚠️" : "✨"}</strong> <span>${msg}</span>`;
    container.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = "slideIn 0.4s reverse forwards";
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

// --- 4. CART MANAGEMENT ---
function updateCartUI() {
    const btn = document.getElementById("cartBtn");
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    // Preserving the shopping bag icon from HTML
    btn.innerHTML = `🛍️ <span id="cartText">Bag (${cart.length}) - ₹${total}</span>`;
    localStorage.setItem('aura_cart', JSON.stringify(cart));
}

// --- 5. CLOUD SYNC (Fetch Data) ---
async function fetchAuraCloud() {
    console.log("⚡ Prathomix Engine Initialized.");
    updateCartUI(); // Update UI on load
    
    const grid = document.getElementById("productGrid");

    try {
        // Fetch products ordered by newest first
        const q = query(collection(db, "products"), orderBy("timestamp", "desc"));
        const snapshot = await getDocs(q);
        
        allProducts = [];
        snapshot.forEach(doc => {
            allProducts.push({ id: doc.id, ...doc.data() });
        });

        // If cloud is completely empty, use fallback data
        if(allProducts.length === 0) {
            console.log("Cloud is empty. Injecting Fallback Assets.");
            allProducts = fallbackProducts;
        }

        renderProducts(allProducts);
    } catch (error) {
        console.error("Cloud Sync Failed:", error);
        showToast("Cloud Connection Interrupted. Loading Offline Mode.", "error");
        // Inject fallback data so the site never breaks
        allProducts = fallbackProducts;
        renderProducts(allProducts);
    }
}

// --- 6. DYNAMIC RENDERING ENGINE ---
function renderProducts(productsToRender) {
    const grid = document.getElementById("productGrid");
    grid.innerHTML = ""; // Clear loader

    if (productsToRender.length === 0) {
        grid.innerHTML = `<h3 style="grid-column:1/-1; text-align:center; color: var(--text-muted); padding: 50px 0;">No items found matching your criteria.</h3>`;
        return;
    }

    productsToRender.forEach(p => {
        // Smart Discount Calculator
        let discount = 0;
        if (p.originalPrice && Number(p.originalPrice) > Number(p.price)) {
            discount = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
        }
        
        const isOutOfStock = p.stockStatus === 'Out of Stock';

        // Creating the Card based on the new CSS system
        const card = document.createElement('div');
        card.className = "card";
        card.innerHTML = `
            <div class="img-box">
                ${discount > 0 ? `<div class="badge">${discount}% OFF</div>` : ''}
                ${isOutOfStock ? `<div class="out-of-stock-overlay">SOLD OUT</div>` : ''}
                <img src="${p.mainImage}" alt="${p.name}" loading="lazy">
                ${!isOutOfStock ? `<button class="add-btn" data-id="${p.id}" data-name="${p.name}" data-price="${p.price}">Add to Bag</button>` : ''}
            </div>
            <div class="card-info">
                <p class="card-cat">${p.category || 'Exclusive'}</p>
                <h3 class="card-title">${p.name}</h3>
                <div class="price-row">
                    <span class="price">₹${p.price}</span>
                    ${discount > 0 ? `<span class="mrp">₹${p.originalPrice}</span>` : ''}
                </div>
            </div>
        `;
        grid.appendChild(card);
    });

    // Attach functionality to all newly created "Add to Bag" buttons
    document.querySelectorAll('.add-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const { id, name, price } = e.target.dataset;
            cart.push({ id, name, price: Number(price) });
            updateCartUI();
            
            // Flash gold effect on the cart button
            const cartBtn = document.getElementById("cartBtn");
            cartBtn.style.background = "var(--accent)";
            cartBtn.style.color = "white";
            setTimeout(() => {
                cartBtn.style.background = "white";
                cartBtn.style.color = "black";
            }, 300);

            showToast(`${name} added to your bag.`);
        });
    });
}

// --- 7. EVENT LISTENERS (Filters & Search) ---

// Category Filtering
document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        // Remove active class from all, add to clicked
        document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        
        const selectedCat = e.target.dataset.cat;
        
        if (selectedCat === "All") {
            renderProducts(allProducts);
        } else {
            const filtered = allProducts.filter(p => p.category === selectedCat);
            renderProducts(filtered);
        }
    });
});

// Global Search
const searchInput = document.getElementById("globalSearch");
if(searchInput) {
    searchInput.addEventListener("input", (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allProducts.filter(p => p.name.toLowerCase().includes(term));
        renderProducts(filtered);
    });
}

// --- 8. BOOT THE ENGINE ---
window.onload = fetchAuraCloud;