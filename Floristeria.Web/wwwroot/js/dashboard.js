let dashboardRequestId = 0;

function renderDashboard() {
    pageContent.innerHTML = dashboardTemplate;
    loadDashboard();
}

async function loadDashboard() {
    const requestId = ++dashboardRequestId;

    try {
        const [products, customers, orders, deliveries] =
            await Promise.all([
                api.products.getAll(),
                api.customers.getAll(),
                api.orders.getAll(),
                api.deliveries.getAll()
            ]);

        if (currentPage !== "dashboard" ||
            requestId !== dashboardRequestId) {
            return;
        }

        setDashboardValue("totalProducts", products.length);
        setDashboardValue("totalCustomers", customers.length);
        setDashboardValue("totalOrders", orders.length);
        setDashboardValue("totalDeliveries", deliveries.length);

        renderDashboardSummary(products, orders, deliveries);
        renderDashboardOrderStatus(orders);
        renderDashboardInventory(products);
        renderDashboardDeliveries(deliveries, orders, customers);
        renderRecentOrders(orders, customers);

        refreshIcons();

    } catch (error) {
        if (currentPage !== "dashboard" ||
            requestId !== dashboardRequestId) {
            return;
        }

        document.getElementById("recentOrders").innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No se pudieron cargar los pedidos.
                </td>
            </tr>
        `;

        [
            "dashboardOrderStatus",
            "dashboardInventory",
            "dashboardDeliveries"
        ].forEach(id => {
            document.getElementById(id).innerHTML = `
                <div class="dashboard-empty">
                    <i data-lucide="alert-circle"></i>
                    <p>No se pudo cargar la información.</p>
                </div>
            `;
        });

        showToast(error.message, "error");
        refreshIcons();
    }
}

function setDashboardValue(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function renderDashboardSummary(products, orders, deliveries) {
    const completedOrders = orders.filter(
        order => order.status === "Completed"
    );

    const activeOrders = orders.filter(
        order => ["Pending", "Confirmed"].includes(order.status)
    );

    const completedAmount = completedOrders.reduce(
        (total, order) => total + Number(order.total || 0),
        0
    );

    const activeAmount = activeOrders.reduce(
        (total, order) => total + Number(order.total || 0),
        0
    );

    const lowStockProducts = products.filter(
        product => Number(product.stock) <= 5
    );

    const activeDeliveries = deliveries.filter(
        delivery =>
            ["Pending", "InTransit"].includes(delivery.status)
    );

    setDashboardValue(
        "completedOrderAmount",
        formatCurrency(completedAmount)
    );

    setDashboardValue(
        "activeOrderAmount",
        formatCurrency(activeAmount)
    );

    setDashboardValue(
        "completedOrderDescription",
        `${completedOrders.length} pedidos completados`
    );

    setDashboardValue(
        "activeOrderDescription",
        `${activeOrders.length} pedidos pendientes o confirmados`
    );

    setDashboardValue(
        "lowStockCount",
        lowStockProducts.length
    );

    setDashboardValue(
        "activeDeliveryCount",
        activeDeliveries.length
    );
}

function renderDashboardOrderStatus(orders) {
    const container =
        document.getElementById("dashboardOrderStatus");

    const statuses = [
        {
            value: "Pending",
            label: "Pendientes",
            color: "amber"
        },
        {
            value: "Confirmed",
            label: "Confirmados",
            color: "rose"
        },
        {
            value: "Completed",
            label: "Completados",
            color: "sage"
        },
        {
            value: "Cancelled",
            label: "Cancelados",
            color: "red"
        }
    ];

    if (orders.length === 0) {
        container.innerHTML = `
            <div class="dashboard-empty">
                <i data-lucide="chart-no-axes-column"></i>
                <p>Todavía no hay pedidos registrados.</p>
            </div>
        `;

        return;
    }

    container.innerHTML = statuses.map(status => {
        const count = orders.filter(
            order => order.status === status.value
        ).length;

        const percentage = count / orders.length * 100;

        return `
            <div class="dashboard-progress-item">

                <div class="dashboard-progress-label">

                    <span>
                        <span class="dashboard-dot ${status.color}"></span>
                        ${status.label}
                    </span>

                    <strong>
                        ${count}
                        <small>(${percentage.toFixed(1)}%)</small>
                    </strong>

                </div>

                <div class="dashboard-progress-track"
                     role="progressbar"
                     aria-label="${status.label}"
                     aria-valuemin="0"
                     aria-valuemax="100"
                     aria-valuenow="${percentage.toFixed(1)}">

                    <div class="dashboard-progress-fill ${status.color}"
                         style="width: ${percentage}%">
                    </div>

                </div>

            </div>
        `;
    }).join("");
}

function renderDashboardInventory(products) {
    const container =
        document.getElementById("dashboardInventory");

    const lowStockProducts = products
        .filter(product => Number(product.stock) <= 5)
        .sort((first, second) => first.stock - second.stock);

    if (products.length === 0) {
        container.innerHTML = `
            <div class="dashboard-empty">
                <i data-lucide="package-open"></i>
                <p>Todavía no hay productos registrados.</p>
            </div>
        `;

        return;
    }

    if (lowStockProducts.length === 0) {
        container.innerHTML = `
            <div class="dashboard-empty inventory-healthy">

                <div class="dashboard-empty-icon">
                    <i data-lucide="check-circle"></i>
                </div>

                <strong>¡Tu inventario está al día!</strong>

                <p>
                    Todos tus productos tienen más de
                    5 unidades en existencia.
                </p>

            </div>
        `;

        return;
    }

    container.innerHTML = lowStockProducts
        .slice(0, 5)
        .map(product => `
            <div class="dashboard-list-item">

                ${product.imageUrl
                ? `
                        <img class="dashboard-product-image"
                             src="${escapeHtml(
                    getProductImageUrl(product.imageUrl)
                )}"
                             alt="${escapeHtml(product.name)}">
                    `
                : `
                        <div class="dashboard-item-icon rose">
                            <i data-lucide="flower-2"></i>
                        </div>
                    `
            }

                <div class="dashboard-item-info">

                    <strong>
                        ${escapeHtml(product.name)}
                    </strong>

                    <small>
                        ${product.isAvailable
                ? "Producto disponible"
                : "Producto no disponible"}
                    </small>

                </div>

                <span class="dashboard-stock-label
                    ${Number(product.stock) === 0 ? "critical" : ""}">

                    ${Number(product.stock) === 0
                ? "Agotado"
                : `${Number(product.stock)} unidades`}

                </span>

            </div>
        `).join("");

    if (lowStockProducts.length > 5) {
        container.innerHTML += `
            <p class="dashboard-list-note">
                Mostrando 5 de ${lowStockProducts.length}
                productos con existencias bajas.
            </p>
        `;
    }
}

function renderDashboardDeliveries(deliveries, orders, customers) {
    const container =
        document.getElementById("dashboardDeliveries");

    const activeDeliveries = deliveries
        .filter(delivery =>
            ["Pending", "InTransit"].includes(delivery.status)
        )
        .sort((first, second) => {
            const firstDate =
                parseDeliveryDate(first.scheduledDate);

            const secondDate =
                parseDeliveryDate(second.scheduledDate);

            return (
                (firstDate?.getTime() ?? Infinity) -
                (secondDate?.getTime() ?? Infinity)
            );
        });

    if (activeDeliveries.length === 0) {
        container.innerHTML = `
            <div class="dashboard-empty">

                <div class="dashboard-empty-icon">
                    <i data-lucide="truck"></i>
                </div>

                <strong>No tienes entregas pendientes</strong>

                <p>
                    Las entregas programadas aparecerán aquí.
                </p>

            </div>
        `;

        return;
    }

    container.innerHTML = activeDeliveries
        .slice(0, 5)
        .map(delivery => {
            const order = orders.find(
                item => item.id === delivery.orderId
            );

            const customer = customers.find(
                item => item.id === order?.customerId
            );

            const customerName =
                customer?.name ||
                delivery.order?.customer?.name ||
                order?.customer?.name ||
                `Pedido #${delivery.orderId}`;

            const scheduledDate =
                parseDeliveryDate(delivery.scheduledDate);

            const isOverdue =
                scheduledDate !== null &&
                scheduledDate.getTime() < Date.now();

            return `
                <div class="dashboard-list-item delivery-list-item">

                    <div class="dashboard-item-icon sage">
                        <i data-lucide="truck"></i>
                    </div>

                    <div class="dashboard-item-info">

                        <strong>
                            ${escapeHtml(customerName)}
                        </strong>

                        <small>
                            Pedido #${Number(delivery.orderId)}
                            ·
                            ${formatDeliveryDateTime(
                delivery.scheduledDate
            )}
                        </small>

                        <small class="dashboard-delivery-address">
                            ${escapeHtml(delivery.address)}
                        </small>

                        ${isOverdue
                    ? `
                                <small class="dashboard-overdue">
                                    Fecha programada vencida
                                </small>
                            `
                    : ""}

                    </div>

                    ${getStatusBadge(delivery.status)}

                </div>
            `;
        }).join("");

    if (activeDeliveries.length > 5) {
        container.innerHTML += `
            <p class="dashboard-list-note">
                Mostrando 5 de ${activeDeliveries.length}
                entregas activas.
            </p>
        `;
    }
}

