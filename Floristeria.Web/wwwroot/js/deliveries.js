let deliveriesList = [];

const deliveryStatuses = {
    Pending: "Pendiente",
    InTransit: "En camino",
    Delivered: "Entregado",
    Cancelled: "Cancelado"
};

async function renderDeliveries() {
    pageContent.innerHTML = `
        <section class="content-card deliveries-module">

            <div class="card-header">
                <div>
                    <h2>Gestión de entregas</h2>
                    <p>Organiza los envíos de tus pedidos florales.</p>
                </div>

                <button class="button button-primary"
                        id="newDeliveryButton">
                    <i data-lucide="plus"></i>
                    Nueva entrega
                </button>
            </div>

            <div class="product-summary order-summary-grid">

                ${[
            ["Total de entregas", "deliveryCount", "truck", "pink"],
            ["Pendientes", "pendingDeliveryCount", "clock", "amber"],
            ["En camino", "transitDeliveryCount", "route", "lavender"],
            ["Entregadas", "deliveredDeliveryCount", "check-circle", "green"],
            ["Canceladas", "cancelledDeliveryCount", "x-circle", "red"]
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
                           id="deliverySearch"
                           placeholder="Buscar entrega, pedido, cliente o dirección..."
                           aria-label="Buscar entregas">
                </div>

                <select id="deliveryFilter"
                        class="filter-select"
                        aria-label="Filtrar entregas">

                    <option value="all">Todos los estados</option>

                    ${Object.entries(deliveryStatuses).map(
            ([value, label]) => `
                            <option value="${value}">${label}</option>
                        `
        ).join("")}

                </select>

            </div>

            <div class="table-responsive">

                <table class="data-table delivery-table">

                    <thead>
                        <tr>
                            <th>Entrega</th>
                            <th>Cliente</th>
                            <th>Dirección</th>
                            <th>Fecha programada</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody id="deliveriesTable">
                        <tr>
                            <td colspan="6" class="empty-state">
                                Cargando entregas...
                            </td>
                        </tr>
                    </tbody>

                </table>

            </div>

            <div class="module-footer">
                <span id="deliveryResults"></span>
            </div>

        </section>
    `;

    document.getElementById("deliverySearch")
        .addEventListener("input", filterDeliveries);

    document.getElementById("deliveryFilter")
        .addEventListener("change", filterDeliveries);

    document.getElementById("newDeliveryButton")
        .addEventListener("click", openNewDeliveryModal);

    refreshIcons();

    await loadDeliveries();
}

