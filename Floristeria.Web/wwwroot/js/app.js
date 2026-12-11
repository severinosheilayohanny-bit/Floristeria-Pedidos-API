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
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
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

    const label = Object.hasOwn(statuses, normalizedStatus)
        ? statuses[normalizedStatus]
        : status || "Sin estado";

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
    const container =
        document.getElementById("toastContainer");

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

async function navigateTo(page) {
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

    closeSidebar();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (page === "dashboard") {
        renderDashboard();

    } else if (page === "products") {
        await renderProducts();

    } else if (page === "customers") {
        await renderCustomers();

    } else if (page === "orders") {
        await renderOrders();

    } else if (page === "deliveries") {
        await renderDeliveries();
    }

    refreshIcons();
}

document.addEventListener("click", async event => {
    const navigationButton =
        event.target.closest("[data-page]");

    if (navigationButton) {
        await navigateTo(navigationButton.dataset.page);
        return;
    }

    const dashboardAction =
        event.target.closest("[data-dashboard-action]");

    if (dashboardAction) {
        await executeDashboardAction(
            dashboardAction.dataset.dashboardAction
        );

        return;
    }

    const refreshButton =
        event.target.closest("[data-dashboard-refresh]");

    if (refreshButton && currentPage === "dashboard") {
        refreshButton.disabled = true;

        try {
            await loadDashboard();
        } finally {
            refreshButton.disabled = false;
        }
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