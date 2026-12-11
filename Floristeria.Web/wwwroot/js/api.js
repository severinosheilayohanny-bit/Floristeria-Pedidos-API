const API_BASE_URL = "https://localhost:7024/api";

async function apiRequest(endpoint, method = "GET", data = null) {
    const options = {
        method: method,
        headers: {
            "Accept": "application/json"
        }
    };

    if (data !== null) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    } catch {
        throw new Error(
            "No se pudo conectar con el servidor. Verifica que la API esté en ejecución."
        );
    }

    if (response.status === 204) {
        return null;
    }

    const contentType = response.headers.get("content-type") || "";

    let result = null;

    if (contentType.includes("json")) {
        result = await response.json();
    } else {
        result = await response.text();
    }

    if (!response.ok) {
        const message =
            result?.message ||
            result?.detail ||
            result?.title ||
            (typeof result === "string" && result.trim()
                ? result
                : `Error en la solicitud (${response.status}).`);

        const error = new Error(message);

        error.status = response.status;
        error.details = result;

        throw error;
    }

    return result;
}

const api = {
    products: {
        getAll: () => apiRequest("/Products"),

        getById: (id) =>
            apiRequest(`/Products/${id}`),

        create: (data) =>
            apiRequest("/Products", "POST", data),

        update: (id, data) =>
            apiRequest(`/Products/${id}`, "PUT", data),

        delete: (id) =>
            apiRequest(`/Products/${id}`, "DELETE")
    },

    customers: {
        getAll: () => apiRequest("/Customers"),

        getById: (id) =>
            apiRequest(`/Customers/${id}`),

        create: (data) =>
            apiRequest("/Customers", "POST", data),

        update: (id, data) =>
            apiRequest(`/Customers/${id}`, "PUT", data),

        delete: (id) =>
            apiRequest(`/Customers/${id}`, "DELETE")
    },

    orders: {
        getAll: () => apiRequest("/Orders"),

        getById: (id) =>
            apiRequest(`/Orders/${id}`),

        create: (data) =>
            apiRequest("/Orders", "POST", data),

        update: (id, data) =>
            apiRequest(`/Orders/${id}`, "PUT", data),

        delete: (id) =>
            apiRequest(`/Orders/${id}`, "DELETE")
    },

    deliveries: {
        getAll: () => apiRequest("/Deliveries"),

        getById: (id) =>
            apiRequest(`/Deliveries/${id}`),

        create: (data) =>
            apiRequest("/Deliveries", "POST", data),

        update: (id, data) =>
            apiRequest(`/Deliveries/${id}`, "PUT", data),

        delete: (id) =>
            apiRequest(`/Deliveries/${id}`, "DELETE")
    }
};

async function uploadProductImage(file) {
    const formData = new FormData();

    formData.append("file", file);

    let response;

    try {
        response = await fetch(
            `${API_BASE_URL}/Images/products`,
            {
                method: "POST",
                body: formData
            }
        );
    } catch {
        throw new Error(
            "No se pudo conectar con el servidor."
        );
    }

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            result?.message ||
            "No se pudo subir la fotografía."
        );
    }

    if (!result?.imageUrl) {
        throw new Error(
            "El servidor no devolvió la ruta de la fotografía."
        );
    }

    return result.imageUrl;
}

function getProductImageUrl(imageUrl) {
    if (!imageUrl) return "";

    const serverUrl = new URL(API_BASE_URL).origin;

    return `${serverUrl}${imageUrl}`;
}