function renderRecentOrders(orders, customers) {
    const tableBody =
        document.getElementById("recentOrders");

    const recentOrders = [...orders]
        .sort((first, second) =>
            new Date(second.orderDate) -
            new Date(first.orderDate)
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
            order.customer?.name ||
            `Cliente #${order.customerId}`;

        return `
            <tr>
                <td>
                    <strong>#${escapeHtml(order.id)}</strong>
                </td>

                <td>${escapeHtml(customerName)}</td>

                <td>${formatDate(order.orderDate)}</td>

                <td>${formatCurrency(order.total)}</td>

                <td>${getStatusBadge(order.status)}</td>
            </tr>
        `;
    }).join("");
}

async function executeDashboardAction(action) {
    if (currentPage !== "dashboard" ||
        document.querySelector(".modal-overlay")) {
        return;
    }

    const actions = {
        product: {
            page: "products",
            render: renderProducts,
            open: openProductModal
        },
        customer: {
            page: "customers",
            render: renderCustomers,
            open: openCustomerModal
        },
        order: {
            page: "orders",
            render: renderOrders,
            open: openNewOrderModal
        },
        delivery: {
            page: "deliveries",
            render: renderDeliveries,
            open: openNewDeliveryModal
        }
    };

    if (!Object.hasOwn(actions, action)) {
        return;
    }

    const selectedAction = actions[action];

    try {
        await navigateTo(selectedAction.page);

        if (currentPage === selectedAction.page &&
            !document.querySelector(".modal-overlay")) {

            await selectedAction.open();
        }

    } catch (error) {
        showToast(error.message, "error");
    }
}