async function loadDeliveries() {
    const tableBody = document.getElementById("deliveriesTable");

    try {
        const deliveries = await api.deliveries.getAll();

        if (currentPage !== "deliveries" ||
            !tableBody?.isConnected) {
            return;
        }

        deliveriesList = deliveries.sort(
            (first, second) => second.id - first.id
        );

        updateDeliverySummary();
        filterDeliveries();

    } catch (error) {
        if (!tableBody?.isConnected) return;

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No se pudieron cargar las entregas.
                </td>
            </tr>
        `;

        showToast(error.message, "error");
    }
}

function getDeliveryCustomerName(delivery) {
    return delivery.order?.customer?.name ||
        `Pedido #${delivery.orderId}`;
}

function parseDeliveryDate(value) {
    if (!value) return null;

    const dateValue = String(value);

    const hasTimeZone =
        /(?:Z|[+-]\d{2}:\d{2})$/i.test(dateValue);

    const date = new Date(
        hasTimeZone ? dateValue : `${dateValue}Z`
    );

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDeliveryDateTime(value) {
    const date = parseDeliveryDate(value);

    if (!date) return "—";

    return date.toLocaleString("es-DO", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

function toDeliveryLocalInput(date) {
    const localDate = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
}

function updateDeliverySummary() {
    document.getElementById("deliveryCount").textContent =
        deliveriesList.length;

    const counters = {
        Pending: "pendingDeliveryCount",
        InTransit: "transitDeliveryCount",
        Delivered: "deliveredDeliveryCount",
        Cancelled: "cancelledDeliveryCount"
    };

    Object.entries(counters).forEach(([status, id]) => {
        document.getElementById(id).textContent =
            deliveriesList.filter(
                delivery => delivery.status === status
            ).length;
    });
}

function filterDeliveries() {
    const search = normalizeSearch(
        document.getElementById("deliverySearch").value
    );

    const filter =
        document.getElementById("deliveryFilter").value;

    const filtered = deliveriesList.filter(delivery => {
        const matchesSearch = [
            delivery.id,
            `#${delivery.id}`,
            `Entrega #${delivery.id}`,
            `Pedido #${delivery.orderId}`,
            delivery.orderId,
            getDeliveryCustomerName(delivery),
            delivery.address
        ].some(value =>
            normalizeSearch(value).includes(search)
        );

        const matchesFilter =
            filter === "all" || delivery.status === filter;

        return matchesSearch && matchesFilter;
    });

    renderDeliveriesTable(filtered);
}

function renderDeliveriesTable(deliveries) {
    const tableBody =
        document.getElementById("deliveriesTable");

    document.getElementById("deliveryResults").textContent =
        `Mostrando ${deliveries.length} de ${deliveriesList.length} entregas`;

    if (deliveries.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No se encontraron entregas.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = deliveries.map(delivery => {
        const canUpdate =
            ["Pending", "InTransit"].includes(delivery.status);

        const canDelete =
            delivery.status !== "Delivered";

        return `
            <tr>
                <td>
                    <div class="order-reference">

                        <div class="order-reference-icon delivery-reference-icon">
                            <i data-lucide="truck"></i>
                        </div>

                        <div>
                            <strong>Entrega #${Number(delivery.id)}</strong>
                            <small>Pedido #${Number(delivery.orderId)}</small>
                        </div>

                    </div>
                </td>

                <td>
                    ${escapeHtml(getDeliveryCustomerName(delivery))}
                </td>

                <td>
                    <div class="delivery-address">
                        <i data-lucide="map-pin"></i>
                        <span>${escapeHtml(delivery.address)}</span>
                    </div>
                </td>

                <td>
                    <div class="delivery-date">
                        <i data-lucide="calendar-clock"></i>
                        <span>
                            ${formatDeliveryDateTime(delivery.scheduledDate)}
                        </span>
                    </div>
                </td>

                <td>${getStatusBadge(delivery.status)}</td>

                <td>
                    <div class="table-actions">

                        <button class="action-button view-order-action"
                                data-view-delivery="${Number(delivery.id)}"
                                title="Ver detalles"
                                aria-label="Ver detalles">
                            <i data-lucide="eye"></i>
                        </button>

                        <button class="action-button edit-action"
                                data-edit-delivery="${Number(delivery.id)}"
                                title="Editar entrega"
                                aria-label="Editar entrega"
                                ${canUpdate ? "" : "disabled"}>
                            <i data-lucide="pencil"></i>
                        </button>

                        <button class="action-button delete-action"
                                data-delete-delivery="${Number(delivery.id)}"
                                title="Eliminar entrega"
                                aria-label="Eliminar entrega"
                                ${canDelete ? "" : "disabled"}>
                            <i data-lucide="trash-2"></i>
                        </button>

                    </div>
                </td>
            </tr>
        `;
    }).join("");

    tableBody.querySelectorAll("[data-view-delivery]")
        .forEach(button => {
            button.addEventListener("click", () => {
                viewDelivery(Number(button.dataset.viewDelivery));
            });
        });

    tableBody.querySelectorAll("[data-edit-delivery]")
        .forEach(button => {
            button.addEventListener("click", () => {
                editDelivery(Number(button.dataset.editDelivery));
            });
        });

    tableBody.querySelectorAll("[data-delete-delivery]")
        .forEach(button => {
            button.addEventListener("click", () => {
                openDeleteDeliveryModal(
                    Number(button.dataset.deleteDelivery)
                );
            });
        });

    refreshIcons();
}

function createDeliveryModal(title, subtitle, icon, content) {
    if (document.querySelector(".modal-overlay")) {
        return null;
    }

    const modal = document.createElement("div");

    modal.id = "deliveryModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <section class="modal-card delivery-modal-card"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="deliveryModalTitle">

            <div class="modal-header">

                <div class="modal-heading">

                    <div class="modal-icon">
                        <i data-lucide="${icon}"></i>
                    </div>

                    <div>
                        <h2 id="deliveryModalTitle">${title}</h2>
                        <p>${subtitle}</p>
                    </div>

                </div>

                <button type="button"
                        class="modal-close"
                        data-close-delivery
                        aria-label="Cerrar ventana">
                    <i data-lucide="x"></i>
                </button>

            </div>

            ${content}

        </section>
    `;

    document.body.appendChild(modal);

    modal.querySelectorAll("[data-close-delivery]")
        .forEach(button => {
            button.addEventListener("click", () => {
                closeDeliveryModal();
            });
        });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeDeliveryModal();
        }
    });

    document.addEventListener(
        "keydown", handleDeliveryModalKey
    );

    refreshIcons();

    modal.querySelector(".modal-close")?.focus();

    return modal;
}

function closeDeliveryModal(force = false) {
    const modal = document.getElementById("deliveryModal");

    if (!modal) return;

    if (modal.dataset.busy === "true" && !force) {
        return;
    }

    modal.remove();

    document.removeEventListener(
        "keydown", handleDeliveryModalKey
    );

    document.getElementById("newDeliveryButton")?.focus();
}

function handleDeliveryModalKey(event) {
    if (event.key === "Escape") {
        closeDeliveryModal();
    }
}

function setDeliveryModalBusy(modal, busy) {
    modal.dataset.busy = String(busy);

    modal.querySelectorAll("button, input, select, textarea")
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

async function executeDeliveryAction(
    modal, action, successMessage
) {
    if (modal.dataset.busy === "true") return;

    setDeliveryModalBusy(modal, true);

    try {
        await action();

        closeDeliveryModal(true);

        showToast(successMessage, "success");

        if (currentPage === "deliveries") {
            await loadDeliveries();
        }

    } catch (error) {
        showToast(error.message, "error");

    } finally {
        if (modal.isConnected) {
            setDeliveryModalBusy(modal, false);
        }
    }
}

async function openNewDeliveryModal() {
    if (document.querySelector(".modal-overlay")) return;

    const button = document.getElementById("newDeliveryButton");
    const tableBody = document.getElementById("deliveriesTable");

    if (button.disabled) return;

    button.disabled = true;

    try {
        const [orders, deliveries] = await Promise.all([
            api.orders.getAll(),
            api.deliveries.getAll()
        ]);

        if (currentPage !== "deliveries" ||
            !tableBody?.isConnected) {
            return;
        }

        const assignedOrders = new Set(
            deliveries.map(delivery => delivery.orderId)
        );

        const eligibleOrders = orders.filter(order =>
            order.status !== "Cancelled" &&
            !assignedOrders.has(order.id)
        ).sort((first, second) => second.id - first.id);

        if (eligibleOrders.length === 0) {
            showToast(
                "No hay pedidos disponibles para registrar una entrega.",
                "warning"
            );

            return;
        }

        renderNewDeliveryForm(eligibleOrders);

    } catch (error) {
        showToast(error.message, "error");

    } finally {
        button.disabled = false;
    }
}

function renderNewDeliveryForm(orders) {
    const suggestedDate = new Date(
        Date.now() + 60 * 60 * 1000
    );

    const modal = createDeliveryModal(
        "Nueva entrega",
        "Programa el envío de un pedido floral.",
        "truck",
        `
            <form id="newDeliveryForm">

                <div class="form-group">

                    <label for="deliveryOrder">Pedido *</label>

                    <select id="deliveryOrder" required>

                        <option value="">
                            Selecciona un pedido
                        </option>

                        ${orders.map(order => `
                            <option value="${Number(order.id)}">
                                Pedido #${Number(order.id)} -
                                ${escapeHtml(order.customer?.name || "Cliente")} -
                                ${formatCurrency(order.total)}
                            </option>
                        `).join("")}

                    </select>

                </div>

                <div id="deliveryOrderPreview"
                     class="delivery-order-preview"
                     hidden>
                </div>

                <div class="form-group">

                    <label for="deliveryAddress">
                        Dirección de entrega *
                    </label>

                    <textarea id="deliveryAddress"
                              maxlength="250"
                              rows="3"
                              required
                              placeholder="Calle, sector, municipio y referencias">
                    </textarea>

                    <small class="delivery-field-note">
                        Puedes utilizar la dirección del cliente o indicar otra.
                    </small>

                </div>

                <div class="form-group">

                    <label for="deliveryScheduledDate">
                        Fecha y hora programada *
                    </label>

                    <input type="datetime-local"
                           id="deliveryScheduledDate"
                           value="${toDeliveryLocalInput(suggestedDate)}"
                           min="${toDeliveryLocalInput(new Date())}"
                           required>

                </div>

                <div class="order-info-note">
                    <i data-lucide="info"></i>
                    <span>
                        La entrega se registrará como pendiente.
                        Cada pedido puede tener una sola entrega asociada.
                    </span>
                </div>

                <div class="modal-footer">

                    <button type="button"
                            class="button button-secondary"
                            data-close-delivery>
                        Cancelar
                    </button>

                    <button type="submit"
                            class="button button-primary">
                        <i data-lucide="save"></i>
                        Registrar entrega
                    </button>

                </div>

            </form>
        `
    );

    if (!modal) return;

    const orderSelect =
        modal.querySelector("#deliveryOrder");

    const addressInput =
        modal.querySelector("#deliveryAddress");

    const dateInput =
        modal.querySelector("#deliveryScheduledDate");

    const preview =
        modal.querySelector("#deliveryOrderPreview");

    addressInput.value = "";

    orderSelect.addEventListener("change", () => {
        const order = orders.find(
            item => item.id === Number(orderSelect.value)
        );

        if (!order) {
            preview.hidden = true;
            addressInput.value = "";
            return;
        }

        addressInput.value =
            order.customer?.address || "";

        preview.hidden = false;

        preview.innerHTML = `
            <div class="delivery-preview-icon">
                <i data-lucide="shopping-bag"></i>
            </div>

            <div class="delivery-preview-info">
                <strong>
                    ${escapeHtml(order.customer?.name || "Cliente")}
                </strong>

                <small>
                    ${escapeHtml(order.customer?.phone || "Sin teléfono")}
                </small>

                <small>
                    ${(order.orderDetails || []).reduce(
            (total, detail) => total + Number(detail.quantity),
            0
        )} unidades
                </small>
            </div>

            <div class="delivery-preview-total">
                <strong>${formatCurrency(order.total)}</strong>
                ${getStatusBadge(order.status)}
            </div>
        `;

        refreshIcons();
    });

    modal.querySelector("#newDeliveryForm")
        .addEventListener("submit", async event => {
            event.preventDefault();

            const orderId = Number(orderSelect.value);
            const address = addressInput.value.trim();
            const date = new Date(dateInput.value);

            if (!orders.some(order => order.id === orderId)) {
                showToast("Selecciona un pedido.", "error");
                return;
            }

            if (!address || address.length > 250) {
                showToast("Introduce una dirección válida.", "error");
                return;
            }

            if (Number.isNaN(date.getTime()) ||
                date <= new Date()) {
                showToast(
                    "La fecha programada debe ser futura.",
                    "error"
                );

                return;
            }

            await executeDeliveryAction(
                modal,
                () => api.deliveries.create({
                    orderId,
                    address,
                    scheduledDate: date.toISOString()
                }),
                "Entrega registrada correctamente."
            );
        });

    orderSelect.focus();
}

async function fetchDeliveryForModal(id) {
    if (document.querySelector(".modal-overlay")) {
        return null;
    }

    const tableBody =
        document.getElementById("deliveriesTable");

    try {
        const delivery = await api.deliveries.getById(id);

        if (currentPage !== "deliveries" ||
            !tableBody?.isConnected ||
            document.querySelector(".modal-overlay")) {
            return null;
        }

        return delivery;

    } catch (error) {
        showToast(error.message, "error");
        return null;
    }
}

async function viewDelivery(id) {
    const delivery = await fetchDeliveryForModal(id);

    if (!delivery) return;

    createDeliveryModal(
        `Entrega #${Number(delivery.id)}`,
        "Consulta la información completa del envío.",
        "clipboard-list",
        `
            <div class="order-detail-grid">

                <div class="order-detail-field">
                    <small>Pedido asociado</small>
                    <strong>Pedido #${Number(delivery.orderId)}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Cliente</small>
                    <strong>
                        ${escapeHtml(getDeliveryCustomerName(delivery))}
                    </strong>
                </div>

                <div class="order-detail-field">
                    <small>Teléfono</small>
                    <strong>
                        ${escapeHtml(delivery.order?.customer?.phone || "—")}
                    </strong>
                </div>

                <div class="order-detail-field">
                    <small>Estado de la entrega</small>
                    <div>${getStatusBadge(delivery.status)}</div>
                </div>

                <div class="order-detail-field">
                    <small>Fecha programada</small>
                    <strong>
                        ${formatDeliveryDateTime(delivery.scheduledDate)}
                    </strong>
                </div>

                <div class="order-detail-field">
                    <small>Fecha de entrega real</small>
                    <strong>
                        ${delivery.deliveredDate
            ? formatDeliveryDateTime(delivery.deliveredDate)
            : "Todavía no entregado"}
                    </strong>
                </div>

                <div class="order-detail-field delivery-full-field">
                    <small>Dirección de entrega</small>
                    <strong>
                        ${escapeHtml(delivery.address)}
                    </strong>
                </div>

                <div class="order-detail-field">
                    <small>Estado del pedido</small>
                    <div>
                        ${getStatusBadge(delivery.order?.status)}
                    </div>
                </div>

                <div class="order-detail-field">
                    <small>Total del pedido</small>
                    <strong>
                        ${formatCurrency(delivery.order?.total)}
                    </strong>
                </div>

            </div>

            <div class="modal-footer">
                <button type="button"
                        class="button button-secondary"
                        data-close-delivery>
                    Cerrar
                </button>
            </div>
        `
    );
}

async function editDelivery(id) {
    const delivery = await fetchDeliveryForModal(id);

    if (!delivery) return;

    if (["Delivered", "Cancelled"].includes(delivery.status)) {
        showToast(
            "Esta entrega ya no puede modificarse.",
            "warning"
        );

        await loadDeliveries();
        return;
    }

    const canEditDetails = delivery.status === "Pending";

    const originalDate =
        parseDeliveryDate(delivery.scheduledDate);

    const originalInputValue = originalDate
        ? toDeliveryLocalInput(originalDate)
        : "";

    const modal = createDeliveryModal(
        "Editar entrega",
        `Actualiza la entrega #${Number(delivery.id)}.`,
        "pencil",
        `
            <form id="editDeliveryForm">

                <div class="order-detail-grid">

                    <div class="order-detail-field">
                        <small>Pedido asociado</small>
                        <strong>
                            Pedido #${Number(delivery.orderId)}
                        </strong>
                    </div>

                    <div class="order-detail-field">
                        <small>Estado actual</small>
                        <div>${getStatusBadge(delivery.status)}</div>
                    </div>

                </div>

                <div class="form-group">

                    <label for="editDeliveryAddress">
                        Dirección de entrega *
                    </label>

                    <textarea id="editDeliveryAddress"
                              rows="3"
                              maxlength="250"
                              required
                              ${canEditDetails ? "" : "disabled"}>
                    </textarea>

                </div>

                <div class="form-group">

                    <label for="editDeliveryDate">
                        Fecha y hora programada *
                    </label>

                    <input type="datetime-local"
                           id="editDeliveryDate"
                           value="${originalInputValue}"
                           required
                           ${canEditDetails ? "" : "disabled"}>

                </div>

                <div class="form-group">

                    <label for="editDeliveryStatus">
                        Estado de la entrega *
                    </label>

                    <select id="editDeliveryStatus" required>

                        ${Object.entries(deliveryStatuses).map(
            ([value, label]) => `
                                <option value="${value}"
                                        ${value === delivery.status ? "selected" : ""}>
                                    ${label}
                                </option>
                            `
        ).join("")}

                    </select>

                </div>

                <div class="order-info-note"
                     id="deliveryStatusNote">

                    <i data-lucide="info"></i>
                    <span></span>

                </div>

                <div class="modal-footer">

                    <button type="button"
                            class="button button-secondary"
                            data-close-delivery>
                        Cancelar
                    </button>

                    <button type="submit"
                            class="button button-primary"
                            id="saveDeliveryChanges">
                        <i data-lucide="save"></i>
                        Guardar cambios
                    </button>

                </div>

            </form>
        `
    );

    if (!modal) return;

    const addressInput =
        modal.querySelector("#editDeliveryAddress");

    const dateInput =
        modal.querySelector("#editDeliveryDate");

    const statusSelect =
        modal.querySelector("#editDeliveryStatus");

    const saveButton =
        modal.querySelector("#saveDeliveryChanges");

    const note =
        modal.querySelector("#deliveryStatusNote");

    addressInput.value = delivery.address;

    function updateFormState() {
        const status = statusSelect.value;

        const hasChanges =
            status !== delivery.status ||
            addressInput.value.trim() !== delivery.address ||
            dateInput.value !== originalInputValue;

        saveButton.disabled = !hasChanges;

        note.classList.toggle(
            "order-warning-note",
            status === "Delivered" || status === "Cancelled"
        );

        note.querySelector("span").textContent =
            status === "Delivered"
                ? "El pedido asociado se marcará como completado y se registrará la fecha real de entrega. Esta acción es definitiva."
                : status === "Cancelled"
                    ? "La entrega quedará cancelada. El pedido y el inventario no se modificarán."
                    : canEditDetails
                        ? "Puedes actualizar la dirección, la fecha programada y el estado."
                        : "La entrega está en camino. Solo puedes modificar su estado.";
    }

    addressInput.addEventListener("input", updateFormState);
    dateInput.addEventListener("input", updateFormState);
    statusSelect.addEventListener("change", updateFormState);

    modal.querySelector("#editDeliveryForm")
        .addEventListener("submit", async event => {
            event.preventDefault();

            const status = statusSelect.value;
            const address = addressInput.value.trim();

            if (!Object.hasOwn(deliveryStatuses, status)) {
                return;
            }

            const data = { status };

            if (canEditDetails) {
                if (!address || address.length > 250) {
                    showToast(
                        "Introduce una dirección válida.",
                        "error"
                    );

                    return;
                }

                if (address !== delivery.address) {
                    data.address = address;
                }

                if (dateInput.value !== originalInputValue) {
                    const date = new Date(dateInput.value);

                    if (Number.isNaN(date.getTime()) ||
                        date <= new Date()) {
                        showToast(
                            "La nueva fecha debe ser futura.",
                            "error"
                        );

                        return;
                    }

                    data.scheduledDate = date.toISOString();
                }
            }

            await executeDeliveryAction(
                modal,
                () => api.deliveries.update(id, data),
                status === "Delivered"
                    ? "Entrega completada. El pedido también fue actualizado."
                    : "Entrega actualizada correctamente."
            );
        });

    updateFormState();
}

function openDeleteDeliveryModal(id) {
    const delivery = deliveriesList.find(
        item => item.id === id
    );

    if (!delivery) {
        showToast("No se encontró la entrega.", "error");
        return;
    }

    if (delivery.status === "Delivered") {
        showToast(
            "Las entregas realizadas no pueden eliminarse.",
            "warning"
        );

        return;
    }

    const modal = createDeliveryModal(
        "Eliminar entrega",
        "Confirma esta acción.",
        "trash-2",
        `
            <p class="delete-modal-message">
                ¿Estás segura de que deseas eliminar
                la siguiente entrega?
            </p>

            <div class="order-delete-summary">

                <strong>Entrega #${Number(delivery.id)}</strong>

                <span>
                    Pedido #${Number(delivery.orderId)}
                </span>

                <span>
                    ${escapeHtml(getDeliveryCustomerName(delivery))}
                </span>

                <span>${escapeHtml(delivery.address)}</span>

                <div>${getStatusBadge(delivery.status)}</div>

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
                    El pedido asociado permanecerá registrado.
                    El inventario no será modificado.
                </span>
            </div>

            <div class="modal-footer">

                <button type="button"
                        class="button button-secondary"
                        data-close-delivery>
                    Cancelar
                </button>

                <button type="button"
                        class="button button-danger"
                        id="confirmDeleteDelivery">
                    <i data-lucide="trash-2"></i>
                    Eliminar entrega
                </button>

            </div>
        `
    );

    if (!modal) return;

    modal.querySelector(".modal-icon")
        .classList.add("delete-modal-icon");

    modal.querySelector("#confirmDeleteDelivery")
        .addEventListener("click", async () => {
            await executeDeliveryAction(
                modal,
                () => api.deliveries.delete(id),
                "Entrega eliminada correctamente."
            );
        });
}