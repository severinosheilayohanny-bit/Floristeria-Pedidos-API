let productsList = [];

async function renderProducts() {
    pageContent.innerHTML = `
        <section class="content-card">

            <div class="card-header">
                <div>
                    <h2>Catálogo de productos</h2>
                    <p>Administra tus productos y existencias.</p>
                </div>

                <button class="button button-primary" id="newProductButton">
                    <i data-lucide="plus"></i>
                    Nuevo producto
                </button>
            </div>

            <div class="product-summary">

                <div class="product-summary-card">
                    <div class="stat-icon pink">
                        <i data-lucide="flower"></i>
                    </div>
                    <div>
                        <p>Total de productos</p>
                        <h3 id="productCount">—</h3>
                    </div>
                </div>

                <div class="product-summary-card">
                    <div class="stat-icon green">
                        <i data-lucide="check-circle"></i>
                    </div>
                    <div>
                        <p>Disponibles</p>
                        <h3 id="availableCount">—</h3>
                    </div>
                </div>

                <div class="product-summary-card">
                    <div class="stat-icon pink">
                        <i data-lucide="package-x"></i>
                    </div>
                    <div>
                        <p>No disponibles</p>
                        <h3 id="unavailableCount">—</h3>
                    </div>
                </div>

            </div>

            <div class="module-toolbar">

                <div class="search-field">
                    <i data-lucide="search"></i>
                    <input type="search"
                           id="productSearch"
                           placeholder="Buscar productos..."
                           aria-label="Buscar productos">
                </div>

                <select id="productFilter"
                        class="filter-select"
                        aria-label="Filtrar productos">
                    <option value="all">Todos los productos</option>
                    <option value="available">Disponibles</option>
                    <option value="unavailable">No disponibles</option>
                </select>

            </div>

            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Precio</th>
                            <th>Stock</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody id="productsTable">
                        <tr>
                            <td colspan="5" class="empty-state">
                                Cargando productos...
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="module-footer">
                <span id="productResults"></span>
            </div>

        </section>
    `;

    document.getElementById("productSearch")
        .addEventListener("input", filterProducts);

    document.getElementById("productFilter")
        .addEventListener("change", filterProducts);

    document.getElementById("newProductButton")
        .addEventListener("click", () => openProductModal());

    refreshIcons();

    await loadProducts();
}

