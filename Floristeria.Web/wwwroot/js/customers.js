let customersList = [];

async function renderCustomers() {
    pageContent.innerHTML = `
        <section class="content-card customers-module">

            <div class="card-header">
                <div>
                    <h2>Directorio de clientes</h2>
                    <p>Gestiona la información de tus clientes.</p>
                </div>

                <button class="button button-primary"
                        id="newCustomerButton">
                    <i data-lucide="user-plus"></i>
                    Nuevo cliente
                </button>
            </div>

            <div class="product-summary">

                <div class="product-summary-card">
                    <div class="stat-icon pink">
                        <i data-lucide="users"></i>
                    </div>
                    <div>
                        <p>Total de clientes</p>
                        <h3 id="customerCount">—</h3>
                    </div>
                </div>

                <div class="product-summary-card">
                    <div class="stat-icon green">
                        <i data-lucide="map-pin"></i>
                    </div>
                    <div>
                        <p>Con dirección</p>
                        <h3 id="customerAddressCount">—</h3>
                    </div>
                </div>

                <div class="product-summary-card">
                    <div class="stat-icon pink">
                        <i data-lucide="map-pin-off"></i>
                    </div>
                    <div>
                        <p>Sin dirección</p>
                        <h3 id="customerNoAddressCount">—</h3>
                    </div>
                </div>

            </div>

            <div class="module-toolbar">

                <div class="search-field">
                    <i data-lucide="search"></i>

                    <input type="search"
                           id="customerSearch"
                           placeholder="Buscar por nombre, correo o teléfono..."
                           aria-label="Buscar clientes">
                </div>

                <select id="customerFilter"
                        class="filter-select"
                        aria-label="Filtrar clientes">

                    <option value="all">Todos los clientes</option>
                    <option value="with-address">Con dirección</option>
                    <option value="without-address">Sin dirección</option>

                </select>

            </div>

            <div class="table-responsive">

                <table class="data-table customer-table">

                    <thead>
                        <tr>
                            <th>Cliente</th>
                            <th>Teléfono</th>
                            <th>Dirección</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody id="customersTable">
                        <tr>
                            <td colspan="4" class="empty-state">
                                Cargando clientes...
                            </td>
                        </tr>
                    </tbody>

                </table>

            </div>

            <div class="module-footer">
                <span id="customerResults"></span>
            </div>

        </section>
    `;

    document.getElementById("customerSearch")
        .addEventListener("input", filterCustomers);

    document.getElementById("customerFilter")
        .addEventListener("change", filterCustomers);

    document.getElementById("newCustomerButton")
        .addEventListener("click", () => openCustomerModal());

    refreshIcons();

    await loadCustomers();
}

