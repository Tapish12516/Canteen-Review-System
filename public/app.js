// ========== CANTEEN CONSTANTS ==========
const CANTEENS = [
    { id: "canteen_main", name: "Yadav Canteen", icon: "🍛", location: "Near Main Gate" },
    { id: "canteen_north", name: "Campus Café", icon: "☕", location: "North Block" },
    { id: "canteen_south", name: "Night Canteen", icon: "🌙", location: "South Hostel Area" },
    { id: "canteen_lib", name: "Snackers", icon: "🍿", location: "Near Library" },
];

const CATEGORY_EMOJI = {
    beverages: "☕", paratha: "🫓", snacks: "🍟", maggi: "🍜",
    sandwich: "🥪", meals: "🍛"
};

const TOPIC_LABELS = {
    food_quality: "Food Quality", hygiene: "Hygiene", service: "Service Speed",
    pricing: "Pricing", variety: "Menu Variety", other: "Other"
};

// ========== API CLIENT ==========
class ApiClient {
    constructor() {
        this.baseUrl = '/api';
        this.token = localStorage.getItem('canteen_token') || null;
    }

    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('canteen_token', token);
        } else {
            localStorage.removeItem('canteen_token');
        }
    }

    async request(path, options = {}) {
        const headers = { 'Content-Type': 'application/json' };
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        try {
            const res = await fetch(`${this.baseUrl}${path}`, {
                ...options,
                headers: { ...headers, ...(options.headers || {}) }
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Request failed');
            }
            return data;
        } catch (err) {
            if (err.message === 'Failed to fetch') {
                throw new Error('Unable to connect to server');
            }
            throw err;
        }
    }

    // Auth
    async signup(name, email, password, rollNo) {
        return this.request('/auth/signup', {
            method: 'POST',
            body: JSON.stringify({ name, email, password, rollNo })
        });
    }

    async login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }

    async getMe() {
        return this.request('/auth/me');
    }

    // Items
    async getAllItems() {
        return this.request('/items');
    }

    async getItems(canteenId) {
        return this.request(`/items/${canteenId}`);
    }

    async addItem(canteenId, data) {
        return this.request(`/items/${canteenId}`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateItem(id, data) {
        return this.request(`/items/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async deleteItem(id) {
        return this.request(`/items/${id}`, { method: 'DELETE' });
    }

    // Reviews
    async getReviews(canteenId, itemId) {
        return this.request(`/reviews/${canteenId}/${itemId}`);
    }

    async getAvgRating(canteenId, itemId) {
        return this.request(`/reviews/${canteenId}/${itemId}/avg`);
    }

    async addReview(canteenId, data) {
        return this.request(`/reviews/${canteenId}`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getReviewCount() {
        return this.request('/reviews/count');
    }

    // Wishlists
    async getWishlist() {
        return this.request('/wishlists');
    }

    async toggleWishlist(itemId, canteenId) {
        return this.request('/wishlists/toggle', {
            method: 'POST',
            body: JSON.stringify({ itemId, canteenId })
        });
    }

    async checkWishlist(itemId, canteenId) {
        return this.request(`/wishlists/check/${itemId}/${canteenId}`);
    }

    // Feedback
    async getFeedback() {
        return this.request('/feedback');
    }

    async addFeedback(data) {
        return this.request('/feedback', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getFeedbackCount() {
        return this.request('/feedback/count');
    }

    // Stats
    async getStats() {
        return this.request('/stats');
    }
}

// ========== APP ==========
class CanteenApp {
    constructor() {
        this.api = new ApiClient();
        this.currentUser = null;
        this.isAdmin = false;
        this.activeCanteen = CANTEENS[0].id;
        this.activeCategory = "all";
        this.currentPage = "menu";
        this.currentItemId = null;
        this.editingItemId = null;
        this.selectedRating = 0;
        this.feedbackRating = 0;

        this.cacheDOM();
        this.bindEvents();
        this.initAuth();
        this.route();
    }

    // ===== INIT AUTH =====
    async initAuth() {
        if (this.api.token) {
            try {
                const data = await this.api.getMe();
                this.currentUser = data.user;
                this.isAdmin = data.user.isAdmin;
                this.updateNavAuthState();
            } catch {
                this.api.setToken(null);
                this.currentUser = null;
                this.isAdmin = false;
            }
        }
    }

    updateNavAuthState() {
        if (this.currentUser) {
            this.navPortalText.textContent = this.currentUser.name.split(' ')[0];
        } else {
            this.navPortalText.textContent = "Login";
        }
    }

    // ===== DOM CACHING =====
    cacheDOM() {
        // Pages
        this.pageMenu = document.getElementById("page-menu");
        this.pageDetail = document.getElementById("page-detail");
        this.pageAdmin = document.getElementById("page-admin");
        this.pageCompare = document.getElementById("page-compare");
        this.pagePortal = document.getElementById("page-portal");

        // Nav
        this.navCompare = document.getElementById("nav-compare");
        this.navPortal = document.getElementById("nav-portal");
        this.navPortalText = document.getElementById("nav-portal-text");
        this.navAdmin = document.getElementById("nav-admin");

        // Compare Page
        this.compareGrid = document.getElementById("compare-grid");
        this.compareEmpty = document.getElementById("compare-empty");
        this.compareSearch = document.getElementById("compare-search");

        // Hero
        this.heroSection = document.getElementById("hero-section");
        this.heroParticles = document.getElementById("hero-particles");

        // Menu
        this.canteenSelector = document.getElementById("canteen-selector");
        this.foodGrid = document.getElementById("food-grid");
        this.searchInput = document.getElementById("search-input");
        this.emptyState = document.getElementById("empty-state");

        // Detail
        this.detailName = document.getElementById("detail-name");
        this.detailPrice = document.getElementById("detail-price");
        this.detailCategory = document.getElementById("detail-category");
        this.detailDescription = document.getElementById("detail-description");
        this.detailRating = document.getElementById("detail-rating");
        this.detailCanteenBadge = document.getElementById("detail-canteen-badge");
        this.detailWishlistBtn = document.getElementById("detail-wishlist-btn");
        this.reviewCount = document.getElementById("review-count");
        this.reviewList = document.getElementById("review-list");
        this.reviewForm = document.getElementById("review-form");
        this.reviewerName = document.getElementById("reviewer-name");
        this.reviewComment = document.getElementById("review-comment");

        // User Portal
        this.userLoginCard = document.getElementById("user-login-card");
        this.userSignupCard = document.getElementById("user-signup-card");
        this.userDashboard = document.getElementById("user-dashboard");
        this.userLoginForm = document.getElementById("user-login-form");
        this.userSignupForm = document.getElementById("user-signup-form");
        this.userLoginError = document.getElementById("user-login-error");
        this.signupError = document.getElementById("signup-error");
        this.userGreetingName = document.getElementById("user-greeting-name");
        this.userEmailDisplay = document.getElementById("user-email-display");
        this.wishlistGrid = document.getElementById("wishlist-grid");
        this.wishlistEmpty = document.getElementById("wishlist-empty");
        this.feedbackForm = document.getElementById("feedback-form");
        this.userFeedbackList = document.getElementById("user-feedback-list");

        // Admin
        this.adminLoginCard = document.getElementById("admin-login-card");
        this.adminDashboard = document.getElementById("admin-dashboard");
        this.adminLoginForm = document.getElementById("admin-login-form");
        this.loginError = document.getElementById("login-error");
        this.adminTableBody = document.getElementById("admin-table-body");
        this.adminFeedbackList = document.getElementById("admin-feedback-list");
        this.adminFeedbackEmpty = document.getElementById("admin-feedback-empty");
        this.statItems = document.getElementById("stat-items");
        this.statReviews = document.getElementById("stat-reviews");
        this.statCategories = document.getElementById("stat-categories");
        this.statFeedback = document.getElementById("stat-feedback");

        // Modals
        this.itemModal = document.getElementById("item-modal");
        this.itemForm = document.getElementById("item-form");
        this.modalTitle = document.getElementById("modal-title");
        this.itemNameInput = document.getElementById("item-name");
        this.itemCategoryInput = document.getElementById("item-category");
        this.itemPriceInput = document.getElementById("item-price");
        this.itemDescriptionInput = document.getElementById("item-description");
        this.itemEditId = document.getElementById("item-edit-id");
        this.deleteModal = document.getElementById("delete-modal");
        this.deleteItemName = document.getElementById("delete-item-name");
        this.deleteItemId = document.getElementById("delete-item-id");
        this.deleteConfirmBtn = document.getElementById("delete-confirm-btn");
        this.deleteCancelBtn = document.getElementById("delete-cancel-btn");

        // Toast
        this.toastContainer = document.getElementById("toast-container");
    }

    // ===== EVENT BINDINGS =====
    bindEvents() {
        // Navigation
        window.addEventListener("hashchange", () => this.route());
        document.getElementById("hero-explore-btn").addEventListener("click", (e) => {
            e.preventDefault();
            window.location.hash = "#menu";
        });

        // Back button
        document.getElementById("back-to-menu").addEventListener("click", () => {
            window.location.hash = "#menu";
        });

        // Search
        this.searchInput.addEventListener("input", () => {
            if (this.currentPage === "menu") this.renderMenu();
        });

        // Compare search
        this.compareSearch.addEventListener("input", () => {
            if (this.currentPage === "compare") this.renderCompare();
        });

        // Category filters
        document.getElementById("category-filters").addEventListener("click", (e) => {
            if (e.target.classList.contains("cat-btn")) {
                document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
                e.target.classList.add("active");
                this.activeCategory = e.target.dataset.category;
                this.renderMenu();
            }
        });

        // Food grid click
        this.foodGrid.addEventListener("click", (e) => {
            const card = e.target.closest(".food-card");
            if (card) {
                this.currentItemId = parseInt(card.dataset.id);
                window.location.hash = "#detail";
            }
        });

        // Review form
        this.reviewForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.submitReview();
        });

        // Star rating
        document.getElementById("star-rating-input").addEventListener("click", (e) => {
            if (e.target.classList.contains("star-input")) {
                this.selectedRating = parseInt(e.target.dataset.value);
                this.updateStarDisplay("star-rating-input", this.selectedRating);
            }
        });

        // Wishlist on detail
        this.detailWishlistBtn.addEventListener("click", () => this.toggleDetailWishlist());

        // User login
        this.userLoginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.handleUserLogin();
        });

        // User signup
        this.userSignupForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.handleUserSignup();
        });

        // Show signup/login toggle
        document.getElementById("show-signup-btn").addEventListener("click", (e) => {
            e.preventDefault();
            this.userLoginCard.style.display = "none";
            this.userSignupCard.style.display = "block";
        });
        document.getElementById("show-login-btn").addEventListener("click", (e) => {
            e.preventDefault();
            this.userSignupCard.style.display = "none";
            this.userLoginCard.style.display = "block";
        });

        // User logout
        document.getElementById("user-logout-btn").addEventListener("click", () => this.handleUserLogout());

        // Portal tabs
        document.querySelectorAll("[data-tab]").forEach(btn => {
            btn.addEventListener("click", () => {
                document.querySelectorAll("[data-tab]").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                document.querySelectorAll(".portal-tab-content").forEach(c => c.style.display = "none");
                document.getElementById(`tab-content-${btn.dataset.tab}`).style.display = "block";
            });
        });

        // Feedback form
        this.feedbackForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.submitFeedback();
        });

        // Feedback star rating
        document.getElementById("feedback-star-input").addEventListener("click", (e) => {
            if (e.target.classList.contains("star-input")) {
                this.feedbackRating = parseInt(e.target.dataset.value);
                this.updateStarDisplay("feedback-star-input", this.feedbackRating);
            }
        });

        // Admin login
        this.adminLoginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.handleAdminLogin();
        });

        // Admin logout
        document.getElementById("admin-logout-btn").addEventListener("click", () => this.handleAdminLogout());

        // Admin tabs
        document.querySelectorAll("[data-admintab]").forEach(btn => {
            btn.addEventListener("click", () => {
                document.querySelectorAll("[data-admintab]").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                document.querySelectorAll(".admin-tab-content").forEach(c => c.style.display = "none");
                document.getElementById(`admin-content-${btn.dataset.admintab}`).style.display = "block";
            });
        });

        // Add item
        document.getElementById("add-item-btn").addEventListener("click", () => this.openItemModal());

        // Item form submit
        this.itemForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.saveItem();
        });

        // Delete modal
        this.deleteConfirmBtn.addEventListener("click", () => this.confirmDelete());
        this.deleteCancelBtn.addEventListener("click", () => this.closeDeleteModal());

        // Modal close buttons
        document.getElementById("modal-close-btn").addEventListener("click", () => this.closeItemModal());
        document.getElementById("modal-cancel-btn").addEventListener("click", () => this.closeItemModal());
        document.getElementById("delete-modal-close").addEventListener("click", () => this.closeDeleteModal());

        // Create hero particles
        this.createParticles();
    }

    // ===== ROUTER =====
    route() {
        const hash = window.location.hash.replace("#", "") || "menu";
        this.currentPage = hash;

        // Hide all pages
        document.querySelectorAll(".page").forEach(p => p.style.display = "none");
        this.heroSection.style.display = "none";

        // Remove active from all nav
        document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));

        switch (hash) {
            case "menu":
                this.pageMenu.style.display = "block";
                this.heroSection.style.display = "block";
                document.getElementById("nav-menu").classList.add("active");
                this.renderCanteenSelector();
                this.renderMenu();
                break;
            case "detail":
                this.pageDetail.style.display = "block";
                this.renderDetail();
                break;
            case "compare":
                this.pageCompare.style.display = "block";
                this.navCompare.classList.add("active");
                this.renderCompare();
                break;
            case "portal":
                this.pagePortal.style.display = "block";
                this.navPortal.classList.add("active");
                this.renderPortal();
                break;
            case "admin":
                this.pageAdmin.style.display = "block";
                this.navAdmin.classList.add("active");
                this.renderAdmin();
                break;
            default:
                this.pageMenu.style.display = "block";
                this.heroSection.style.display = "block";
        }

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // ===== PARTICLES =====
    createParticles() {
        const foodEmojis = ["🍕", "🍔", "🌮", "🍜", "🍰", "☕", "🥤", "🍟", "🧁", "🥪"];
        for (let i = 0; i < 15; i++) {
            const particle = document.createElement("span");
            particle.className = "particle";
            particle.textContent = foodEmojis[Math.floor(Math.random() * foodEmojis.length)];
            particle.style.left = Math.random() * 100 + "%";
            particle.style.animationDelay = Math.random() * 6 + "s";
            particle.style.fontSize = (Math.random() * 1.5 + 0.8) + "rem";
            this.heroParticles.appendChild(particle);
        }
    }

    // ===== TOAST =====
    showToast(msg, type = "info") {
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        toast.textContent = msg;
        this.toastContainer.appendChild(toast);
        setTimeout(() => { toast.classList.add("toast-exit"); setTimeout(() => toast.remove(), 400); }, 3000);
    }

    // ===== STARS =====
    renderStars(avg) {
        let stars = "";
        for (let i = 1; i <= 5; i++) {
            if (avg >= i) stars += '<span class="star filled">★</span>';
            else if (avg >= i - 0.5) stars += '<span class="star half">★</span>';
            else stars += '<span class="star">★</span>';
        }
        return stars;
    }

    updateStarDisplay(containerId, rating) {
        document.querySelectorAll(`#${containerId} .star-input`).forEach(s => {
            s.classList.toggle("active", parseInt(s.dataset.value) <= rating);
        });
    }

    // ===== CANTEEN SELECTOR =====
    renderCanteenSelector() {
        this.canteenSelector.innerHTML = CANTEENS.map(c => `
            <div class="canteen-card glass-card ${c.id === this.activeCanteen ? 'active' : ''}"
                 data-canteen="${c.id}" onclick="app.selectCanteen('${c.id}')">
                <div class="canteen-card-icon">${c.icon}</div>
                <div class="canteen-card-name">${c.name}</div>
                <div class="canteen-card-location">${c.location}</div>
            </div>
        `).join("");
    }

    selectCanteen(canteenId) {
        this.activeCanteen = canteenId;
        this.renderCanteenSelector();
        this.renderMenu();
    }

    // ===== COMPARE PAGE =====
    async renderCompare() {
        try {
            const allCanteenItems = await this.api.getAllItems();
            const dishMap = new Map();
            CANTEENS.forEach(c => {
                const items = allCanteenItems[c.id] || [];
                items.forEach(item => {
                    const key = item.name.toLowerCase().trim();
                    if (!dishMap.has(key)) {
                        dishMap.set(key, { name: item.name, category: item.category, canteens: {} });
                    }
                    dishMap.get(key).canteens[c.id] = item;
                });
            });

            let dishes = Array.from(dishMap.values());
            const query = this.compareSearch.value.trim().toLowerCase();
            if (query) {
                dishes = dishes.filter(d =>
                    d.name.toLowerCase().includes(query) ||
                    d.category.toLowerCase().includes(query)
                );
            }

            if (dishes.length === 0) {
                this.compareGrid.innerHTML = "";
                this.compareEmpty.style.display = "block";
                return;
            }
            this.compareEmpty.style.display = "none";

            // Fetch ratings for all items
            const ratingPromises = [];
            for (const dish of dishes) {
                for (const c of CANTEENS) {
                    const item = dish.canteens[c.id];
                    if (item) {
                        ratingPromises.push(
                            this.api.getAvgRating(c.id, item.id).then(r => ({ canteenId: c.id, dishKey: dish.name.toLowerCase().trim(), ...r }))
                        );
                    }
                }
            }
            const ratings = await Promise.all(ratingPromises);
            const ratingMap = {};
            ratings.forEach(r => { ratingMap[`${r.canteenId}_${r.dishKey}`] = r; });

            this.compareGrid.innerHTML = dishes.map((dish, idx) => {
                const emoji = CATEGORY_EMOJI[dish.category] || "🍽️";
                const canteenData = CANTEENS.map(c => {
                    const item = dish.canteens[c.id];
                    if (!item) return { ...c, available: false, price: 0, avg: 0, count: 0 };
                    const key = `${c.id}_${dish.name.toLowerCase().trim()}`;
                    const rating = ratingMap[key] || { avg: 0, count: 0 };
                    return { ...c, available: true, price: item.price, avg: rating.avg, count: rating.count };
                });
                const maxAvg = Math.max(...canteenData.filter(d => d.available).map(d => d.avg));

                const cells = canteenData.map(d => {
                    if (!d.available) {
                        return `
                            <div class="compare-canteen-cell not-available">
                                <div class="compare-cell-icon">${d.icon}</div>
                                <div class="compare-cell-name">${d.name}</div>
                                <div class="compare-cell-location">${d.location}</div>
                                <div class="compare-cell-price" style="color:var(--text-muted)">Not Available</div>
                            </div>
                        `;
                    }
                    const isBest = d.avg > 0 && d.avg === maxAvg;
                    return `
                        <div class="compare-canteen-cell ${isBest ? 'best-rating' : ''}">
                            <div class="compare-cell-icon">${d.icon}</div>
                            <div class="compare-cell-name">${d.name}</div>
                            <div class="compare-cell-location">${d.location}</div>
                            <div class="compare-cell-price">₹${d.price}</div>
                            <div class="compare-cell-stars">${this.renderStars(d.avg)}</div>
                            <div class="compare-cell-rating-text">${d.avg > 0 ? d.avg + " (" + d.count + " review" + (d.count !== 1 ? "s" : "") + ")" : "No reviews"}</div>
                            <div class="compare-rating-bar"><div class="compare-rating-fill" style="width: ${(d.avg / 5) * 100}%"></div></div>
                            ${isBest ? '<div class="compare-best-tag">⭐ Best</div>' : ''}
                        </div>
                    `;
                }).join("");

                return `
                    <div class="compare-card" style="animation-delay: ${idx * 0.06}s">
                        <div class="compare-card-header">
                            <span class="compare-card-emoji">${emoji}</span>
                            <div>
                                <div class="compare-card-name">${dish.name}</div>
                                <div class="compare-card-category">${dish.category}</div>
                            </div>
                        </div>
                        <div class="compare-canteen-grid">${cells}</div>
                    </div>
                `;
            }).join("");
        } catch (err) {
            this.showToast("Failed to load comparison data", "error");
        }
    }

    // ===== MENU RENDERING =====
    async renderMenu() {
        try {
            const items = await this.api.getItems(this.activeCanteen);
            let filtered = items;

            // Filter by category
            if (this.activeCategory !== "all") {
                filtered = filtered.filter(i => i.category === this.activeCategory);
            }

            // Filter by search
            const query = this.searchInput.value.trim().toLowerCase();
            if (query) {
                filtered = filtered.filter(i =>
                    i.name.toLowerCase().includes(query) ||
                    i.category.toLowerCase().includes(query) ||
                    i.description.toLowerCase().includes(query)
                );
            }

            if (filtered.length === 0) {
                this.foodGrid.innerHTML = "";
                this.emptyState.style.display = "block";
                return;
            }
            this.emptyState.style.display = "none";

            // Fetch all ratings in parallel
            const ratingPromises = filtered.map(item =>
                this.api.getAvgRating(this.activeCanteen, item.id).catch(() => ({ avg: 0, count: 0 }))
            );
            const ratings = await Promise.all(ratingPromises);

            this.foodGrid.innerHTML = filtered.map((item, idx) => {
                const { avg, count } = ratings[idx];
                const emoji = CATEGORY_EMOJI[item.category] || "🍽️";
                return `
                    <div class="food-card glass-card" data-id="${item.id}" style="animation-delay: ${idx * 0.05}s">
                        <div class="food-card-emoji">${emoji}</div>
                        <div class="food-card-body">
                            <div class="food-card-name">${item.name}</div>
                            <div class="food-card-category">${item.category}</div>
                            <div class="food-card-price">₹${item.price}</div>
                            <div class="food-card-rating">
                                ${this.renderStars(avg)}
                                <span class="food-card-reviews">(${count})</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        } catch (err) {
            this.showToast("Failed to load menu", "error");
        }
    }

    // ===== DETAIL PAGE =====
    async renderDetail() {
        try {
            const items = await this.api.getItems(this.activeCanteen);
            const item = items.find(i => i.id === this.currentItemId);
            if (!item) {
                window.location.hash = "#menu";
                return;
            }

            const { avg, count } = await this.api.getAvgRating(this.activeCanteen, item.id);
            const canteen = CANTEENS.find(c => c.id === this.activeCanteen);

            this.detailName.textContent = item.name;
            this.detailPrice.textContent = `₹${item.price}`;
            this.detailCategory.textContent = item.category;
            this.detailDescription.textContent = item.description;
            this.detailRating.innerHTML = `${this.renderStars(avg)} <span style="margin-left:8px; color: var(--text-secondary)">${avg > 0 ? avg + " / 5" : "No reviews yet"} (${count} review${count !== 1 ? "s" : ""})</span>`;
            this.detailCanteenBadge.innerHTML = `<span class="canteen-badge">${canteen.icon} ${canteen.name} — ${canteen.location}</span>`;

            // Wishlist state
            if (this.currentUser) {
                try {
                    const { inWishlist } = await this.api.checkWishlist(item.id, this.activeCanteen);
                    this.detailWishlistBtn.textContent = inWishlist ? "❤️" : "♡";
                    this.detailWishlistBtn.classList.toggle("wishlisted", inWishlist);
                } catch { }
            }

            // Review form: show only if logged in
            const reviewFormCard = this.reviewForm.closest('.review-form-card');
            if (!this.currentUser) {
                reviewFormCard.innerHTML = `
                    <div class="login-required-prompt">
                        <span>🔒</span>
                        <p>You must be logged in to leave a review.</p>
                        <a href="#portal" class="btn btn-primary" style="margin-top:10px;">Login</a>
                    </div>
                `;
            } else {
                // Re-set the reviewer name
                const reviewerNameEl = document.getElementById("reviewer-name");
                if (reviewerNameEl) reviewerNameEl.value = this.currentUser.name;
            }

            // Load reviews
            await this.renderReviews(item.id);
        } catch (err) {
            this.showToast("Failed to load item details", "error");
        }
    }

    async renderReviews(itemId) {
        try {
            const reviews = await this.api.getReviews(this.activeCanteen, itemId);
            this.reviewCount.textContent = `(${reviews.length})`;

            if (reviews.length === 0) {
                this.reviewList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:24px;">No reviews yet. Be the first to review!</p>';
                return;
            }

            this.reviewList.innerHTML = reviews.map(r => `
                <div class="review-card glass-card">
                    <div class="review-header">
                        <span class="review-author">${r.user_name}</span>
                        <span class="review-date">${new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div class="review-rating">${this.renderStars(r.rating)}</div>
                    <p class="review-text">${r.comment}</p>
                </div>
            `).join("");
        } catch (err) {
            this.reviewList.innerHTML = '<p style="color:var(--text-muted);">Failed to load reviews.</p>';
        }
    }

    async submitReview() {
        if (!this.currentUser) {
            window.location.hash = "#portal";
            return;
        }

        const comment = this.reviewComment.value.trim();
        if (!comment) {
            this.showToast("Please write a review", "error");
            return;
        }
        if (this.selectedRating === 0) {
            this.showToast("Please select a rating", "error");
            return;
        }

        try {
            await this.api.addReview(this.activeCanteen, {
                itemId: this.currentItemId,
                rating: this.selectedRating,
                comment
            });

            this.showToast("Review submitted! ✨", "success");
            this.reviewComment.value = "";
            this.selectedRating = 0;
            this.updateStarDisplay("star-rating-input", 0);
            await this.renderReviews(this.currentItemId);
            await this.renderDetail();
        } catch (err) {
            this.showToast(err.message || "Failed to submit review", "error");
        }
    }

    // ===== WISHLIST =====
    async toggleDetailWishlist() {
        if (!this.currentUser) {
            this.showToast("Login to add to wishlist", "error");
            window.location.hash = "#portal";
            return;
        }

        try {
            const result = await this.api.toggleWishlist(this.currentItemId, this.activeCanteen);
            this.detailWishlistBtn.textContent = result.added ? "❤️" : "♡";
            this.detailWishlistBtn.classList.toggle("wishlisted", result.added);
            this.showToast(result.added ? "Added to wishlist ❤️" : "Removed from wishlist", result.added ? "success" : "info");
        } catch (err) {
            this.showToast("Failed to update wishlist", "error");
        }
    }

    // ===== USER PORTAL =====
    renderPortal() {
        if (this.currentUser) {
            this.userLoginCard.style.display = "none";
            this.userSignupCard.style.display = "none";
            this.userDashboard.style.display = "block";
            this.userGreetingName.textContent = this.currentUser.name;
            this.userEmailDisplay.textContent = this.currentUser.email;
            this.renderWishlist();
            this.renderUserFeedback();
        } else {
            this.userLoginCard.style.display = "block";
            this.userSignupCard.style.display = "none";
            this.userDashboard.style.display = "none";
        }
    }

    async handleUserLogin() {
        const email = document.getElementById("user-email").value.trim();
        const password = document.getElementById("user-password").value;

        try {
            const data = await this.api.login(email, password);
            this.api.setToken(data.token);
            this.currentUser = data.user;
            this.isAdmin = data.user.isAdmin;
            this.userLoginError.style.display = "none";
            this.updateNavAuthState();
            this.showToast(`Welcome back, ${data.user.name}! 🎉`, "success");
            this.renderPortal();
        } catch (err) {
            this.userLoginError.textContent = err.message;
            this.userLoginError.style.display = "block";
        }
    }

    async handleUserSignup() {
        const name = document.getElementById("signup-name").value.trim();
        const email = document.getElementById("signup-email").value.trim();
        const rollNo = document.getElementById("signup-rollno").value.trim();
        const password = document.getElementById("signup-password").value;

        try {
            const data = await this.api.signup(name, email, password, rollNo);
            this.api.setToken(data.token);
            this.currentUser = data.user;
            this.isAdmin = data.user.isAdmin;
            this.signupError.style.display = "none";
            this.updateNavAuthState();
            this.showToast(`Account created! Welcome, ${data.user.name}! 🎉`, "success");
            this.renderPortal();
        } catch (err) {
            this.signupError.textContent = err.message;
            this.signupError.style.display = "block";
        }
    }

    handleUserLogout() {
        this.api.setToken(null);
        this.currentUser = null;
        this.isAdmin = false;
        this.updateNavAuthState();
        this.showToast("Logged out", "info");
        this.renderPortal();
    }

    async renderWishlist() {
        if (!this.currentUser) return;
        try {
            const items = await this.api.getWishlist();
            if (items.length === 0) {
                this.wishlistGrid.innerHTML = "";
                this.wishlistEmpty.style.display = "block";
                return;
            }
            this.wishlistEmpty.style.display = "none";

            // Fetch ratings for wishlist items
            const ratingPromises = items.map(w =>
                this.api.getAvgRating(w.canteen_id, w.item_id).catch(() => ({ avg: 0, count: 0 }))
            );
            const ratings = await Promise.all(ratingPromises);

            this.wishlistGrid.innerHTML = items.map((w, idx) => {
                const canteen = CANTEENS.find(c => c.id === w.canteen_id);
                const emoji = CATEGORY_EMOJI[w.category] || "🍽️";
                const { avg, count } = ratings[idx];
                return `
                    <div class="food-card glass-card" style="animation-delay: ${idx * 0.06}s">
                        <div class="food-card-emoji">${emoji}</div>
                        <div class="food-card-body">
                            <div class="food-card-name">${w.name}</div>
                            <div class="food-card-category">${w.category}</div>
                            <div class="food-card-price">₹${w.price}</div>
                            <div class="food-card-rating">
                                ${this.renderStars(avg)}
                                <span class="food-card-reviews">(${count})</span>
                            </div>
                            <div style="font-size:0.7rem; color:var(--text-muted); margin-top:4px;">${canteen ? canteen.icon + ' ' + canteen.name : ''}</div>
                            <button class="btn btn-outline" style="margin-top:8px; font-size:0.7rem; padding:4px 10px;"
                                onclick="app.removeFromWishlist(${w.item_id}, '${w.canteen_id}')">Remove ❌</button>
                        </div>
                    </div>
                `;
            }).join("");
        } catch (err) {
            this.showToast("Failed to load wishlist", "error");
        }
    }

    async removeFromWishlist(itemId, canteenId) {
        try {
            await this.api.toggleWishlist(itemId, canteenId);
            this.showToast("Removed from wishlist", "info");
            await this.renderWishlist();
        } catch (err) {
            this.showToast("Failed to remove from wishlist", "error");
        }
    }

    // ===== FEEDBACK =====
    async submitFeedback() {
        if (!this.currentUser) {
            this.showToast("Login to submit feedback", "error");
            return;
        }

        const topic = document.getElementById("feedback-topic").value;
        const message = document.getElementById("feedback-message").value.trim();

        if (!topic || !message || this.feedbackRating === 0) {
            this.showToast("Please fill in all fields and select a rating", "error");
            return;
        }

        try {
            await this.api.addFeedback({
                rating: this.feedbackRating,
                topic,
                message
            });

            this.showToast("Feedback submitted! Thank you 💬", "success");
            this.feedbackForm.reset();
            this.feedbackRating = 0;
            this.updateStarDisplay("feedback-star-input", 0);
            await this.renderUserFeedback();
        } catch (err) {
            this.showToast(err.message || "Failed to submit feedback", "error");
        }
    }

    async renderUserFeedback() {
        try {
            const feedbacks = await this.api.getFeedback();
            if (feedbacks.length === 0) {
                this.userFeedbackList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:24px;">No feedback yet.</p>';
                return;
            }

            this.userFeedbackList.innerHTML = feedbacks.map(fb => `
                <div class="review-card glass-card">
                    <div class="review-header">
                        <span class="review-author">${fb.user_name}</span>
                        <span class="review-date">${new Date(fb.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div class="review-rating">${this.renderStars(fb.rating)}</div>
                    <span class="detail-category-badge" style="margin-bottom:8px;display:inline-block;">${TOPIC_LABELS[fb.topic] || fb.topic}</span>
                    <p class="review-text">${fb.message}</p>
                </div>
            `).join("");
        } catch (err) {
            this.userFeedbackList.innerHTML = '<p style="color:var(--text-muted);">Failed to load feedback.</p>';
        }
    }

    // ===== ADMIN =====
    renderAdmin() {
        if (this.isAdmin && this.currentUser) {
            this.adminLoginCard.style.display = "none";
            this.adminDashboard.style.display = "block";
            this.updateStats();
            this.renderAdminTable();
            this.renderAdminFeedback();
        } else {
            this.adminLoginCard.style.display = "block";
            this.adminDashboard.style.display = "none";
        }
    }

    async handleAdminLogin() {
        const email = document.getElementById("admin-email").value.trim();
        const password = document.getElementById("admin-password").value;

        try {
            const data = await this.api.login(email, password);

            if (!data.user.isAdmin) {
                this.loginError.textContent = "This account does not have admin access.";
                this.loginError.style.display = "block";
                return;
            }

            this.api.setToken(data.token);
            this.currentUser = data.user;
            this.isAdmin = true;
            this.loginError.style.display = "none";
            this.updateNavAuthState();
            this.showToast("Admin login successful! ⚙️", "success");
            this.renderAdmin();
        } catch (err) {
            this.loginError.textContent = err.message;
            this.loginError.style.display = "block";
        }
    }

    handleAdminLogout() {
        this.api.setToken(null);
        this.currentUser = null;
        this.isAdmin = false;
        this.updateNavAuthState();
        this.showToast("Admin logged out", "info");
        this.renderAdmin();
    }

    async updateStats() {
        try {
            const stats = await this.api.getStats();
            this.statItems.textContent = stats.items;
            this.statReviews.textContent = stats.reviews;
            this.statCategories.textContent = stats.categories;
            this.statFeedback.textContent = stats.feedback;
        } catch { }
    }

    async renderAdminTable() {
        try {
            const items = await this.api.getItems(this.activeCanteen);

            // Fetch all ratings in parallel
            const ratingPromises = items.map(item =>
                this.api.getAvgRating(this.activeCanteen, item.id).catch(() => ({ avg: 0, count: 0 }))
            );
            const ratings = await Promise.all(ratingPromises);

            this.adminTableBody.innerHTML = items.map((item, idx) => {
                const { avg, count } = ratings[idx];
                return `
                    <tr>
                        <td><span class="admin-table-name">${item.name}</span></td>
                        <td><span class="admin-table-category">${item.category}</span></td>
                        <td><strong>₹${item.price}</strong></td>
                        <td>${this.renderStars(avg)} <span class="admin-table-review-count">(${count})</span></td>
                        <td>
                            <button class="btn-icon btn-icon-edit" onclick="app.openItemModal(${item.id})">✏️</button>
                            <button class="btn-icon btn-icon-delete" onclick="app.openDeleteModal(${item.id})">🗑️</button>
                        </td>
                    </tr>
                `;
            }).join("");
        } catch (err) {
            this.showToast("Failed to load items", "error");
        }
    }

    async renderAdminFeedback() {
        try {
            const feedbacks = await this.api.getFeedback();
            if (feedbacks.length === 0) {
                this.adminFeedbackList.innerHTML = "";
                this.adminFeedbackEmpty.style.display = "block";
                return;
            }
            this.adminFeedbackEmpty.style.display = "none";
            this.adminFeedbackList.innerHTML = feedbacks.map(fb => `
                <div class="review-card glass-card">
                    <div class="review-header">
                        <span class="review-author">${fb.user_name}</span>
                        <span class="review-date">${new Date(fb.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div class="review-rating">${this.renderStars(fb.rating)}</div>
                    <span class="detail-category-badge" style="margin-bottom:8px;display:inline-block;">${TOPIC_LABELS[fb.topic] || fb.topic}</span>
                    <p class="review-text">${fb.message}</p>
                </div>
            `).join("");
        } catch (err) {
            this.adminFeedbackList.innerHTML = '<p style="color:var(--text-muted);">Failed to load feedback.</p>';
        }
    }

    // ===== ITEM MODAL =====
    async openItemModal(id = null) {
        this.editingItemId = id;
        this.itemForm.reset();

        if (id) {
            try {
                const items = await this.api.getItems(this.activeCanteen);
                const item = items.find(i => i.id === id);
                if (!item) return;
                this.modalTitle.textContent = "Edit Item";
                this.itemNameInput.value = item.name;
                this.itemCategoryInput.value = item.category;
                this.itemPriceInput.value = item.price;
                this.itemDescriptionInput.value = item.description;
                this.itemEditId.value = id;
            } catch {
                this.showToast("Failed to load item", "error");
                return;
            }
        } else {
            this.modalTitle.textContent = "Add New Item";
            this.itemEditId.value = "";
        }

        this.itemModal.style.display = "flex";
        document.body.style.overflow = "hidden";
    }

    closeItemModal() {
        this.itemModal.style.display = "none";
        document.body.style.overflow = "";
        this.editingItemId = null;
    }

    async saveItem() {
        const name = this.itemNameInput.value.trim();
        const category = this.itemCategoryInput.value;
        const price = parseInt(this.itemPriceInput.value);
        const description = this.itemDescriptionInput.value.trim();

        if (!name || !category || !price || !description) {
            this.showToast("Please fill in all fields", "error");
            return;
        }

        const data = { name, category, price, description };

        try {
            if (this.editingItemId) {
                await this.api.updateItem(this.editingItemId, data);
                this.showToast("Item updated successfully! ✅", "success");
            } else {
                await this.api.addItem(this.activeCanteen, data);
                this.showToast("New item added! 🎉", "success");
            }

            this.closeItemModal();
            await this.renderAdminTable();
            await this.updateStats();
        } catch (err) {
            this.showToast(err.message || "Failed to save item", "error");
        }
    }

    // ===== DELETE MODAL =====
    async openDeleteModal(id) {
        try {
            const items = await this.api.getItems(this.activeCanteen);
            const item = items.find(i => i.id === id);
            if (!item) return;
            this.deleteItemName.textContent = item.name;
            this.deleteItemId.value = id;
            this.deleteModal.style.display = "flex";
            document.body.style.overflow = "hidden";
        } catch {
            this.showToast("Failed to load item", "error");
        }
    }

    closeDeleteModal() {
        this.deleteModal.style.display = "none";
        document.body.style.overflow = "";
    }

    async confirmDelete() {
        const id = parseInt(this.deleteItemId.value);
        try {
            await this.api.deleteItem(id);
            this.closeDeleteModal();
            await this.renderAdminTable();
            await this.updateStats();
            this.showToast("Item deleted 🗑️", "info");
        } catch (err) {
            this.showToast(err.message || "Failed to delete item", "error");
        }
    }
}

// Initialize
const app = new CanteenApp();