async function loadProducts() {
    try {
        const products = await api.products.getAll();

        if (currentPage !== "products") return;

        productsList = products;

        updateProductSummary();
        filterProducts();

    } catch (error) {
        if (currentPage !== "products") return;

        document.getElementById("productsTable").innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No se pudieron cargar los productos.
                </td>
            </tr>
        `;

        showToast(error.message, "error");
    }
}

function updateProductSummary() {
    const available = productsList.filter(
        product => product.isAvailable
    ).length;

    document.getElementById("productCount").textContent =
        productsList.length;

    document.getElementById("availableCount").textContent =
        available;

    document.getElementById("unavailableCount").textContent =
        productsList.length - available;
}

function normalizeSearch(value) {
    return String(value ?? "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function filterProducts() {
    const search = normalizeSearch(
        document.getElementById("productSearch").value
    );

    const filter =
        document.getElementById("productFilter").value;

    const filteredProducts = productsList.filter(product => {
        const matchesSearch =
            normalizeSearch(product.name).includes(search) ||
            normalizeSearch(product.description).includes(search);

        const matchesFilter =
            filter === "all" ||
            (filter === "available" && product.isAvailable) ||
            (filter === "unavailable" && !product.isAvailable);

        return matchesSearch && matchesFilter;
    });

    renderProductsTable(filteredProducts);
}

function renderProductsTable(products) {
    const tableBody = document.getElementById("productsTable");

    document.getElementById("productResults").textContent =
        `Mostrando ${products.length} de ${productsList.length} productos`;

    if (products.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No se encontraron productos.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = products.map(product => `
        <tr>
            <td>
                <div class="product-info">

                    ${product.imageUrl
            ? `<img class="product-thumbnail"
            src="${escapeHtml(getProductImageUrl(product.imageUrl))}"
            alt="${escapeHtml(product.name)}">`
            : `<div class="product-icon">
            <i data-lucide="flower-2"></i>
       </div>`
}

                    <div>
                        <strong>${escapeHtml(product.name)}</strong>

                        <small>
                            ${escapeHtml(product.description || "Sin descripción")}
                        </small>
                    </div>

                </div>
            </td>

            <td>${formatCurrency(product.price)}</td>

            <td>
                <span class="${product.stock === 0 ? "stock-empty" : ""}">
                    ${escapeHtml(product.stock)} unidades
                </span>
            </td>

            <td>
                ${getStatusBadge(
        product.isAvailable
            ? "Available"
            : "Unavailable"
    )}
            </td>

            <td>
                <div class="table-actions">

                    <button class="action-button edit-action"
                            data-edit-product="${Number(product.id)}"
                            title="Editar producto"
                            aria-label="Editar producto">
                        <i data-lucide="pencil"></i>
                    </button>

                    <button class="action-button delete-action"
                            data-delete-product="${Number(product.id)}"
                            title="Eliminar producto"
                            aria-label="Eliminar producto">
                        <i data-lucide="trash-2"></i>
                    </button>

                </div>
            </td>
        </tr>
    `).join("");

    tableBody.querySelectorAll("[data-edit-product]")
        .forEach(button => {
            button.addEventListener("click", () => {
                editProduct(Number(button.dataset.editProduct));
            });
        });

    tableBody.querySelectorAll("[data-delete-product]")
        .forEach(button => {
            button.addEventListener("click", () => {
                openDeleteProductModal(
                    Number(button.dataset.deleteProduct)
                );
            });
        });

    refreshIcons();
}

async function editProduct(id) {
    if (document.getElementById("productModal") ||
        document.getElementById("deleteProductModal")) {
        return;
    }

    try {
        const product = await api.products.getById(id);

        if (currentPage === "products") {
            openProductModal(product);
        }

    } catch (error) {
        showToast(error.message, "error");
    }
}

function openProductModal(product = null) {
    if (document.getElementById("productModal") ||
        document.getElementById("deleteProductModal")) {
        return;
    }

    const isEditing = product !== null;
    const modal = document.createElement("div");

    modal.id = "productModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <section class="modal-card"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="productModalTitle">

            <div class="modal-header">
                <div class="modal-heading">

                    <div class="modal-icon">
                        <i data-lucide="${isEditing ? "pencil" : "flower-2"}"></i>
                    </div>

                    <div>
                        <h2 id="productModalTitle">
                            ${isEditing ? "Editar producto" : "Nuevo producto"}
                        </h2>

                        <p>
                            ${isEditing
            ? "Actualiza la información de tu catálogo floral."
            : "Añade un nuevo producto a tu catálogo floral."}
                        </p>
                    </div>

                </div>

                <button type="button"
                        class="modal-close"
                        id="closeProductModal"
                        aria-label="Cerrar formulario">
                    <i data-lucide="x"></i>
                </button>
            </div>

            <form id="productForm">

                <div class="form-group">

                    <label for="productImageInput">
                        Fotografía del producto
                    </label>

                    <div class="product-image-upload">

                        <div class="product-image-preview"
                             id="productImagePreview">
                            <i data-lucide="image-plus"></i>
                        </div>

                        <div class="product-image-details">

                            <strong id="productImageTitle">
                                Añade una fotografía
                            </strong>

                            <p id="productImageDescription">
                                JPG, JPEG, PNG o WEBP. Máximo 5 MB.
                            </p>

                            <div class="product-image-actions">

                                <button type="button"
                                        class="image-upload-button"
                                        id="selectProductImage">
                                    <i data-lucide="upload"></i>

                                    <span id="imageButtonText">
                                        Seleccionar imagen
                                    </span>
                                </button>

                                <button type="button"
                                        class="image-reset-button"
                                        id="resetProductImage"
                                        title="Descartar selección"
                                        aria-label="Descartar selección"
                                        hidden>
                                    <i data-lucide="trash-2"></i>
                                </button>

                            </div>
                        </div>
                    </div>

                    <input type="file"
                           id="productImageInput"
                           class="product-image-input"
                           accept=".jpg,.jpeg,.png,.webp">

                </div>

                <div class="form-group">
                    <label for="productName">
                        Nombre del producto *
                    </label>

                    <input type="text"
                           id="productName"
                           placeholder="Ej. Ramo de tulipanes rosados"
                           required>
                </div>

                <div class="form-group">
                    <label for="productDescription">
                        Descripción
                    </label>

                    <textarea id="productDescription"
                              rows="3"
                              placeholder="Ej. Ideal para transmitir cariño y delicadeza."></textarea>
                </div>

                <div class="form-row">

                    <div class="form-group">
                        <label for="productPrice">
                            Precio (RD$) *
                        </label>

                        <input type="number"
                               id="productPrice"
                               min="0.01"
                               step="0.01"
                               placeholder="0.00"
                               required>
                    </div>

                    <div class="form-group">
                        <label for="productStock">
                            Stock *
                        </label>

                        <input type="number"
                               id="productStock"
                               min="0"
                               step="1"
                               max="2147483647"
                               placeholder="0"
                               required>
                    </div>

                </div>

                <div class="availability-field">

                    <div>
                        <strong>Producto disponible</strong>
                        <p>Disponible para nuevos pedidos.</p>
                    </div>

                    <label class="switch">
                        <input type="checkbox"
                               id="productAvailable"
                               aria-label="Producto disponible"
                               checked>

                        <span class="switch-slider"></span>
                    </label>

                </div>

                <div class="modal-footer">

                    <button type="button"
                            class="button button-secondary"
                            id="cancelProductButton">
                        Cancelar
                    </button>

                    <button type="submit"
                            class="button button-primary"
                            id="saveProductButton">
                        <i data-lucide="save"></i>
                        ${isEditing ? "Guardar cambios" : "Guardar producto"}
                    </button>

                </div>

            </form>

        </section>
    `;

    document.body.appendChild(modal);

    document.getElementById("closeProductModal")
        .addEventListener("click", () => closeProductModal());

    document.getElementById("cancelProductButton")
        .addEventListener("click", () => closeProductModal());

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeProductModal();
        }
    });

    document.addEventListener("keydown", handleProductModalKey);

    document.getElementById("productForm")
        .addEventListener("submit", event => {
            saveProduct(event, isEditing ? product.id : null);
        });

    if (isEditing) {
        document.getElementById("productName").value =
            product.name ?? "";

        document.getElementById("productDescription").value =
            product.description ?? "";

        document.getElementById("productPrice").value =
            product.price;

        document.getElementById("productStock").value =
            product.stock;

        document.getElementById("productAvailable").checked =
            product.isAvailable;
    }

    try {
        initializeProductImage(product);

    } catch (error) {
        console.error("Product image initialization:", error);

        showToast(
            "No se pudo inicializar la sección de fotografías.",
            "error"
        );
    }

    refreshIcons();

    document.getElementById("productName").focus({
        preventScroll: true
    });
}

