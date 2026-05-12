// Configuration & State
const ADMINS = [
    { username: 'admin1', password: '123', name: 'Admin One', avatar: 'A1' },
    { username: 'admin2', password: '456', name: 'Admin Two', avatar: 'A2' }
];

let currentAdmin = null;
let orders = JSON.parse(localStorage.getItem('sys_orders')) || [];
let currentFilter = 'all';

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const dashboard = document.getElementById('dashboard');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const orderForm = document.getElementById('order-form');
const ordersList = document.getElementById('orders-list');
const emptyState = document.getElementById('empty-state');
const logoutBtn = document.getElementById('logout-btn');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
});

function setupEventListeners() {
    // Login
    loginForm.addEventListener('submit', handleLogin);

    // Logout
    logoutBtn.addEventListener('click', handleLogout);

    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = item.getAttribute('data-tab');
            showTab(tab);
        });
    });

    // Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderOrders();
        });
    });

    // Add Order
    orderForm.addEventListener('submit', handleAddOrder);

    // Mobile Menu
    const menuToggle = document.getElementById('menu-toggle');
    const closeSidebar = document.getElementById('close-sidebar');
    const sidebar = document.getElementById('sidebar');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.add('open');
        });
    }

    if (closeSidebar) {
        closeSidebar.addEventListener('click', () => {
            sidebar.classList.remove('open');
        });
    }

    // Search
    document.getElementById('order-search').addEventListener('input', (e) => {
        renderOrders(e.target.value.toLowerCase());
    });
}

// --- Auth Functions ---
function handleLogin(e) {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;

    const admin = ADMINS.find(a => a.username === user && a.password === pass);

    if (admin) {
        currentAdmin = admin;
        localStorage.setItem('sys_logged_in', JSON.stringify(admin));
        loginError.style.display = 'none';
        updateAdminUI();
        switchToDashboard();
        renderOrders();
        updateStats();
    } else {
        loginError.style.display = 'block';
    }
}

function handleLogout() {
    currentAdmin = null;
    localStorage.removeItem('sys_logged_in');
    loginScreen.classList.add('active');
    dashboard.classList.remove('active');
}

function checkAuth() {
    const savedAdmin = localStorage.getItem('sys_logged_in');
    if (savedAdmin) {
        currentAdmin = JSON.parse(savedAdmin);
        updateAdminUI();
        switchToDashboard();
        renderOrders();
        updateStats();
    }
}

function updateAdminUI() {
    if (currentAdmin) {
        document.getElementById('admin-name').textContent = currentAdmin.name;
        document.getElementById('admin-avatar').textContent = currentAdmin.avatar;
    }
}

function switchToDashboard() {
    loginScreen.classList.remove('active');
    dashboard.classList.add('active');
}

// --- Navigation ---
function showTab(tabId) {
    // Update Nav
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-tab') === tabId) item.classList.add('active');
    });

    // Update Content
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(`${tabId}-tab`).classList.add('active');

    // Close sidebar on mobile after selection
    if (window.innerWidth <= 1024) {
        document.getElementById('sidebar').classList.remove('open');
    }

    // Update Title
    const titles = {
        'orders': 'Gestion des Commandes',
        'add-order': 'Ajouter une Commande',
        'stats': 'Tableau de Bord'
    };
    document.getElementById('page-title').textContent = titles[tabId];
}

// --- Order Operations ---
function handleAddOrder(e) {
    e.preventDefault();

    const newOrder = {
        id: Date.now(),
        clientName: document.getElementById('client-name').value,
        phone: document.getElementById('client-phone').value,
        product: document.getElementById('product-name').value,
        price: parseFloat(document.getElementById('order-price').value),
        note: document.getElementById('order-note').value,
        status: 'pending',
        date: new Date().toLocaleDateString('fr-FR'),
        admin: currentAdmin.username
    };

    orders.unshift(newOrder);
    saveOrders();
    orderForm.reset();
    showTab('orders');
    renderOrders();
    updateStats();
}

function toggleOrderStatus(id) {
    const order = orders.find(o => o.id === id);
    if (order) {
        order.status = order.status === 'pending' ? 'confirmed' : 'pending';
        saveOrders();
        renderOrders();
        updateStats();
    }
}

function deleteOrder(id) {
    if (confirm('Voulez-vous vraiment supprimer cette commande ?')) {
        orders = orders.filter(o => o.id !== id);
        saveOrders();
        renderOrders();
        updateStats();
    }
}

function saveOrders() {
    localStorage.setItem('sys_orders', JSON.stringify(orders));
}

// --- UI Rendering ---
function renderOrders(searchQuery = '') {
    let filtered = orders;

    // Filter by status
    if (currentFilter !== 'all') {
        filtered = filtered.filter(o => o.status === currentFilter);
    }

    // Filter by search
    if (searchQuery) {
        filtered = filtered.filter(o => 
            o.clientName.toLowerCase().includes(searchQuery) || 
            o.product.toLowerCase().includes(searchQuery) ||
            o.phone.includes(searchQuery)
        );
    }

    ordersList.innerHTML = '';

    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        filtered.forEach(order => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td data-label="Client">
                    <div style="font-weight: 600;">${order.clientName}</div>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">Par ${order.admin}</div>
                </td>
                <td data-label="Produit">${order.product}</td>
                <td data-label="Téléphone">${order.phone}</td>
                <td data-label="Prix" style="font-weight: 600;">${order.price.toLocaleString()} DA</td>
                <td data-label="Date">${order.date}</td>
                <td data-label="Statut">
                    <span class="badge ${order.status}">
                        ${order.status === 'pending' ? 'En attente' : 'Confirmée'}
                    </span>
                </td>
                <td data-label="Actions">
                    <div class="action-btns">
                        <button class="action-btn confirm" onclick="toggleOrderStatus(${order.id})" title="Changer Statut">
                            <i class="fas ${order.status === 'pending' ? 'fa-check' : 'fa-undo'}"></i>
                        </button>
                        <button class="action-btn delete" onclick="deleteOrder(${order.id})" title="Supprimer">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            ordersList.appendChild(tr);
        });
    }
}

function updateStats() {
    const pending = orders.filter(o => o.status === 'pending').length;
    const confirmed = orders.filter(o => o.status === 'confirmed').length;
    const revenue = orders.filter(o => o.status === 'confirmed').reduce((sum, o) => sum + o.price, 0);

    document.getElementById('stat-pending').textContent = pending;
    document.getElementById('stat-confirmed').textContent = confirmed;
    document.getElementById('stat-revenue').textContent = `${revenue.toLocaleString()} DA`;
}
