(function () {
    function applyFavicon() {
        document.querySelectorAll('link[rel~="icon"]').forEach(link => {
            link.remove();
        });

        const favicon = document.createElement("link");

        favicon.rel = "icon";
        favicon.type = "image/png";
        favicon.href = "/images/branding/favicon.png?v=1";

        document.head.appendChild(favicon);
    }

    function applyBranding() {
        const brandLink = document.querySelector(
            ".swagger-ui .topbar .topbar-wrapper .link"
        );

        if (!brandLink) {
            return false;
        }

        if (!brandLink.querySelector(".floralia-swagger-logo")) {
            const logo = document.createElement("img");

            logo.src = "/images/branding/floralia-horizontal.png";
            logo.alt = "Floralia API";
            logo.className = "floralia-swagger-logo";

            brandLink.replaceChildren(logo);
            brandLink.href = "/swagger/index.html";
            brandLink.setAttribute("aria-label", "Floralia API");
        }

        const title = document.querySelector(".swagger-ui .info .title");

        if (title) {
            const titleText = Array.from(title.childNodes).find(
                node => node.nodeType === Node.TEXT_NODE
                    && node.textContent.trim()
            );

            if (titleText && titleText.textContent.trim() !== "Floralia API") {
                titleText.textContent = "Floralia API ";
            }
        }

        const description = document.querySelector(
            ".swagger-ui .info .description"
        );

        if (description && !description.querySelector(".floralia-description")) {
            const paragraph = document.createElement("p");

            paragraph.className = "floralia-description";
            paragraph.textContent =
                "API REST para la gestión de productos, clientes, pedidos y entregas de Floralia.";

            description.appendChild(paragraph);
        }

        return Boolean(title);
    }

    function initializeBranding() {
        applyFavicon();

        const observer = new MutationObserver(() => {
            applyBranding();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        applyBranding();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeBranding,
            { once: true }
        );
    } else {
        initializeBranding();
    }
})();