function closeProductModal(force = false) {
    const modal = document.getElementById("productModal");
    const saveButton = document.getElementById("saveProductButton");

    if (!modal) return;

    if (saveButton?.disabled && force !== true) return;

    modal.remove();

    document.removeEventListener(
        "keydown",
        handleProductModalKey
    );

    document.getElementById("newProductButton")?.focus();
}

function handleProductModalKey(event) {
    if (event.key === "Escape") {
        closeProductModal();
    }
}

function initializeProductImage(product = null) {
    const input = document.getElementById("productImageInput");

    const selectButton =
        document.getElementById("selectProductImage");

    const resetButton =
        document.getElementById("resetProductImage");

    const originalImageUrl = product?.imageUrl
        ? getProductImageUrl(product.imageUrl)
        : "";

    selectButton.addEventListener("click", () => {
        input.click();
    });

    resetButton.addEventListener("click", () => {
        input.value = "";

        updateProductImagePreview(
            originalImageUrl,
            false
        );
    });

    input.addEventListener("change", () => {
        const file = input.files[0];

        if (!file) return;

        const allowedExtensions = [
            "jpg",
            "jpeg",
            "png",
            "webp"
        ];

        const extension = file.name
            .split(".")
            .pop()
            .toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            input.value = "";

            updateProductImagePreview(
                originalImageUrl,
                false
            );

            showToast(
                "Selecciona una imagen JPG, JPEG, PNG o WEBP.",
                "error"
            );

            return;
        }

        if (file.size === 0 ||
            file.size > 5 * 1024 * 1024) {

            input.value = "";

            updateProductImagePreview(
                originalImageUrl,
                false
            );

            showToast(
                "Selecciona una imagen válida de máximo 5 MB.",
                "error"
            );

            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            if (!input.isConnected ||
                input.files[0] !== file) {
                return;
            }

            updateProductImagePreview(
                reader.result,
                true
            );
        };

        reader.onerror = () => {
            if (!input.isConnected ||
                input.files[0] !== file) {
                return;
            }

            input.value = "";

            updateProductImagePreview(
                originalImageUrl,
                false
            );

            showToast(
                "No se pudo leer la fotografía.",
                "error"
            );
        };

        reader.readAsDataURL(file);
    });

    updateProductImagePreview(
        originalImageUrl,
        false
    );
}

