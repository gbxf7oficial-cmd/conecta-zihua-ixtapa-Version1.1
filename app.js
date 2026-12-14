/* =========================================
   CONECTA ZIHUA & IXTAPA
   SISTEMA PRINCIPAL DEL DIRECTORIO
========================================= */

const WHATSAPP_ANUNCIOS = "527551087895";

const RESTAURANT_CATEGORIES = new Set([
  "comida",
  "comidas",
  "restaurante",
  "restaurantes"
]);

/* CATÁLOGO DE NEGOCIOS */

const services = Array.isArray(window.NEGOCIOS)
  ? window.NEGOCIOS
  : [];

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

const escapeHTML = (value = "") =>
  String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function getServiceDetailURL(service) {
  const categorySlug = normalizeText(service.category);
  const categoryLabel = normalizeText(service.categoryName);

  const isRestaurant =
    RESTAURANT_CATEGORIES.has(categorySlug) ||
    RESTAURANT_CATEGORIES.has(categoryLabel);

  const page = isRestaurant ? "restaurante.html" : "negocio.html";
  return `${page}?id=${encodeURIComponent(service.id)}`;
}

let activeCategory = "todos";

/* =====================================
   ANIMACIONES AL DESPLAZARSE
===================================== */

const revealObserver = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    })
  : null;

function observeRevealElements(root = document) {

  $$(".reveal, .reveal-left, .reveal-right, .reveal-zoom", root)
    .forEach(element => {

      if (element.classList.contains("is-visible")) return;

      if (revealObserver) {
        revealObserver.observe(element);
      } else {
        element.classList.add("is-visible");
      }

    });
}

/* =====================================
   GENERAR CATEGORÍAS AUTOMÁTICAMENTE
===================================== */

function renderCategoryFilters() {

  const filterList = $("#filterList");

  if (!filterList) return;

  const categories = [
    ...new Map(
      services
        .filter(service => service.category)
        .map(service => [
          service.category,
          service.categoryName || service.category
        ])
    )
  ];

  const allCategories = [
    ["todos", "Todos"],
    ...categories
  ];

  filterList.innerHTML = allCategories
    .map(([category, name]) => `
      <button
        type="button"
        class="filter-button ${category === activeCategory ? "active" : ""}"
        data-category="${escapeHTML(category)}"
      >
        ${escapeHTML(name)}
      </button>
    `)
    .join("");
}

/* =====================================
   CREAR TARJETAS DE NEGOCIOS
===================================== */

function createServiceCard(service, index) {

  const image = service.image ||
    "https://placehold.co/900x500/e8f0f2/17394b?text=Negocio+local";

  const detailURL = getServiceDetailURL(service);

  return `
    <article class="service-card reveal reveal-delay-${(index % 3) + 1}">

      <div class="service-image">

        <img
          src="${escapeHTML(image)}"
          alt="${escapeHTML(service.title || "Negocio local")}"
          loading="lazy"
          onerror="this.onerror=null;this.src='https://placehold.co/900x500/e8f0f2/17394b?text=Negocio+local'"
        >

        <span class="service-category">
          ${escapeHTML(service.categoryName || "Negocio")}
        </span>

      </div>

      <div class="service-body">

        <div class="service-location">
          📍 ${escapeHTML(service.location || "Zihuatanejo, Guerrero")}
        </div>

        <h3>${escapeHTML(service.title || "Negocio sin nombre")}</h3>

        <p class="service-description">
          ${escapeHTML(service.description || "")}
        </p>

        <div class="service-footer">

          <span class="service-price">
            ${escapeHTML(service.price || "")}
          </span>

          <a
            class="contact-button"
            href="${escapeHTML(detailURL)}"
          >
            Ver detalles y pedir ↗
          </a>

        </div>

      </div>

    </article>
  `;
}

/* =====================================
   MOSTRAR Y FILTRAR NEGOCIOS
===================================== */

