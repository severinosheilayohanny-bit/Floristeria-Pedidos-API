const pageContent = document.getElementById("pageContent");
const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

const dashboardTemplate = pageContent.innerHTML;

let currentPage = "dashboard";

const pages = {
    dashboard: {
        title: "Inicio",
        subtitle: "Panel general de Floralia",
        icon: "layout-dashboard"
    },
    products: {
        title: "Productos",
        subtitle: "Gestiona tu catálogo floral",
        icon: "flower"
    },
    customers: {
        title: "Clientes",
        subtitle: "Gestiona la información de tus clientes",
        icon: "users"
    },
    orders: {
        title: "Pedidos",
        subtitle: "Administra los pedidos de tu floristería",
        icon: "shopping-bag"
    },
    deliveries: {
        title: "Entregas",
        subtitle: "Organiza y controla tus entregas",
        icon: "truck"
    }
};

function refreshIcons() {
    if (window.lucide) {
        lucide.createIcons();
    }
}

function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");

    return element.innerHTML;
}

function formatCurrency(value) {
    return new Intl.NumberFormat("es-DO", {
        style: "currency",
        currency: "DOP",
        minimumFractionDigits: 2
    }).format(Number(value || 0));
}

function formatDate(value) {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleDateString("es-DO", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

function displayCurrentDate() {
    const date = new Date();

    document.getElementById("currentDate").textContent =
        date.toLocaleDateString("es-DO", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

function getStatusBadge(status) {
    const normalizedStatus = String(status || "")
        .toLowerCase()
        .replace(/\s+/g, "");

    const statuses = {
        pending: "Pendiente",
        confirmed: "Confirmado",
        completed: "Completado",
        cancelled: "Cancelado",
        delivered: "Entregado",
        inprogress: "En proceso",
        intransit: "En camino",
        available: "Disponible",
        unavailable: "No disponible"
    };

    const label =
        statuses[normalizedStatus] || status || "Sin estado";

    const cssClass = Object.hasOwn(statuses, normalizedStatus)
        ? `status-${normalizedStatus}`
        : "";

    return `
        <span class="status-badge ${cssClass}">
            ${escapeHtml(label)}
        </span>
    `;
}

function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");

    const icons = {
        success: "check-circle",
        error: "alert-circle",
        warning: "alert-triangle",
        info: "info"
    };

    const safeType = Object.hasOwn(icons, type)
        ? type
        : "info";

    const toast = document.createElement("div");

    toast.className = `toast ${safeType}`;

    toast.innerHTML = `
        <i data-lucide="${icons[safeType]}"></i>
        <span>${escapeHtml(message)}</span>
    `;

    container.appendChild(toast);

    refreshIcons();

    setTimeout(() => {
        toast.remove();
    }, 4500);
}

function openSidebar() {
    sidebar.classList.add("open");
    sidebarOverlay.classList.add("active");
    menuToggle.setAttribute("aria-expanded", "true");
}

function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
}

async function loadDashboard() {
    try {
        const [products, customers, orders, deliveries] =
            await Promise.all([
                api.products.getAll(),
                api.customers.getAll(),
                api.orders.getAll(),
                api.deliveries.getAll()
            ]);

        if (currentPage !== "dashboard") {
            return;
        }

        document.getElementById("totalProducts").textContent =
            products.length;

        document.getElementById("totalCustomers").textContent =
            customers.length;

        document.getElementById("totalOrders").textContent =
            orders.length;

        document.getElementById("totalDeliveries").textContent =
            deliveries.length;

        renderRecentOrders(orders, customers);

    } catch (error) {
        if (currentPage !== "dashboard") {
            return;
        }

        document.getElementById("recentOrders").innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No se pudieron cargar los pedidos.
                </td>
            </tr>
        `;

        showToast(error.message, "error");
    }
}

function renderRecentOrders(orders, customers) {
    const tableBody = document.getElementById("recentOrders");

    const recentOrders = [...orders]
        .sort((first, second) =>
            new Date(second.orderDate) - new Date(first.orderDate)
        )
        .slice(0, 5);

    if (recentOrders.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    Todavía no hay pedidos registrados.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = recentOrders.map(order => {
        const customer = customers.find(
            item => item.id === order.customerId
        );

        const customerName =
            customer?.name ||
            customer?.fullName ||
            order.customer?.name ||
            order.customer?.fullName ||
            `Cliente #${order.customerId}`;

        return `
            <tr>
                <td>#${escapeHtml(order.id)}</td>
                <td>${escapeHtml(customerName)}</td>
                <td>${formatDate(order.orderDate)}</td>
                <td>${formatCurrency(order.total)}</td>
                <td>${getStatusBadge(order.status)}</td>
            </tr>
        `;
    }).join("");
}

function renderModule(page) {
    const module = pages[page];

    pageContent.innerHTML = `
        <section class="content-card">

            <div class="card-header">
                <div>
                    <h2>${module.title}</h2>
                    <p>${module.subtitle}</p>
                </div>
            </div>

            <div class="empty-state">

                <div class="stat-icon green"
                     style="margin: 0 auto 20px;">
                    <i data-lucide="${module.icon}"></i>
                </div>

                <h3>Módulo en preparación</h3>

                <p style="margin-top: 10px;">
                    Próximamente podrás gestionar
                    ${module.title.toLowerCase()} desde aquí.
                </p>

                <button class="button button-secondary"
                        data-page="dashboard"
                        style="margin-top: 20px;">

                    <i data-lucide="arrow-left"></i>
                    Volver al inicio

                </button>

            </div>

        </section>
    `;
}

function navigateTo(page) {
    if (!Object.hasOwn(pages, page)) {
        return;
    }

    if (document.querySelector(".modal-overlay")) {
        return;
    }

    currentPage = page;

    pageTitle.textContent = pages[page].title;
    pageSubtitle.textContent = pages[page].subtitle;

    document.querySelectorAll(".nav-link").forEach(link => {
        const isActive = link.dataset.page === page;

        link.classList.toggle("active", isActive);

        if (isActive) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    if (page === "dashboard") {
        pageContent.innerHTML = dashboardTemplate;
        loadDashboard();

    } else if (page === "products") {
        renderProducts();

    } else if (page === "customers") {
        renderCustomers();

    } else if (page === "orders") {
        renderOrders();

    } else {
        renderModule(page);
    }

    closeSidebar();
    refreshIcons();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

document.addEventListener("click", event => {
    const navigationButton = event.target.closest("[data-page]");

    if (navigationButton) {
        navigateTo(navigationButton.dataset.page);
    }
});

menuToggle.addEventListener("click", () => {
    if (sidebar.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }
});

sidebarOverlay.addEventListener("click", closeSidebar);

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

document.addEventListener("DOMContentLoaded", () => {
    displayCurrentDate();
    navigateTo("dashboard");
});