function updateProductImagePreview(imageUrl, isNewImage) {
    const preview =
        document.getElementById("productImagePreview");

    const title =
        document.getElementById("productImageTitle");

    const description =
        document.getElementById("productImageDescription");

    const buttonText =
        document.getElementById("imageButtonText");

    const resetButton =
        document.getElementById("resetProductImage");

    if (!preview ||
        !title ||
        !description ||
        !buttonText ||
        !resetButton) {
        return;
    }

    preview.replaceChildren();

    if (imageUrl) {
        const image = document.createElement("img");

        image.src = imageUrl;
        image.alt = "Fotografía del producto";

        preview.appendChild(image);

        title.textContent = isNewImage
            ? "Fotografía seleccionada"
            : "Fotografía actual";

        description.textContent = isNewImage
            ? "Lista para guardar."
            : "Puedes cambiar la fotografía del producto.";

        buttonText.textContent = "Cambiar imagen";

    } else {
        preview.innerHTML = `
            <i data-lucide="image-plus"></i>
        `;

        title.textContent = "Añade una fotografía";

        description.textContent =
            "JPG, JPEG, PNG o WEBP. Máximo 5 MB.";

        buttonText.textContent = "Seleccionar imagen";
    }

    resetButton.hidden = !isNewImage;

    refreshIcons();
}

async function saveProduct(event, productId = null) {
    event.preventDefault();

    const isEditing = productId !== null;

    const saveButton =
        document.getElementById("saveProductButton");

    const imageInput =
        document.getElementById("productImageInput");

    const selectImageButton =
        document.getElementById("selectProductImage");

    const resetImageButton =
        document.getElementById("resetProductImage");

    if (!saveButton || saveButton.disabled) return;

    const product = {
        name: document.getElementById("productName").value.trim(),

        description: document.getElementById("productDescription").value.trim(),

        price: document.getElementById("productPrice").valueAsNumber,

        stock: document.getElementById("productStock").valueAsNumber,

        isAvailable: document.getElementById("productAvailable").checked
    };

    if (!product.name) {
        showToast(
            "El nombre del producto es obligatorio.",
            "error"
        );

        return;
    }

    if (!Number.isFinite(product.price) ||
        product.price <= 0) {

        showToast(
            "El precio debe ser mayor que cero.",
            "error"
        );

        return;
    }

    if (!Number.isInteger(product.stock) ||
        product.stock < 0 ||
        product.stock > 2147483647) {

        showToast(
            "Ingresa una cantidad de stock válida.",
            "error"
        );

        return;
    }

    const imageFile = imageInput?.files[0];

    saveButton.disabled = true;
    saveButton.textContent = "Guardando...";

    if (imageInput) imageInput.disabled = true;
    if (selectImageButton) selectImageButton.disabled = true;
    if (resetImageButton) resetImageButton.disabled = true;

    try {
        if (imageFile) {
            saveButton.textContent = "Subiendo fotografía...";

            product.imageUrl =
                await uploadProductImage(imageFile);
        }

        saveButton.textContent = "Guardando...";

        if (isEditing) {
            await api.products.update(productId, product);

        } else {
            await api.products.create(product);
        }

        closeProductModal(true);

        showToast(
            isEditing
                ? "Producto actualizado correctamente."
                : "Producto registrado correctamente.",
            "success"
        );

        if (currentPage === "products") {
            document.getElementById("productSearch").value = "";

            document.getElementById("productFilter").value = "all";

            await loadProducts();
        }

    } catch (error) {
        console.error("Product save:", error);

        showToast(
            error.message || "No se pudo guardar el producto.",
            "error"
        );

    } finally {
        if (saveButton.isConnected) {
            saveButton.disabled = false;

            saveButton.innerHTML = `
                <i data-lucide="save"></i>
                ${isEditing ? "Guardar cambios" : "Guardar producto"}
            `;

            if (imageInput) imageInput.disabled = false;
            if (selectImageButton) selectImageButton.disabled = false;
            if (resetImageButton) resetImageButton.disabled = false;

            refreshIcons();
        }
    }
}