function renderServices() {

  const grid = $("#serviceGrid");

  if (!grid) return;

  const search = $("#searchInput")
    ?.value.trim().toLocaleLowerCase("es") || "";

  const filtered = services.filter(service => {

    const matchesCategory =
      activeCategory === "todos" ||
      service.category === activeCategory;

    const searchableText = `
      ${service.title || ""}
      ${service.description || ""}
      ${service.location || ""}
      ${service.categoryName || ""}
    `.toLocaleLowerCase("es");

    const matchesSearch = searchableText.includes(search);

    return matchesCategory && matchesSearch;
  });

  grid.innerHTML = filtered
    .map((service, index) => createServiceCard(service, index))
    .join("");

  const count = $("#resultsCount");

  if (count) {
    count.textContent =
      `${filtered.length} negocio(s) encontrado(s)`;
  }

  const empty = $("#emptyState");

  if (empty) {
    empty.hidden = filtered.length !== 0;
  }

  grid.hidden = filtered.length === 0;

  observeRevealElements(grid);
}

/* =====================================
   BUSCADOR
===================================== */

const searchInput = $("#searchInput");

searchInput?.addEventListener("input", renderServices);

/* =====================================
   FILTROS DE CATEGORÍA
===================================== */

$("#filterList")?.addEventListener("click", event => {

  const button = event.target.closest(".filter-button");

  if (!button) return;

  activeCategory = button.dataset.category || "todos";

  $$(".filter-button").forEach(item => {
    item.classList.toggle("active", item === button);
  });

  renderServices();
});

/* =====================================
   LIMPIAR BÚSQUEDA
===================================== */

$("#clearSearch")?.addEventListener("click", () => {

  if (searchInput) {
    searchInput.value = "";
  }

  activeCategory = "todos";

  renderCategoryFilters();

  renderServices();
});

/* =====================================
   WHATSAPP PARA ANUNCIOS
===================================== */

const advertiseMessage = encodeURIComponent(
  "Hola, quiero anunciar mi negocio en Conecta Zihua & Ixtapa. ¿Me pueden dar información?"
);

const advertiseURL =
  `https://wa.me/${WHATSAPP_ANUNCIOS}?text=${advertiseMessage}`;

const advertiseButton = $("#advertiseButton");

if (advertiseButton) {
  advertiseButton.href = advertiseURL;
  advertiseButton.target = "_blank";
  advertiseButton.rel = "noopener noreferrer";
}

const floatingCTA = $(".floating-cta");

if (floatingCTA) {
  floatingCTA.href = advertiseURL;
  floatingCTA.target = "_blank";
  floatingCTA.rel = "noopener noreferrer";
}

/* =====================================
   MENÚ PARA CELULARES
===================================== */

const menuToggle = $("#menuToggle");
const navLinks = $(".nav-links");

menuToggle?.addEventListener("click", () => {

  const opened = navLinks?.classList.toggle("open") || false;

  menuToggle.setAttribute("aria-expanded", String(opened));

  menuToggle.textContent = opened ? "✕" : "☰";
});

$$(".nav-links a").forEach(link => {

  link.addEventListener("click", () => {

    navLinks?.classList.remove("open");

    menuToggle?.setAttribute("aria-expanded", "false");

    if (menuToggle) {
      menuToggle.textContent = "☰";
    }

  });

});

/* =====================================
   AÑO AUTOMÁTICO
===================================== */

const year = $("#currentYear");

if (year) {
  year.textContent = new Date().getFullYear();
}

/* =====================================
   INICIAR PÁGINA
===================================== */

renderCategoryFilters();
renderServices();

observeRevealElements();

/* =====================================
   ANIMACIÓN DE CARGA
===================================== */

function hideLoader() {
  $("#pageLoader")?.classList.add("hidden");
}

window.addEventListener("load", hideLoader);

window.setTimeout(hideLoader, 4000);