async function loadCustomers() {
    const tableBody = document.getElementById("customersTable");

    try {
        const customers = await api.customers.getAll();

        if (currentPage !== "customers" ||
            !tableBody?.isConnected) {
            return;
        }

        customersList = customers;

        updateCustomerSummary();
        filterCustomers();

    } catch (error) {
        if (currentPage !== "customers" ||
            !tableBody?.isConnected) {
            return;
        }

        tableBody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    No se pudieron cargar los clientes.
                </td>
            </tr>
        `;

        showToast(error.message, "error");
    }
}

function customerHasAddress(customer) {
    return Boolean(customer.address?.trim());
}

function updateCustomerSummary() {
    const withAddress = customersList.filter(
        customerHasAddress
    ).length;

    document.getElementById("customerCount").textContent =
        customersList.length;

    document.getElementById("customerAddressCount").textContent =
        withAddress;

    document.getElementById("customerNoAddressCount").textContent =
        customersList.length - withAddress;
}

function getCustomerInitials(name) {
    const words = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (words.length === 0) {
        return "?";
    }

    if (words.length === 1) {
        return words[0].slice(0, 2).toUpperCase();
    }

    return (
        words[0][0] +
        words[words.length - 1][0]
    ).toUpperCase();
}

function getCustomerAvatar(customer) {
    const colors = ["rose", "sage", "cream", "lavender"];

    const color = colors[
        Math.abs(Number(customer.id) || 0) % colors.length
    ];

    return `
        <div class="customer-avatar ${color}"
             aria-hidden="true">
            ${escapeHtml(getCustomerInitials(customer.name))}
        </div>
    `;
}

function filterCustomers() {
    const search = normalizeSearch(
        document.getElementById("customerSearch").value
    );

    const filter =
        document.getElementById("customerFilter").value;

    const filteredCustomers = customersList.filter(customer => {
        const matchesSearch = [
            customer.name,
            customer.email,
            customer.phone,
            customer.address
        ].some(value =>
            normalizeSearch(value).includes(search)
        );

        const hasAddress = customerHasAddress(customer);

        const matchesFilter =
            filter === "all" ||
            (filter === "with-address" && hasAddress) ||
            (filter === "without-address" && !hasAddress);

        return matchesSearch && matchesFilter;
    });

    renderCustomersTable(filteredCustomers);
}

function renderCustomersTable(customers) {
    const tableBody = document.getElementById("customersTable");

    document.getElementById("customerResults").textContent =
        `Mostrando ${customers.length} de ${customersList.length} clientes`;

    if (customers.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    No se encontraron clientes.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = customers.map(customer => `
        <tr>

            <td>
                <div class="customer-info">

                    ${getCustomerAvatar(customer)}

                    <div class="customer-details">
                        <strong>
                            ${escapeHtml(customer.name)}
                        </strong>

                        <small>
                            ${escapeHtml(customer.email)}
                        </small>
                    </div>

                </div>
            </td>

            <td>
                <div class="customer-contact">
                    <i data-lucide="phone"></i>
                    <span>${escapeHtml(customer.phone)}</span>
                </div>
            </td>

            <td>
                ${customerHasAddress(customer)
            ? `
                        <div class="customer-address">
                            <i data-lucide="map-pin"></i>
                            <span>
                                ${escapeHtml(customer.address)}
                            </span>
                        </div>
                    `
            : `
                        <span class="customer-no-address">
                            Sin dirección
                        </span>
                    `
        }
            </td>

            <td>
                <div class="table-actions">

                    <button class="action-button edit-action"
                            data-edit-customer="${Number(customer.id)}"
                            title="Editar cliente"
                            aria-label="Editar cliente">

                        <i data-lucide="pencil"></i>

                    </button>

                    <button class="action-button delete-action"
                            data-delete-customer="${Number(customer.id)}"
                            title="Eliminar cliente"
                            aria-label="Eliminar cliente">

                        <i data-lucide="trash-2"></i>

                    </button>

                </div>
            </td>

        </tr>
    `).join("");

    tableBody.querySelectorAll("[data-edit-customer]")
        .forEach(button => {
            button.addEventListener("click", () => {
                editCustomer(
                    Number(button.dataset.editCustomer)
                );
            });
        });

    tableBody.querySelectorAll("[data-delete-customer]")
        .forEach(button => {
            button.addEventListener("click", () => {
                openDeleteCustomerModal(
                    Number(button.dataset.deleteCustomer)
                );
            });
        });

    refreshIcons();
}

async function editCustomer(id) {
    if (document.querySelector(".modal-overlay")) {
        return;
    }

    const tableBody = document.getElementById("customersTable");

    try {
        const customer = await api.customers.getById(id);

        if (currentPage === "customers" &&
            tableBody?.isConnected) {
            openCustomerModal(customer);
        }

    } catch (error) {
        showToast(error.message, "error");
    }
}

function openCustomerModal(customer = null) {
    if (document.querySelector(".modal-overlay")) {
        return;
    }

    const isEditing = customer !== null;

    const modal = document.createElement("div");

    modal.id = "customerModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <section class="modal-card customer-modal-card"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="customerModalTitle">

            <div class="modal-header">

                <div class="modal-heading">

                    <div class="modal-icon">
                        <i data-lucide="${isEditing ? "pencil" : "user-plus"}"></i>
                    </div>

                    <div>
                        <h2 id="customerModalTitle">
                            ${isEditing ? "Editar cliente" : "Nuevo cliente"}
                        </h2>

                        <p>
                            ${isEditing
            ? "Actualiza la información de contacto."
            : "Añade un cliente a tu directorio."}
                        </p>
                    </div>

                </div>

                <button type="button"
                        class="modal-close"
                        id="closeCustomerModal"
                        aria-label="Cerrar formulario">

                    <i data-lucide="x"></i>

                </button>

            </div>

            <form id="customerForm">

                <div class="form-group">

                    <label for="customerName">
                        Nombre completo *
                    </label>

                    <input type="text"
                           id="customerName"
                           placeholder="Ej. Laura Méndez"
                           maxlength="100"
                           autocomplete="name"
                           required>

                </div>

                <div class="form-group">

                    <label for="customerEmail">
                        Correo electrónico *
                    </label>

                    <input type="email"
                           id="customerEmail"
                           placeholder="Ej. laura@correo.com"
                           maxlength="150"
                           autocomplete="email"
                           required>

                </div>

                <div class="form-group">

                    <label for="customerPhone">
                        Teléfono *
                    </label>

                    <input type="tel"
                           id="customerPhone"
                           placeholder="Ej. 809-555-0123"
                           maxlength="20"
                           autocomplete="tel"
                           required>

                </div>

                <div class="form-group">

                    <label for="customerAddress">
                        Dirección
                        <span class="optional-label">
                            (Opcional)
                        </span>
                    </label>

                    <textarea id="customerAddress"
                              rows="3"
                              maxlength="250"
                              autocomplete="street-address"
                              placeholder="Ej. Calle, sector y municipio"></textarea>

                </div>

                <div class="customer-form-note">
                    <i data-lucide="info"></i>
                    <span>
                        Los campos marcados con * son obligatorios.
                    </span>
                </div>

                <div class="modal-footer">

                    <button type="button"
                            class="button button-secondary"
                            id="cancelCustomerButton">

                        Cancelar

                    </button>

                    <button type="submit"
                            class="button button-primary"
                            id="saveCustomerButton">

                        <i data-lucide="save"></i>

                        ${isEditing
            ? "Guardar cambios"
            : "Guardar cliente"}

                    </button>

                </div>

            </form>

        </section>
    `;

    document.body.appendChild(modal);

    if (isEditing) {
        document.getElementById("customerName").value =
            customer.name ?? "";

        document.getElementById("customerEmail").value =
            customer.email ?? "";

        document.getElementById("customerPhone").value =
            customer.phone ?? "";

        document.getElementById("customerAddress").value =
            customer.address ?? "";
    }

    document.getElementById("closeCustomerModal")
        .addEventListener("click", () => closeCustomerModal());

    document.getElementById("cancelCustomerButton")
        .addEventListener("click", () => closeCustomerModal());

    document.getElementById("customerForm")
        .addEventListener("submit", event => {
            saveCustomer(
                event,
                isEditing ? customer.id : null
            );
        });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeCustomerModal();
        }
    });

    document.addEventListener(
        "keydown",
        handleCustomerModalKey
    );

    refreshIcons();

    document.getElementById("customerName").focus({
        preventScroll: true
    });
}