function openDeleteProductModal(id) {
    if (document.getElementById("deleteProductModal") ||
        document.getElementById("productModal")) {
        return;
    }

    const product = productsList.find(
        item => item.id === id
    );

    if (!product) {
        showToast("No se encontró el producto.", "error");
        return;
    }

    const modal = document.createElement("div");

    modal.id = "deleteProductModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <section class="modal-card delete-modal-card"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="deleteModalTitle">

            <div class="modal-header">

                <div class="modal-heading">

                    <div class="modal-icon delete-modal-icon">
                        <i data-lucide="trash-2"></i>
                    </div>

                    <div>
                        <h2 id="deleteModalTitle">
                            Eliminar producto
                        </h2>

                        <p>Confirma esta acción.</p>
                    </div>

                </div>

                <button type="button"
                        class="modal-close"
                        id="closeDeleteModal"
                        aria-label="Cerrar ventana">
                    <i data-lucide="x"></i>
                </button>

            </div>

            <p class="delete-modal-message">
                ¿Estás segura de que deseas eliminar el siguiente producto?
            </p>

            <div class="delete-product-summary">

                <div class="product-icon">
                    <i data-lucide="flower-2"></i>
                </div>

                <div>
                    <strong>${escapeHtml(product.name)}</strong>

                    <small>
                        ${formatCurrency(product.price)}
                        · ${escapeHtml(product.stock)} unidades
                    </small>
                </div>

            </div>

            <div class="delete-warning">
                <i data-lucide="alert-triangle"></i>
                <span>Esta acción no se puede deshacer.</span>
            </div>

            <div class="modal-footer">

                <button type="button"
                        class="button button-secondary"
                        id="cancelDeleteButton">
                    Cancelar
                </button>

                <button type="button"
                        class="button button-danger"
                        id="confirmDeleteButton">
                    <i data-lucide="trash-2"></i>
                    Eliminar producto
                </button>

            </div>

        </section>
    `;

    document.body.appendChild(modal);

    document.getElementById("closeDeleteModal")
        .addEventListener("click", () => closeDeleteProductModal());

    document.getElementById("cancelDeleteButton")
        .addEventListener("click", () => closeDeleteProductModal());

    document.getElementById("confirmDeleteButton")
        .addEventListener("click", () => deleteProduct(id));

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeDeleteProductModal();
        }
    });

    document.addEventListener("keydown", handleDeleteModalKey);

    refreshIcons();

    document.getElementById("cancelDeleteButton").focus();
}

function closeDeleteProductModal(force = false) {
    const modal =
        document.getElementById("deleteProductModal");

    const confirmButton =
        document.getElementById("confirmDeleteButton");

    if (!modal) return;

    if (confirmButton?.disabled && force !== true) return;

    modal.remove();

    document.removeEventListener(
        "keydown",
        handleDeleteModalKey
    );

    document.getElementById("newProductButton")?.focus();
}

function handleDeleteModalKey(event) {
    if (event.key === "Escape") {
        closeDeleteProductModal();
    }
}

async function deleteProduct(id) {
    const confirmButton =
        document.getElementById("confirmDeleteButton");

    if (!confirmButton || confirmButton.disabled) return;

    confirmButton.disabled = true;
    confirmButton.textContent = "Eliminando...";

    try {
        await api.products.delete(id);

        closeDeleteProductModal(true);

        showToast(
            "Producto eliminado correctamente.",
            "success"
        );

        if (currentPage === "products") {
            await loadProducts();
        }

    } catch (error) {
        showToast(error.message, "error");

        if (error.status === 404) {
            closeDeleteProductModal(true);

            if (currentPage === "products") {
                await loadProducts();
            }
        }

    } finally {
        if (confirmButton.isConnected) {
            confirmButton.disabled = false;

            confirmButton.innerHTML = `
                <i data-lucide="trash-2"></i>
                Eliminar producto
            `;

            refreshIcons();
        }
    }
}