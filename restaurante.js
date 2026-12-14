/* ==========================================
   CONECTA ZIHUA & IXTAPA
   Interfaz de restaurantes: menú, ingredientes,
   carrito, notas y pedidos por WhatsApp.
========================================== */

(() => {
  "use strict";

  /* Correspondencia de IDs con archivos en /negocios */
  const STORE_FILE_ALIASES = {
    "tortas-zihua": "tortas-lokas"
  };

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));

  const money = value =>
    new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN"
    }).format(value);

  const params = new URLSearchParams(window.location.search);
  const rawStoreId = (params.get("id") || "tortas-zihua").trim();
  const resolvedFileSlug = STORE_FILE_ALIASES[rawStoreId] || rawStoreId;

  let store = null;
  let cart = [];
  let activeMenuFilter = "todos";

  const messageBox = $("#storeMessage");

  function showMessage(message, isError = false) {
    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.classList.toggle("store-message--error", isError);
  }

  function validHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }

  function validateStore(data) {
    if (
      !data ||
      typeof data !== "object" ||
      typeof data.titulo !== "string" ||
      typeof data.categoria !== "string" ||
      typeof data.ubicacion !== "string" ||
      !Array.isArray(data.menu) ||
      !Array.isArray(data.resenas || [])
    ) {
      return false;
    }

    return data.menu.every(item => {
      if (!item || typeof item.nombre !== "string") {
        return false;
      }

      const validPrice = Number.isFinite(item.precio) && item.precio >= 0;
      const pendingPrice = item.precio === null && item.precioPendiente === true;

      return validPrice || pendingPrice;
    });
  }

  function isCustomizableItem(item) {
    return (
      item.precioPendiente === true ||
      (Array.isArray(item.opciones) &&
        item.opciones.some(
          opt =>
            typeof opt === "string" ||
            opt?.tipo === "multiple" ||
            opt?.tipo === "incluido"
        ))
    );
  }

  function loadStore() {
    if (!/^[a-z0-9-]{1,60}$/.test(resolvedFileSlug)) {
      showError();
      return;
    }

    window.NEGOCIO_ACTUAL = undefined;

    const script = document.createElement("script");
    script.src = `negocios/${encodeURIComponent(resolvedFileSlug)}.js`;

    script.onload = () => {
      const data = window.NEGOCIO_ACTUAL;

      if (!validateStore(data)) {
        showError(
          "La ficha del restaurante tiene datos incompletos o inválidos."
        );
        return;
      }

      store = data;
      renderStore();
    };

    script.onerror = () => showError();

    document.body.appendChild(script);
  }

  function showError(
    message = "No encontramos este restaurante. Verifica el enlace o vuelve al directorio."
  ) {
    const titleEl = $("#storeTitle");
    const descEl = $("#storeDescription");
    const menuEl = $("#menuContainer");
    const reviewsEl = $("#reviewsContainer");

    if (titleEl) titleEl.textContent = "Restaurante no encontrado";
    if (descEl) descEl.textContent = message;
    if (menuEl) menuEl.innerHTML = "";
    if (reviewsEl) reviewsEl.innerHTML = "";

    showMessage(message, true);
  }

  function renderStore() {
    document.title = `${store.titulo} | Menú y pedidos`;

    $("#storeTitle").textContent = store.titulo;
    $("#storeCategory").textContent = store.categoria;
    $("#storeLocation").textContent = `📍 ${store.ubicacion}`;

    const menuCountEl = $("#storeMenuCount");
    if (menuCountEl) {
      menuCountEl.textContent = `${store.menu.length} opciones en menú`;
    }

    const menuBadgeEl = $("#menuItemsBadge");
    if (menuBadgeEl) {
      menuBadgeEl.textContent = `${store.menu.length} platillos`;
    }

    $("#storeDescription").textContent =
      store.descripcion ||
      "Consulta el menú, arma tu pedido y envíalo directamente por WhatsApp.";

    const image = $("#storeImage");
    if (image) {
      if (validHttpUrl(store.imagen)) {
        image.src = store.imagen;
        image.alt = `Portada de ${store.titulo}`;
      } else {
        image.src =
          "https://placehold.co/1400x500/071b2c/ffffff?text=Conecta+Zihua";
      }
    }

    const map = $("#storeMapBtn");
    if (map) {
      if (validHttpUrl(store.mapaUrl)) {
        map.href = store.mapaUrl;
        map.hidden = false;
      } else {
        map.hidden = true;
      }
    }

    renderMenu();
    renderReviews();
    renderCart();
    updateDeliveryFields();
  }

  function renderOptions(item, index) {
    const options = Array.isArray(item.opciones) ? item.opciones : [];
    if (!options.length) return "";

    if (typeof options[0] === "string") {
      return `
        <label class="menu-option">
          <span>Elige una opción</span>
          <select class="menu-select" data-option-index="${index}">
            ${options
              .map(
                option => `
              <option value="${escapeHTML(option)}">
                ${escapeHTML(option)}
              </option>
            `
              )
              .join("")}
          </select>
        </label>
      `;
    }

    return options
      .map((option, optionIndex) => {
        const ingredients = Array.isArray(option.ingredientes)
          ? option.ingredientes
          : [];

        if (option.tipo === "incluido") {
          return `
            <div class="menu-option restaurant-included-box">
              <strong>${escapeHTML(option.nombre)}</strong>
              ${
                ingredients.length
                  ? `<p class="menu-description">Incluye: ${ingredients
                      .map(escapeHTML)
                      .join(", ")}</p>`
                  : `<p class="menu-description">Incluido en el paquete.</p>`
              }
            </div>
          `;
        }

        if (option.tipo === "multiple") {
          const groupName = `ingredients-${index}-${optionIndex}`;
          const minSelect = Number.isFinite(option.seleccionMinima)
            ? option.seleccionMinima
            : 1;

          return `
            <fieldset class="menu-option ingredient-selector">
              <legend>
                ${escapeHTML(option.nombre || "Selecciona ingredientes")}
              </legend>
              <p class="menu-description">
                Elige al menos ${minSelect} ingrediente${minSelect === 1 ? "" : "s"}.
              </p>
              <div class="ingredient-list">
                ${ingredients
                  .map(
                    ingredient => `
                  <label class="ingredient-option">
                    <input
                      type="checkbox"
                      value="${escapeHTML(ingredient)}"
                      name="${groupName}"
                      data-ingredient-index="${index}"
                    >
                    <span>${escapeHTML(ingredient)}</span>
                  </label>
                `
                  )
                  .join("")}
              </div>
            </fieldset>
          `;
        }

        return "";
      })
      .join("");
  }

  function getFilteredMenuEntries() {
    return store.menu
      .map((item, originalIndex) => ({ item, originalIndex }))
      .filter(({ item }) => {
        if (activeMenuFilter === "fijos") {
          return item.precioPendiente !== true && !isCustomizableItem(item);
        }
        if (activeMenuFilter === "personalizables") {
          return isCustomizableItem(item);
        }
        return true;
      });
  }

  function renderMenu() {
    const container = $("#menuContainer");
    if (!container) return;

    if (!store.menu.length) {
      container.innerHTML = `
        <p class="empty-reviews">
          Este restaurante aún no publica platillos.
        </p>
      `;
      return;
    }

    const entries = getFilteredMenuEntries();

    if (!entries.length) {
      container.innerHTML = `
        <p class="empty-reviews">
          No hay platillos en este filtro por el momento.
        </p>
      `;
      return;
    }

    container.innerHTML = entries
      .map(({ item, originalIndex }) => {
        const pending = item.precioPendiente === true;
        const customBadge = isCustomizableItem(item)
          ? `<span class="restaurant-mini-tag">Personalizable</span>`
          : "";

        const priceHTML = pending
          ? `<span class="menu-price menu-price--pending">Consultar precio</span>`
          : `<span class="menu-price">${money(item.precio)}</span>`;

        const customNotice =
          pending && item.mensajePrecio
            ? item.mensajePrecio
            : pending
            ? "El precio se confirma directamente con el negocio."
            : "";

        return `
          <article class="menu-item" data-menu-index="${originalIndex}">
            <div class="menu-item__top">
              <div>
                <div class="restaurant-item-title-row">
                  <strong class="menu-item-name">
                    ${escapeHTML(item.nombre)}
                  </strong>
                  ${customBadge}
                </div>
                ${
                  item.descripcion
                    ? `<p class="menu-description">${escapeHTML(item.descripcion)}</p>`
                    : ""
                }
              </div>
              ${priceHTML}
            </div>

            ${
              customNotice
                ? `<p class="menu-description price-notice">${escapeHTML(customNotice)}</p>`
                : ""
            }

            <div class="menu-controls">
              ${renderOptions(item, originalIndex)}
              <button
                type="button"
                class="add-btn"
                data-add-index="${originalIndex}"
              >
                + Agregar
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderReviews() {
    const reviews = store.resenas || [];
    $("#reviewsContainer").innerHTML = reviews.length
      ? reviews
          .map(
            review => `
          <article class="review-item">
            <strong>⭐ ${escapeHTML(review.autor || "Cliente")}</strong>
            <p>${escapeHTML(review.texto || "")}</p>
          </article>
        `
          )
          .join("")
      : `
          <p class="empty-reviews">
            Aún no hay reseñas publicadas.
          </p>
        `;
  }

  function getSelectedIngredients(index) {
    return Array.from(
      document.querySelectorAll(`[data-ingredient-index="${index}"]`)
    )
      .filter(input => input.checked)
      .map(input => input.value);
  }

  function addToCart(index) {
    const item = store.menu[index];
    if (!item) return;

    const selectedSelect = $(`[data-option-index="${index}"]`);
    let option = selectedSelect ? selectedSelect.value : "";

    const pending = item.precioPendiente === true;
    const selectedIngredients = getSelectedIngredients(index);

    const multipleOption = Array.isArray(item.opciones)
      ? item.opciones.find(opt => opt.tipo === "multiple")
      : null;

    const minRequired = multipleOption
      ? Number.isFinite(multipleOption.seleccionMinima)
        ? multipleOption.seleccionMinima
        : 1
      : 0;

    if (multipleOption && selectedIngredients.length < minRequired) {
      showMessage(
        `Selecciona al menos ${minRequired} ingrediente${minRequired === 1 ? "" : "s"} para ${item.nombre}.`,
        true
      );
      return;
    }

    if (selectedIngredients.length) {
      option = selectedIngredients.join(", ");
    }

    if (!option) {
      option = item.descripcion || "Porción estándar";
    }

    const key = [
      item.id || index,
      option,
      pending ? "pendiente" : "precio"
    ].join("::");

    const existing = cart.find(product => product.key === key);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        key,
        id: item.id || String(index),
        nombre: item.nombre,
        opcion: option,
        precio: pending ? null : item.precio,
        precioPendiente: pending,
        mensajePrecio:
          item.mensajePrecio ||
          store.mensajePrecioPendiente ||
          "El precio debe confirmarse directamente con el negocio.",
        quantity: 1
      });
    }

    renderCart();

    showMessage(
      pending
        ? `${item.nombre} se agregó. Recuerda confirmar su precio con el negocio.`
        : `${item.nombre} se agregó a tu carrito.`
    );
  }

  function changeQuantity(key, amount) {
    const item = cart.find(product => product.key === key);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
      cart = cart.filter(product => product.key !== key);
    }

    renderCart();
  }

  function removeFromCart(key) {
    cart = cart.filter(product => product.key !== key);
    renderCart();
  }

  function getConfirmedTotal() {
    return cart.reduce((sum, item) => {
      if (item.precioPendiente || !Number.isFinite(item.precio)) {
        return sum;
      }
      return sum + item.precio * item.quantity;
    }, 0);
  }

  function hasPendingPrices() {
    return cart.some(item => item.precioPendiente);
  }

  function getTotalUnits() {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  function renderCart() {
    const list = $("#cartList");
    const countBadge = $("#cartCountBadge");

    if (countBadge) {
      const totalUnits = getTotalUnits();
      countBadge.textContent = `${totalUnits} ${totalUnits === 1 ? "artículo" : "artículos"}`;
    }

    if (!cart.length) {
      list.innerHTML = `
        <p class="empty-cart">
          Aún no agregas productos.
        </p>
      `;
    } else {
      list.innerHTML = cart
        .map(item => {
          const priceText = item.precioPendiente
            ? "Precio por confirmar"
            : `${money(item.precio)} c/u`;

          const lineTotal = item.precioPendiente
            ? "Por confirmar"
            : money(item.precio * item.quantity);

          return `
            <article class="cart-item">
              <div class="cart-item__details">
                <strong class="cart-item__name">
                  ${escapeHTML(item.nombre)}
                </strong>

                <span class="cart-item__options">
                  ${escapeHTML(item.opcion)}
                </span>

                <span class="cart-item__options">
                  ${priceText}
                </span>

                ${
                  item.precioPendiente
                    ? `<p class="menu-description price-notice">${escapeHTML(item.mensajePrecio)}</p>`
                    : ""
                }

                <div class="cart-item__actions">
                  <button
                    type="button"
                    class="cart-action"
                    data-quantity="-1"
                    data-key="${escapeHTML(item.key)}"
                    aria-label="Quitar uno"
                  >
                    −
                  </button>

                  <span class="cart-quantity">
                    ${item.quantity}
                  </span>

                  <button
                    type="button"
                    class="cart-action"
                    data-quantity="1"
                    data-key="${escapeHTML(item.key)}"
                    aria-label="Agregar uno"
                  >
                    +
                  </button>

                  <button
                    type="button"
                    class="cart-action cart-action--remove"
                    data-remove-key="${escapeHTML(item.key)}"
                  >
                    Eliminar
                  </button>
                </div>
              </div>

              <strong>${lineTotal}</strong>
            </article>
          `;
        })
        .join("");
    }

    const total = getConfirmedTotal();
    $("#cartTotal").textContent = money(total);

    const notice = $("#cartPendingNotice");
    if (notice) {
      const pending = hasPendingPrices();
      notice.hidden = !pending;
      notice.textContent = pending
        ? "El total mostrado es parcial. Hay productos cuyo precio debe confirmarse con el negocio."
        : "";
    }
  }

  /* Filtros del menú */
  $("#menuFilterBar")?.addEventListener("click", event => {
    const chip = event.target.closest("[data-menu-filter]");
    if (!chip) return;

    activeMenuFilter = chip.dataset.menuFilter || "todos";

    document
      .querySelectorAll("[data-menu-filter]")
      .forEach(btn => btn.classList.toggle("is-active", btn === chip));

    renderMenu();
  });

  /* Eventos del menú */
  $("#menuContainer").addEventListener("click", event => {
    const button = event.target.closest("[data-add-index]");
    if (button) {
      addToCart(Number(button.dataset.addIndex));
    }
  });

  /* Eventos del carrito */
  $("#cartList").addEventListener("click", event => {
    const quantityButton = event.target.closest("[data-quantity]");
    const removeButton = event.target.closest("[data-remove-key]");

    if (quantityButton) {
      changeQuantity(
        quantityButton.dataset.key,
        Number(quantityButton.dataset.quantity)
      );
    }

    if (removeButton) {
      removeFromCart(removeButton.dataset.removeKey);
    }
  });

  /* Tipo de entrega */
  function updateDeliveryFields() {
    const deliveryType = $("#deliveryType");
    const addressGroup = $("#addressGroup");
    const customerAddress = $("#customerAddress");

    if (!deliveryType || !addressGroup || !customerAddress) return;

    const pickup = deliveryType.value === "Paso a recoger";
    addressGroup.hidden = pickup;
    customerAddress.required = !pickup;
  }

  $("#deliveryType").addEventListener("change", updateDeliveryFields);

  /* Enviar pedido por WhatsApp */
  $("#orderForm").addEventListener("submit", event => {
    event.preventDefault();

    if (!store) {
      return showMessage(
        "La ficha del restaurante todavía no está disponible.",
        true
      );
    }

    if (!cart.length) {
      return showMessage(
        "Agrega al menos un producto antes de enviar el pedido.",
        true
      );
    }

    const phoneBusiness = String(store.whatsapp || "").replace(/\D/g, "");
    if (!/^52\d{10}$/.test(phoneBusiness)) {
      return showMessage(
        "El negocio aún no ha configurado un WhatsApp válido.",
        true
      );
    }

    const name = $("#customerName").value.trim();
    const phone = $("#customerPhone").value.trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const delivery = $("#deliveryType").value;
    const address = $("#customerAddress").value.trim();
    const notes = $("#orderNotes")?.value.trim() || "";

    if (!name || phoneDigits.length < 10 || phoneDigits.length > 15) {
      return showMessage(
        "Escribe tu nombre y un teléfono válido.",
        true
      );
    }

    if (delivery === "A domicilio" && !address) {
      return showMessage(
        "Escribe la dirección de entrega.",
        true
      );
    }

    const total = getConfirmedTotal();

    const lines = cart
      .map(item => {
        const linePrice = item.precioPendiente
          ? "Precio por confirmar"
          : money(item.precio * item.quantity);

        return [
          `• ${item.quantity} x ${item.nombre}`,
          `  Detalle/ingredientes: ${item.opcion}`,
          `  Precio: ${linePrice}`
        ].join("\n");
      })
      .join("\n\n");

    const pendingNotice = hasPendingPrices()
      ? `\nIMPORTANTE:\nHay productos con precio pendiente de confirmar. Solicito que me indiquen el costo de esos productos antes de preparar el pedido.\n`
      : "";

    const notesLine = notes ? `Notas: ${notes}\n` : "";

    const text = `
Hola, ${store.titulo}.

Vi su menú en Conecta Zihua & Ixtapa y quiero realizar este pedido:

${lines}

Subtotal de productos con precio confirmado: ${money(total)}
${pendingNotice}
Datos del cliente:
Nombre: ${name}
Teléfono: ${phone}
Entrega: ${delivery}
${delivery === "A domicilio" ? `Dirección: ${address}\n` : ""}${notesLine}
¿Me confirman la disponibilidad, los precios pendientes y el costo de entrega?

¡Gracias!
`.trim();

    const url = `https://wa.me/${phoneBusiness}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  loadStore();
})();