function closeCustomerModal(force = false) {
    const modal = document.getElementById("customerModal");

    const saveButton =
        document.getElementById("saveCustomerButton");

    if (!modal) return;

    if (saveButton?.disabled && force !== true) return;

    modal.remove();

    document.removeEventListener(
        "keydown",
        handleCustomerModalKey
    );

    document.getElementById("newCustomerButton")?.focus();
}

function handleCustomerModalKey(event) {
    if (event.key === "Escape") {
        closeCustomerModal();
    }
}

async function saveCustomer(event, customerId = null) {
    event.preventDefault();

    const isEditing = customerId !== null;

    const saveButton =
        document.getElementById("saveCustomerButton");

    const form = document.getElementById("customerForm");

    if (!saveButton || saveButton.disabled) return;

    const customer = {
        name: document.getElementById("customerName")
            .value.trim(),

        email: document.getElementById("customerEmail")
            .value.trim().toLowerCase(),

        phone: document.getElementById("customerPhone")
            .value.trim(),

        address: document.getElementById("customerAddress")
            .value.trim() || null
    };

    if (!customer.name || customer.name.length > 100) {
        showToast(
            "Ingresa un nombre válido para el cliente.",
            "error"
        );

        return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(customer.email) ||
        customer.email.length > 150) {

        showToast(
            "Ingresa un correo electrónico válido.",
            "error"
        );

        return;
    }

    const phoneDigits = customer.phone.replace(/\D/g, "");
    const phonePattern = /^\+?[\d\s().-]+$/;

    if (!phonePattern.test(customer.phone) ||
        phoneDigits.length < 7 ||
        phoneDigits.length > 15 ||
        customer.phone.length > 20) {

        showToast(
            "Ingresa un número de teléfono válido.",
            "error"
        );

        return;
    }

    if (customer.address &&
        customer.address.length > 250) {

        showToast(
            "La dirección no puede superar los 250 caracteres.",
            "error"
        );

        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Guardando...";

    const fields = form.querySelectorAll("input, textarea");

    fields.forEach(field => {
        field.disabled = true;
    });

    try {
        if (isEditing) {
            await api.customers.update(customerId, customer);
        } else {
            await api.customers.create(customer);
        }

        closeCustomerModal(true);

        showToast(
            isEditing
                ? "Cliente actualizado correctamente."
                : "Cliente registrado correctamente.",
            "success"
        );

        if (currentPage === "customers") {
            document.getElementById("customerSearch").value = "";

            document.getElementById("customerFilter").value = "all";

            await loadCustomers();
        }

    } catch (error) {
        showToast(
            error.message || "No se pudo guardar el cliente.",
            "error"
        );

    } finally {
        if (saveButton.isConnected) {
            saveButton.disabled = false;

            saveButton.innerHTML = `
                <i data-lucide="save"></i>

                ${isEditing
                    ? "Guardar cambios"
                    : "Guardar cliente"}
            `;

            fields.forEach(field => {
                field.disabled = false;
            });

            refreshIcons();
        }
    }
}

function openDeleteCustomerModal(id) {
    if (document.querySelector(".modal-overlay")) {
        return;
    }

    const customer = customersList.find(
        item => item.id === id
    );

    if (!customer) {
        showToast("No se encontró el cliente.", "error");
        return;
    }

    const modal = document.createElement("div");

    modal.id = "deleteCustomerModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <section class="modal-card delete-modal-card"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="deleteCustomerTitle">

            <div class="modal-header">

                <div class="modal-heading">

                    <div class="modal-icon delete-modal-icon">
                        <i data-lucide="user-minus"></i>
                    </div>

                    <div>
                        <h2 id="deleteCustomerTitle">
                            Eliminar cliente
                        </h2>

                        <p>Confirma esta acción.</p>
                    </div>

                </div>

                <button type="button"
                        class="modal-close"
                        id="closeDeleteCustomerModal"
                        aria-label="Cerrar ventana">

                    <i data-lucide="x"></i>

                </button>

            </div>

            <p class="delete-modal-message">
                ¿Estás segura de que deseas eliminar
                el siguiente cliente?
            </p>

            <div class="delete-product-summary">

                ${getCustomerAvatar(customer)}

                <div class="customer-details">
                    <strong>
                        ${escapeHtml(customer.name)}
                    </strong>

                    <small>
                        ${escapeHtml(customer.email)}
                    </small>

                    <small>
                        ${escapeHtml(customer.phone)}
                    </small>
                </div>

            </div>

            <div class="delete-warning">
                <i data-lucide="alert-triangle"></i>

                <span>
                    Esta acción no se puede deshacer.
                </span>
            </div>

            <div class="customer-delete-note">
                Los clientes con pedidos asociados
                no pueden ser eliminados.
            </div>

            <div class="modal-footer">

                <button type="button"
                        class="button button-secondary"
                        id="cancelDeleteCustomerButton">

                    Cancelar

                </button>

                <button type="button"
                        class="button button-danger"
                        id="confirmDeleteCustomerButton">

                    <i data-lucide="trash-2"></i>
                    Eliminar cliente

                </button>

            </div>

        </section>
    `;

    document.body.appendChild(modal);

    document.getElementById("closeDeleteCustomerModal")
        .addEventListener("click", () => closeDeleteCustomerModal());

    document.getElementById("cancelDeleteCustomerButton")
        .addEventListener("click", () => closeDeleteCustomerModal());

    document.getElementById("confirmDeleteCustomerButton")
        .addEventListener("click", () => deleteCustomer(id));

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeDeleteCustomerModal();
        }
    });

    document.addEventListener(
        "keydown",
        handleDeleteCustomerModalKey
    );

    refreshIcons();

    document.getElementById("cancelDeleteCustomerButton")
        .focus();
}

function closeDeleteCustomerModal(force = false) {
    const modal =
        document.getElementById("deleteCustomerModal");

    const confirmButton =
        document.getElementById("confirmDeleteCustomerButton");

    if (!modal) return;

    if (confirmButton?.disabled && force !== true) return;

    modal.remove();

    document.removeEventListener(
        "keydown",
        handleDeleteCustomerModalKey
    );

    document.getElementById("newCustomerButton")?.focus();
}

function handleDeleteCustomerModalKey(event) {
    if (event.key === "Escape") {
        closeDeleteCustomerModal();
    }
}

async function deleteCustomer(id) {
    const confirmButton =
        document.getElementById("confirmDeleteCustomerButton");

    if (!confirmButton || confirmButton.disabled) return;

    confirmButton.disabled = true;
    confirmButton.textContent = "Eliminando...";

    try {
        await api.customers.delete(id);

        closeDeleteCustomerModal(true);

        showToast(
            "Cliente eliminado correctamente.",
            "success"
        );

        if (currentPage === "customers") {
            await loadCustomers();
        }

    } catch (error) {
        showToast(error.message, "error");

        if (error.status === 404 ||
            error.status === 409) {

            closeDeleteCustomerModal(true);

            if (currentPage === "customers") {
                await loadCustomers();
            }
        }

    } finally {
        if (confirmButton.isConnected) {
            confirmButton.disabled = false;

            confirmButton.innerHTML = `
                <i data-lucide="trash-2"></i>
                Eliminar cliente
            `;

            refreshIcons();
        }
    }
}