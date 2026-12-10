let ordersList = [];

const orderStatuses = {
    Pending: "Pendiente",
    Confirmed: "Confirmado",
    Completed: "Completado",
    Cancelled: "Cancelado"
};

async function renderOrders() {
    pageContent.innerHTML = `
        <section class="content-card orders-module">

            <div class="card-header">
                <div>
                    <h2>Gestión de pedidos</h2>
                    <p>Administra los pedidos de tu floristería.</p>
                </div>

                <button class="button button-primary"
                        id="newOrderButton">
                    <i data-lucide="plus"></i>
                    Nuevo pedido
                </button>
            </div>

            <div class="product-summary order-summary-grid">

                ${[
            ["Total de pedidos", "orderCount", "shopping-bag", "pink"],
            ["Pendientes", "pendingOrderCount", "clock", "amber"],
            ["Confirmados", "confirmedOrderCount", "clipboard-check", "pink"],
            ["Completados", "completedOrderCount", "check-circle", "green"],
            ["Cancelados", "cancelledOrderCount", "x-circle", "red"]
        ].map(item => `
                    <div class="product-summary-card">
                        <div class="stat-icon ${item[3]}">
                            <i data-lucide="${item[2]}"></i>
                        </div>
                        <div>
                            <p>${item[0]}</p>
                            <h3 id="${item[1]}">—</h3>
                        </div>
                    </div>
                `).join("")}

            </div>

            <div class="module-toolbar">

                <div class="search-field">
                    <i data-lucide="search"></i>

                    <input type="search"
                           id="orderSearch"
                           placeholder="Buscar por pedido o cliente..."
                           aria-label="Buscar pedidos">
                </div>

                <select id="orderFilter"
                        class="filter-select"
                        aria-label="Filtrar pedidos">

                    <option value="all">Todos los estados</option>

                    ${Object.entries(orderStatuses).map(
            ([value, label]) => `
                            <option value="${value}">
                                ${label}
                            </option>
                        `
        ).join("")}

                </select>

            </div>

            <div class="table-responsive">

                <table class="data-table order-table">

                    <thead>
                        <tr>
                            <th>Pedido</th>
                            <th>Cliente</th>
                            <th>Fecha</th>
                            <th>Total</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody id="ordersTable">
                        <tr>
                            <td colspan="6" class="empty-state">
                                Cargando pedidos...
                            </td>
                        </tr>
                    </tbody>

                </table>

            </div>

            <div class="module-footer">
                <span id="orderResults"></span>
            </div>

        </section>
    `;

    document.getElementById("orderSearch")
        .addEventListener("input", filterOrders);

    document.getElementById("orderFilter")
        .addEventListener("change", filterOrders);

    document.getElementById("newOrderButton")
        .addEventListener("click", openNewOrderModal);

    refreshIcons();

    await loadOrders();
}

async function loadOrders() {
    const tableBody = document.getElementById("ordersTable");

    try {
        const orders = await api.orders.getAll();

        if (currentPage !== "orders" ||
            !tableBody?.isConnected) {
            return;
        }

        ordersList = orders.sort(
            (first, second) => second.id - first.id
        );

        updateOrderSummary();
        filterOrders();

    } catch (error) {
        if (!tableBody?.isConnected) return;

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No se pudieron cargar los pedidos.
                </td>
            </tr>
        `;

        showToast(error.message, "error");
    }
}

function getOrderCustomerName(order) {
    return order.customer?.name ||
        `Cliente #${order.customerId}`;
}

function updateOrderSummary() {
    document.getElementById("orderCount").textContent =
        ordersList.length;

    const counters = {
        Pending: "pendingOrderCount",
        Confirmed: "confirmedOrderCount",
        Completed: "completedOrderCount",
        Cancelled: "cancelledOrderCount"
    };

    Object.entries(counters).forEach(([status, id]) => {
        document.getElementById(id).textContent =
            ordersList.filter(
                order => order.status === status
            ).length;
    });
}

function filterOrders() {
    const search = normalizeSearch(
        document.getElementById("orderSearch").value
    );

    const filter =
        document.getElementById("orderFilter").value;

    const filteredOrders = ordersList.filter(order => {
        const matchesSearch = [
            order.id,
            `#${order.id}`,
            `Pedido #${order.id}`,
            getOrderCustomerName(order),
            order.customer?.email
        ].some(value =>
            normalizeSearch(value).includes(search)
        );

        const matchesFilter =
            filter === "all" || order.status === filter;

        return matchesSearch && matchesFilter;
    });

    renderOrdersTable(filteredOrders);
}

function renderOrdersTable(orders) {
    const tableBody = document.getElementById("ordersTable");

    document.getElementById("orderResults").textContent =
        `Mostrando ${orders.length} de ${ordersList.length} pedidos`;

    if (orders.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No se encontraron pedidos.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = orders.map(order => {
        const canUpdate =
            order.status === "Pending" ||
            order.status === "Confirmed";

        const canDelete =
            order.status === "Pending" ||
            order.status === "Cancelled";

        return `
            <tr>
                <td>
                    <div class="order-reference">
                        <div class="order-reference-icon">
                            <i data-lucide="shopping-bag"></i>
                        </div>

                        <div>
                            <strong>Pedido #${Number(order.id)}</strong>

                            <small>
                                ${(order.orderDetails || []).length}
                                productos diferentes
                            </small>
                        </div>
                    </div>
                </td>

                <td>
                    ${escapeHtml(getOrderCustomerName(order))}
                </td>

                <td>${formatDate(order.orderDate)}</td>

                <td class="order-price">
                    ${formatCurrency(order.total)}
                </td>

                <td>${getStatusBadge(order.status)}</td>

                <td>
                    <div class="table-actions">

                        <button class="action-button view-order-action"
                                data-view-order="${Number(order.id)}"
                                title="Ver detalles"
                                aria-label="Ver detalles">

                            <i data-lucide="eye"></i>
                        </button>

                        <button class="action-button edit-action"
                                data-edit-order="${Number(order.id)}"
                                title="Cambiar estado"
                                aria-label="Cambiar estado"
                                ${canUpdate ? "" : "disabled"}>

                            <i data-lucide="pencil"></i>
                        </button>

                        <button class="action-button delete-action"
                                data-delete-order="${Number(order.id)}"
                                title="Eliminar pedido"
                                aria-label="Eliminar pedido"
                                ${canDelete ? "" : "disabled"}>

                            <i data-lucide="trash-2"></i>
                        </button>

                    </div>
                </td>
            </tr>
        `;
    }).join("");

    tableBody.querySelectorAll("[data-view-order]")
        .forEach(button => {
            button.addEventListener("click", () => {
                viewOrder(Number(button.dataset.viewOrder));
            });
        });

    tableBody.querySelectorAll("[data-edit-order]")
        .forEach(button => {
            button.addEventListener("click", () => {
                editOrder(Number(button.dataset.editOrder));
            });
        });

    tableBody.querySelectorAll("[data-delete-order]")
        .forEach(button => {
            button.addEventListener("click", () => {
                openDeleteOrderModal(
                    Number(button.dataset.deleteOrder)
                );
            });
        });

    refreshIcons();
}

function createOrderModal(title, subtitle, icon, content, wide = false) {
    if (document.querySelector(".modal-overlay")) {
        return null;
    }

    const modal = document.createElement("div");

    modal.id = "orderModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <section class="modal-card order-modal-card
                        ${wide ? "order-modal-wide" : ""}"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="orderModalTitle">

            <div class="modal-header">

                <div class="modal-heading">

                    <div class="modal-icon">
                        <i data-lucide="${icon}"></i>
                    </div>

                    <div>
                        <h2 id="orderModalTitle">${title}</h2>
                        <p>${subtitle}</p>
                    </div>

                </div>

                <button type="button"
                        class="modal-close"
                        data-close-order
                        aria-label="Cerrar ventana">

                    <i data-lucide="x"></i>
                </button>

            </div>

            ${content}

        </section>
    `;

    document.body.appendChild(modal);

    modal.querySelectorAll("[data-close-order]")
        .forEach(button => {
            button.addEventListener("click", () => {
                closeOrderModal();
            });
        });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeOrderModal();
        }
    });

    document.addEventListener(
        "keydown",
        handleOrderModalKey
    );

    refreshIcons();

    modal.querySelector(".modal-close")?.focus();

    return modal;
}

function closeOrderModal(force = false) {
    const modal = document.getElementById("orderModal");

    if (!modal) return;

    if (modal.dataset.busy === "true" && !force) {
        return;
    }

    modal.remove();

    document.removeEventListener(
        "keydown",
        handleOrderModalKey
    );

    document.getElementById("newOrderButton")?.focus();
}

function handleOrderModalKey(event) {
    if (event.key === "Escape") {
        closeOrderModal();
    }
}

function setOrderModalBusy(modal, busy) {
    modal.dataset.busy = String(busy);

    modal.querySelectorAll("button, input, select")
        .forEach(field => {
            if (busy) {
                field.dataset.wasDisabled =
                    String(field.disabled);

                field.disabled = true;
            } else {
                field.disabled =
                    field.dataset.wasDisabled === "true";

                delete field.dataset.wasDisabled;
            }
        });
}

function getOrderProductImage(product) {
    const imageUrl =
        typeof getProductImageUrl === "function"
            ? getProductImageUrl(product?.imageUrl)
            : "";

    const container = document.createElement("div");

    container.className = "product-icon order-product-image";

    if (imageUrl) {
        const image = document.createElement("img");

        image.src = imageUrl;
        image.alt = product?.name || "Producto";

        container.appendChild(image);
    } else {
        container.innerHTML = `
            <i data-lucide="flower-2"></i>
        `;
    }

    return container.outerHTML;
}

async function openNewOrderModal() {
    if (document.querySelector(".modal-overlay")) return;

    const tableBody = document.getElementById("ordersTable");
    const newButton = document.getElementById("newOrderButton");

    if (newButton.disabled) return;

    newButton.disabled = true;

    try {
        const [customers, products] = await Promise.all([
            api.customers.getAll(),
            api.products.getAll()
        ]);

        if (currentPage !== "orders" ||
            !tableBody?.isConnected) {
            return;
        }

        if (customers.length === 0) {
            showToast(
                "Debes registrar al menos un cliente.",
                "warning"
            );

            return;
        }

        const availableProducts = products.filter(
            product => product.isAvailable && product.stock > 0
        );

        if (availableProducts.length === 0) {
            showToast(
                "No hay productos disponibles con stock.",
                "warning"
            );

            return;
        }

        renderNewOrderForm(customers, availableProducts);

    } catch (error) {
        showToast(error.message, "error");

    } finally {
        newButton.disabled = false;
    }
}

function renderNewOrderForm(customers, products) {
    const selectedProducts = new Map();

    const modal = createOrderModal(
        "Nuevo pedido",
        "Selecciona un cliente y prepara su pedido floral.",
        "shopping-bag",
        `
            <form id="newOrderForm">

                <div class="form-group">

                    <label for="orderCustomer">
                        Cliente *
                    </label>

                    <select id="orderCustomer" required>

                        <option value="">
                            Selecciona un cliente
                        </option>

                        ${customers.map(customer => `
                            <option value="${Number(customer.id)}">
                                ${escapeHtml(customer.name)}
                            </option>
                        `).join("")}

                    </select>

                </div>

                <div class="order-section-heading">
                    <h3>Seleccionar productos</h3>
                    <p>Añade los productos que deseas incluir.</p>
                </div>

                <div class="search-field order-catalog-search">

                    <i data-lucide="search"></i>

                    <input type="search"
                           id="orderProductSearch"
                           placeholder="Buscar en el catálogo..."
                           aria-label="Buscar productos">

                </div>

                <div id="orderProductCatalog"
                     class="order-catalog"></div>

                <div class="order-section-heading">
                    <h3>Productos del pedido</h3>
                    <p>Indica la cantidad de cada producto.</p>
                </div>

                <div id="selectedOrderProducts"></div>

                <div class="order-total-box">

                    <div>
                        <span>Total del pedido</span>
                        <small id="orderUnitCount">0 unidades</small>
                    </div>

                    <strong id="newOrderTotal">
                        ${formatCurrency(0)}
                    </strong>

                </div>

                <div class="order-info-note">
                    <i data-lucide="info"></i>

                    <span>
                        El pedido se registrará como pendiente
                        y las unidades se descontarán del inventario.
                    </span>
                </div>

                <div class="modal-footer">

                    <button type="button"
                            class="button button-secondary"
                            data-close-order>

                        Cancelar
                    </button>

                    <button type="submit"
                            class="button button-primary"
                            id="saveOrderButton">

                        <i data-lucide="save"></i>
                        Registrar pedido
                    </button>

                </div>

            </form>
        `,
        true
    );

    if (!modal) return;

    function renderCatalog() {
        const search = normalizeSearch(
            modal.querySelector("#orderProductSearch").value
        );

        const filteredProducts = products.filter(product =>
            normalizeSearch(product.name).includes(search) ||
            normalizeSearch(product.description).includes(search)
        );

        const catalog =
            modal.querySelector("#orderProductCatalog");

        catalog.innerHTML = filteredProducts.length === 0
            ? `
                <div class="order-empty-selection">
                    No se encontraron productos.
                </div>
            `
            : filteredProducts.map(product => {
                const isSelected =
                    selectedProducts.has(product.id);

                return `
                    <div class="order-catalog-item">

                        ${getOrderProductImage(product)}

                        <div class="order-catalog-info">

                            <strong>
                                ${escapeHtml(product.name)}
                            </strong>

                            <span>
                                ${formatCurrency(product.price)}
                            </span>

                            <small>
                                ${Number(product.stock)} disponibles
                            </small>

                        </div>

                        <button type="button"
                                class="action-button add-order-product"
                                data-add-product="${Number(product.id)}"
                                aria-label="Añadir producto"
                                title="${isSelected ? "Producto añadido" : "Añadir producto"}"
                                ${isSelected ? "disabled" : ""}>

                            <i data-lucide="${isSelected ? "check" : "plus"}"></i>

                        </button>

                    </div>
                `;
            }).join("");

        catalog.querySelectorAll("[data-add-product]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    const id = Number(button.dataset.addProduct);

                    if (!selectedProducts.has(id)) {
                        selectedProducts.set(id, 1);
                    }

                    renderCatalog();
                    renderSelectedProducts();
                });
            });

        refreshIcons();
    }

    function updateTotal() {
        let total = 0;
        let units = 0;

        selectedProducts.forEach((quantity, id) => {
            const product = products.find(
                item => item.id === id
            );

            total += product.price * quantity;
            units += quantity;

            const subtotal = modal.querySelector(
                `[data-order-subtotal="${id}"]`
            );

            if (subtotal) {
                subtotal.textContent =
                    formatCurrency(product.price * quantity);
            }
        });

        modal.querySelector("#newOrderTotal").textContent =
            formatCurrency(total);

        modal.querySelector("#orderUnitCount").textContent =
            `${units} ${units === 1 ? "unidad" : "unidades"}`;

        modal.querySelector("#saveOrderButton").disabled =
            selectedProducts.size === 0;
    }

    function renderSelectedProducts() {
        const container =
            modal.querySelector("#selectedOrderProducts");

        if (selectedProducts.size === 0) {
            container.innerHTML = `
                <div class="order-empty-selection">

                    <i data-lucide="shopping-basket"></i>

                    <p>
                        Todavía no has añadido productos.
                    </p>

                </div>
            `;

            updateTotal();
            refreshIcons();

            return;
        }

        container.innerHTML = [...selectedProducts.entries()]
            .map(([id, quantity]) => {
                const product = products.find(
                    item => item.id === id
                );

                return `
                    <div class="order-selected-item">

                        ${getOrderProductImage(product)}

                        <div class="order-selected-info">
                            <strong>
                                ${escapeHtml(product.name)}
                            </strong>

                            <small>
                                ${formatCurrency(product.price)}
                                por unidad
                            </small>
                        </div>

                        <div class="order-quantity-control">

                            <button type="button"
                                    data-decrease-product="${id}"
                                    aria-label="Disminuir cantidad">

                                <i data-lucide="minus"></i>
                            </button>

                            <span>${quantity}</span>

                            <button type="button"
                                    data-increase-product="${id}"
                                    aria-label="Aumentar cantidad"
                                    ${quantity >= product.stock ? "disabled" : ""}>

                                <i data-lucide="plus"></i>
                            </button>

                        </div>

                        <strong class="order-item-subtotal"
                                data-order-subtotal="${id}">

                            ${formatCurrency(product.price * quantity)}

                        </strong>

                        <button type="button"
                                class="action-button delete-action"
                                data-remove-product="${id}"
                                aria-label="Quitar producto">

                            <i data-lucide="x"></i>

                        </button>

                    </div>
                `;
            }).join("");

        container.querySelectorAll("[data-increase-product]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    const id = Number(
                        button.dataset.increaseProduct
                    );

                    const product = products.find(
                        item => item.id === id
                    );

                    const quantity = selectedProducts.get(id);

                    if (quantity < product.stock) {
                        selectedProducts.set(id, quantity + 1);
                    }

                    renderSelectedProducts();
                });
            });

        container.querySelectorAll("[data-decrease-product]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    const id = Number(
                        button.dataset.decreaseProduct
                    );

                    const quantity = selectedProducts.get(id);

                    if (quantity > 1) {
                        selectedProducts.set(id, quantity - 1);
                    }

                    renderSelectedProducts();
                });
            });

        container.querySelectorAll("[data-remove-product]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    selectedProducts.delete(
                        Number(button.dataset.removeProduct)
                    );

                    renderCatalog();
                    renderSelectedProducts();
                });
            });

        updateTotal();
        refreshIcons();
    }

    modal.querySelector("#orderProductSearch")
        .addEventListener("input", renderCatalog);

    modal.querySelector("#newOrderForm")
        .addEventListener("submit", async event => {
            event.preventDefault();

            if (modal.dataset.busy === "true") return;

            const customerId = Number(
                modal.querySelector("#orderCustomer").value
            );

            if (!customers.some(
                customer => customer.id === customerId
            )) {
                showToast("Selecciona un cliente.", "error");
                return;
            }

            if (selectedProducts.size === 0) {
                showToast(
                    "Añade al menos un producto.",
                    "error"
                );

                return;
            }

            const orderDetails = [...selectedProducts.entries()]
                .map(([productId, quantity]) => ({
                    productId,
                    quantity
                }));

            await executeOrderAction(
                modal,
                () => api.orders.create({
                    customerId,
                    orderDetails
                }),
                "Pedido registrado correctamente."
            );
        });

    renderCatalog();
    renderSelectedProducts();

    modal.querySelector("#orderCustomer").focus();
}

async function executeOrderAction(modal, action, successMessage) {
    if (modal.dataset.busy === "true") return;

    setOrderModalBusy(modal, true);

    try {
        await action();

        closeOrderModal(true);

        showToast(successMessage, "success");

        if (currentPage === "orders") {
            await loadOrders();
        }

    } catch (error) {
        showToast(error.message, "error");

    } finally {
        if (modal.isConnected) {
            setOrderModalBusy(modal, false);
        }
    }
}

async function fetchOrderForModal(id) {
    if (document.querySelector(".modal-overlay")) {
        return null;
    }

    const tableBody = document.getElementById("ordersTable");

    try {
        const order = await api.orders.getById(id);

        if (currentPage !== "orders" ||
            !tableBody?.isConnected ||
            document.querySelector(".modal-overlay")) {
            return null;
        }

        return order;

    } catch (error) {
        showToast(error.message, "error");
        return null;
    }
}

async function viewOrder(id) {
    const order = await fetchOrderForModal(id);

    if (!order) return;

    createOrderModal(
        `Pedido #${Number(order.id)}`,
        "Consulta la información completa del pedido.",
        "clipboard-list",
        `
            <div class="order-detail-grid">

                <div class="order-detail-field">
                    <small>Cliente</small>

                    <strong>
                        ${escapeHtml(getOrderCustomerName(order))}
                    </strong>
                </div>

                <div class="order-detail-field">
                    <small>Fecha del pedido</small>
                    <strong>${formatDate(order.orderDate)}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Teléfono</small>

                    <strong>
                        ${escapeHtml(order.customer?.phone || "—")}
                    </strong>
                </div>

                <div class="order-detail-field">
                    <small>Estado</small>

                    <div>${getStatusBadge(order.status)}</div>
                </div>

            </div>

            <div class="order-section-heading">
                <h3>Productos del pedido</h3>
            </div>

            <div class="table-responsive">

                <table class="order-detail-table">

                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Cant.</th>
                            <th>Precio</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${(order.orderDetails || []).map(detail => `
                            <tr>
                                <td>
                                    <div class="order-detail-product">

                                        ${getOrderProductImage(detail.product)}

                                        <strong>
                                            ${escapeHtml(
            detail.product?.name ||
            `Producto #${detail.productId}`
        )}
                                        </strong>

                                    </div>
                                </td>

                                <td>${Number(detail.quantity)}</td>

                                <td>
                                    ${formatCurrency(detail.unitPrice)}
                                </td>

                                <td>
                                    ${formatCurrency(detail.subtotal)}
                                </td>
                            </tr>
                        `).join("")}

                    </tbody>

                </table>

            </div>

            <div class="order-total-box">
                <span>Total del pedido</span>
                <strong>${formatCurrency(order.total)}</strong>
            </div>

            <div class="modal-footer">
                <button type="button"
                        class="button button-secondary"
                        data-close-order>

                    Cerrar
                </button>
            </div>
        `,
        true
    );
}

async function editOrder(id) {
    const order = await fetchOrderForModal(id);

    if (!order) return;

    if (["Completed", "Cancelled"].includes(order.status)) {
        showToast(
            "El estado de este pedido no puede modificarse.",
            "warning"
        );

        await loadOrders();

        return;
    }

    const modal = createOrderModal(
        "Cambiar estado",
        `Actualiza el estado del pedido #${Number(order.id)}.`,
        "pencil",
        `
            <form id="editOrderForm">

                <div class="order-detail-grid">

                    <div class="order-detail-field">
                        <small>Cliente</small>

                        <strong>
                            ${escapeHtml(getOrderCustomerName(order))}
                        </strong>
                    </div>

                    <div class="order-detail-field">
                        <small>Estado actual</small>
                        <div>${getStatusBadge(order.status)}</div>
                    </div>

                </div>

                <div class="form-group">

                    <label for="newOrderStatus">
                        Nuevo estado *
                    </label>

                    <select id="newOrderStatus" required>

                        ${Object.entries(orderStatuses).map(
            ([value, label]) => `
                                <option value="${value}"
                                        ${value === order.status ? "selected" : ""}>

                                    ${label}

                                </option>
                            `
        ).join("")}

                    </select>

                </div>

                <div class="order-info-note" id="orderStatusNote">

                    <i data-lucide="info"></i>

                    <span>
                        Los pedidos completados y cancelados
                        no pueden volver a modificarse.
                    </span>

                </div>

                <div class="modal-footer">

                    <button type="button"
                            class="button button-secondary"
                            data-close-order>

                        Cancelar
                    </button>

                    <button type="submit"
                            class="button button-primary"
                            id="saveOrderStatus">

                        <i data-lucide="save"></i>
                        Guardar cambios
                    </button>

                </div>

            </form>
        `
    );

    if (!modal) return;

    const statusSelect =
        modal.querySelector("#newOrderStatus");

    const saveButton =
        modal.querySelector("#saveOrderStatus");

    const note =
        modal.querySelector("#orderStatusNote");

    function updateStatusNote() {
        const status = statusSelect.value;

        saveButton.disabled = status === order.status;

        note.classList.toggle(
            "order-warning-note",
            status === "Cancelled" || status === "Completed"
        );

        note.querySelector("span").textContent =
            status === "Cancelled"
                ? "Al cancelar, se devolverán al inventario las unidades descontadas. Esta acción es definitiva."
                : status === "Completed"
                    ? "El pedido quedará completado y no podrá volver a modificarse."
                    : "Selecciona el estado correspondiente al pedido.";
    }

    statusSelect.addEventListener("change", updateStatusNote);

    modal.querySelector("#editOrderForm")
        .addEventListener("submit", async event => {
            event.preventDefault();

            const status = statusSelect.value;

            if (!Object.hasOwn(orderStatuses, status) ||
                status === order.status) {
                return;
            }

            await executeOrderAction(
                modal,
                () => api.orders.update(id, { status }),
                "Estado del pedido actualizado correctamente."
            );
        });

    updateStatusNote();
}

function openDeleteOrderModal(id) {
    const order = ordersList.find(item => item.id === id);

    if (!order) {
        showToast("No se encontró el pedido.", "error");
        return;
    }

    if (!["Pending", "Cancelled"].includes(order.status)) {
        showToast(
            "Este pedido no puede ser eliminado.",
            "warning"
        );

        return;
    }

    const modal = createOrderModal(
        "Eliminar pedido",
        "Confirma esta acción.",
        "trash-2",
        `
            <p class="delete-modal-message">
                ¿Estás segura de que deseas eliminar
                el siguiente pedido?
            </p>

            <div class="order-delete-summary">

                <strong>Pedido #${Number(order.id)}</strong>

                <span>
                    ${escapeHtml(getOrderCustomerName(order))}
                </span>

                <strong>${formatCurrency(order.total)}</strong>

                <div>${getStatusBadge(order.status)}</div>

            </div>

            <div class="delete-warning">

                <i data-lucide="alert-triangle"></i>

                <span>
                    Esta acción no se puede deshacer.
                </span>

            </div>

            <div class="order-info-note">

                <i data-lucide="info"></i>

                <span>
                    Los pedidos con entregas asociadas
                    no pueden eliminarse. El inventario
                    se restaurará cuando corresponda.
                </span>

            </div>

            <div class="modal-footer">

                <button type="button"
                        class="button button-secondary"
                        data-close-order>

                    Cancelar
                </button>

                <button type="button"
                        class="button button-danger"
                        id="confirmDeleteOrder">

                    <i data-lucide="trash-2"></i>
                    Eliminar pedido
                </button>

            </div>
        `
    );

    if (!modal) return;

    modal.querySelector(".modal-icon")
        .classList.add("delete-modal-icon");

    modal.querySelector("#confirmDeleteOrder")
        .addEventListener("click", async () => {
            await executeOrderAction(
                modal,
                () => api.orders.delete(id),
                "Pedido eliminado correctamente."
            );
        });
}