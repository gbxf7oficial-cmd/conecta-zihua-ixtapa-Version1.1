
/* ==========================================
   CONECTA ZIHUA & IXTAPA
   Detalle dinámico, menú, ingredientes,
   carrito y pedidos por WhatsApp.
========================================== */

(() => {
  "use strict";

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
  const storeId = params.get("id") || "tortas-zihua";

  let store = null;
  let cart = [];

  const messageBox = $("#storeMessage");

  /* =====================================
     MENSAJES
  ===================================== */

  function showMessage(message, isError = false) {
    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.classList.toggle(
      "store-message--error",
      isError
    );
  }

  /* =====================================
     VALIDAR URL
  ===================================== */

  function validHttpUrl(value) {
    try {
      const url = new URL(value);

      return (
        url.protocol === "https:" ||
        url.protocol === "http:"
      );
    } catch {
      return false;
    }
  }

  /* =====================================
     VALIDAR PRODUCTOS Y NEGOCIO
  ===================================== */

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
      if (
        !item ||
        typeof item.nombre !== "string"
      ) {
        return false;
      }

      const validPrice =
        Number.isFinite(item.precio) &&
        item.precio >= 0;

      const pendingPrice =
        item.precio === null &&
        item.precioPendiente === true;

      return (
        validPrice ||
        pendingPrice
      );
    });
  }

  /* =====================================
     CARGAR NEGOCIO
  ===================================== */

  function loadStore() {
    if (!/^[a-z0-9-]{1,60}$/.test(storeId)) {
      showError();
      return;
    }

    window.NEGOCIO_ACTUAL = undefined;

    const script = document.createElement("script");

    script.src =
      `negocios/${encodeURIComponent(storeId)}.js`;

    script.onload = () => {
      const data = window.NEGOCIO_ACTUAL;

      if (!validateStore(data)) {
        showError(
          "La ficha del negocio tiene datos incompletos o inválidos."
        );
        return;
      }

      store = data;
      renderStore();
    };

    script.onerror = () => showError();

    document.body.appendChild(script);
  }

  /* =====================================
     ERROR DE CARGA
  ===================================== */

  function showError(
    message = "No encontramos este negocio. Verifica el enlace o vuelve al directorio."
  ) {
    $("#storeTitle").textContent = "Negocio no encontrado";
    $("#storeDescription").textContent = message;
    $("#menuContainer").innerHTML = "";
    $("#reviewsContainer").innerHTML = "";

    showMessage(message, true);
  }

  /* =====================================
     MOSTRAR INFORMACIÓN DEL NEGOCIO
  ===================================== */

  function renderStore() {
    document.title =
      `${store.titulo} | Conecta Zihua & Ixtapa`;

    $("#storeTitle").textContent = store.titulo;
    $("#storeCategory").textContent = store.categoria;

    $("#storeLocation").textContent =
      `📍 ${store.ubicacion}`;

    $("#storeDescription").textContent =
      store.descripcion ||
      "Consulta directamente con el negocio para obtener más información.";

    const image = $("#storeImage");

    if (image && validHttpUrl(store.imagen)) {
      image.src = store.imagen;
      image.alt = `Portada de ${store.titulo}`;
    } else if (image) {
      image.src =
        "https://placehold.co/1400x500/071b2c/ffffff?text=Conecta+Zihua";
    }

    const map = $("#storeMapBtn");

    if (map && validHttpUrl(store.mapaUrl)) {
      map.href = store.mapaUrl;
      map.hidden = false;
    } else if (map) {
      map.hidden = true;
    }

    renderMenu();
    renderReviews();
    renderCart();
    updateDeliveryFields();
  }

  /* =====================================
     MOSTRAR OPCIONES DE INGREDIENTES
  ===================================== */

  function renderOptions(item, index) {
    const options = Array.isArray(item.opciones)
      ? item.opciones
      : [];

    if (!options.length) return "";

    /*
      Compatibilidad con el formato anterior:
      opciones: ["Jamón", "Salchicha"]
    */

    if (typeof options[0] === "string") {
      return `
        <label class="menu-option">
          <span>Elige una opción</span>

          <select
            class="menu-select"
            data-option-index="${index}"
          >
            ${options.map(option => `
              <option value="${escapeHTML(option)}">
                ${escapeHTML(option)}
              </option>
            `).join("")}
          </select>
        </label>
      `;
    }

    return options.map((option, optionIndex) => {
      const ingredients = Array.isArray(option.ingredientes)
        ? option.ingredientes
        : [];

      /*
        PRODUCTOS CON INGREDIENTES INCLUIDOS
        Ejemplo: Paquete Loko.
      */

      if (option.tipo === "incluido") {
        return `
          <div class="menu-option">
            <strong>${escapeHTML(option.nombre)}</strong>

            <p class="menu-description">
              Incluye:
              ${ingredients.map(escapeHTML).join(", ")}
            </p>
          </div>
        `;
      }

      /*
        PRODUCTOS PERSONALIZABLES
        Ejemplo: Torta a mi gusto.
      */

      if (option.tipo === "multiple") {
        const groupName =
          `ingredients-${index}-${optionIndex}`;

        return `
          <fieldset class="menu-option ingredient-selector">
            <legend>
              ${escapeHTML(option.nombre || "Selecciona ingredientes")}
            </legend>

            <p class="menu-description">
              Puedes elegir varios ingredientes.
            </p>

            <div class="ingredient-list">
              ${ingredients.map((ingredient, ingredientIndex) => `
                <label class="ingredient-option">
                  <input
                    type="checkbox"
                    name="${groupName}"
                    value="${escapeHTML(ingredient)}"
                    data-ingredient-index="${index}"
                  >

                  <span>${escapeHTML(ingredient)}</span>
                </label>
              `).join("")}
            </div>
          </fieldset>
        `;
      }

      return "";
    }).join("");
  }

  /* =====================================
     MOSTRAR MENÚ
  ===================================== */

  function renderMenu() {
    const container = $("#menuContainer");

    if (!store.menu.length) {
      container.innerHTML = `
        <p class="empty-reviews">
          Este negocio aún no publica productos o servicios.
        </p>
      `;
      return;
    }

    container.innerHTML = store.menu.map((item, index) => {
      const pending = item.precioPendiente === true;

      const priceHTML = pending
        ? `<span class="menu-price menu-price--pending">
             Consultar precio
           </span>`
        : `<span class="menu-price">
             ${money(item.precio)}
           </span>`;

      return `
        <article
          class="menu-item"
          data-menu-index="${index}"
        >

          <div class="menu-item__top">
            <div>
              <strong class="menu-item-name">
                ${escapeHTML(item.nombre)}
              </strong>

              ${
                item.descripcion
                  ? `<p class="menu-description">
                       ${escapeHTML(item.descripcion)}
                     </p>`
                  : ""
              }
            </div>

            ${priceHTML}
          </div>

          ${pending ? `
            <p class="menu-description price-notice">
              El precio se confirma directamente con el negocio.
            </p>
          ` : ""}

          <div class="menu-controls">

            ${renderOptions(item, index)}

            <button
              type="button"
              class="add-btn"
              data-add-index="${index}"
            >
              + Agregar
            </button>

          </div>

        </article>
      `;
    }).join("");
  }

  /* =====================================
     MOSTRAR RESEÑAS
  ===================================== */

  function renderReviews() {
    const reviews = store.resenas || [];

    $("#reviewsContainer").innerHTML = reviews.length
      ? reviews.map(review => `
          <article class="review-item">
            <strong>
              ⭐ ${escapeHTML(review.autor || "Cliente")}
            </strong>

            <p>
              ${escapeHTML(review.texto || "")}
            </p>
          </article>
        `).join("")
      : `
          <p class="empty-reviews">
            Aún no hay reseñas publicadas.
          </p>
        `;
  }

  /* =====================================
     OBTENER INGREDIENTES SELECCIONADOS
  ===================================== */

  function getSelectedIngredients(index) {
    const checkboxes = $$Ingredients(index);

    return checkboxes
      .filter(input => input.checked)
      .map(input => input.value);
  }

  function $$Ingredients(index) {
    return Array.from(
      document.querySelectorAll(
        `[data-ingredient-index="${index}"]`
      )
    );
  }

  /* =====================================
     AGREGAR PRODUCTO AL CARRITO
  ===================================== */

  function addToCart(index) {
    const item = store.menu[index];

    if (!item) return;

    const selected = $(
      `[data-option-index="${index}"]`
    );

    let option = selected
      ? selected.value
      : "";

    const pending = item.precioPendiente === true;

    /*
      Personalización de ingredientes.
    */

    const selectedIngredients =
      getSelectedIngredients(index);

    if (
      item.opciones?.some(
        optionItem => optionItem.tipo === "multiple"
      ) &&
      selectedIngredients.length === 0
    ) {
      showMessage(
        "Selecciona al menos un ingrediente para continuar.",
        true
      );
      return;
    }

    if (selectedIngredients.length) {
      option = selectedIngredients.join(", ");
    }

    /*
      Para productos sin opciones:
      se guarda su descripción como referencia.
    */

    if (!option) {
      option = item.descripcion || "Sin opción";
    }

    const key = [
      item.id || index,
      option,
      pending ? "pendiente" : "precio"
    ].join("::");

    const existing = cart.find(
      product => product.key === key
    );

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
        mensajePrecio: item.mensajePrecio ||
          store.mensajePrecioPendiente ||
          "El precio debe confirmarse directamente con el negocio.",
        quantity: 1
      });
    }

    renderCart();

    showMessage(
      pending
        ? `${item.nombre} se agregó. Recuerda confirmar su precio.`
        : `${item.nombre} se agregó al carrito.`
    );
  }

  /* =====================================
     CAMBIAR CANTIDAD
  ===================================== */

  function changeQuantity(key, amount) {
    const item = cart.find(
      product => product.key === key
    );

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
      cart = cart.filter(
        product => product.key !== key
      );
    }

    renderCart();
  }

  /* =====================================
     ELIMINAR PRODUCTO
  ===================================== */

  function removeFromCart(key) {
    cart = cart.filter(
      product => product.key !== key
    );

    renderCart();
  }

  /* =====================================
     CALCULAR SUBTOTAL CONFIRMADO
  ===================================== */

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

  /* =====================================
     ACTUALIZAR CARRITO
  ===================================== */

  function renderCart() {
    const list = $("#cartList");

    if (!cart.length) {
      list.innerHTML = `
        <p class="empty-cart">
          Aún no agregas productos.
        </p>
      `;
    } else {
      list.innerHTML = cart.map(item => {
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
                  ? `<p class="menu-description price-notice">
                       ${escapeHTML(item.mensajePrecio)}
                     </p>`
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

            <strong>
              ${lineTotal}
            </strong>

          </article>
        `;
      }).join("");
    }

    const total = getConfirmedTotal();

    $("#cartTotal").textContent = money(total);

    /*
      Aviso del total cuando hay productos
      cuyo precio todavía no se conoce.
    */

    let notice = $("#cartPendingNotice");

    if (!notice) {
      notice = document.createElement("p");
      notice.id = "cartPendingNotice";
      notice.className = "menu-description price-notice";

      const totalElement = $("#cartTotal");

      if (totalElement?.parentElement) {
        totalElement.parentElement.appendChild(notice);
      }
    }

    if (notice) {
      notice.hidden = !hasPendingPrices();

      notice.textContent = hasPendingPrices()
        ? "El total mostrado es parcial. Hay productos cuyo precio debe confirmarse con el negocio."
        : "";
    }
  }

  /* =====================================
     EVENTOS DEL MENÚ
  ===================================== */

  $("#menuContainer").addEventListener("click", event => {
    const button = event.target.closest("[data-add-index]");

    if (button) {
      addToCart(Number(button.dataset.addIndex));
    }
  });

  /* =====================================
     EVENTOS DEL CARRITO
  ===================================== */

  $("#cartList").addEventListener("click", event => {
    const quantityButton =
      event.target.closest("[data-quantity]");

    const removeButton =
      event.target.closest("[data-remove-key]");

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

  /* =====================================
     ENTREGA A DOMICILIO O RECOGER
  ===================================== */

  function updateDeliveryFields() {
    const deliveryType = $("#deliveryType");
    const addressGroup = $("#addressGroup");
    const customerAddress = $("#customerAddress");

    if (!deliveryType || !addressGroup || !customerAddress) {
      return;
    }

    const pickup =
      deliveryType.value === "Paso a recoger";

    addressGroup.hidden = pickup;
    customerAddress.required = !pickup;
  }

  $("#deliveryType").addEventListener(
    "change",
    updateDeliveryFields
  );

  /* =====================================
     ENVIAR PEDIDO POR WHATSAPP
  ===================================== */

  $("#orderForm").addEventListener("submit", event => {
    event.preventDefault();

    if (!store) {
      return showMessage(
        "La ficha del negocio todavía no está disponible.",
        true
      );
    }

    if (!cart.length) {
      return showMessage(
        "Agrega al menos un producto antes de enviar el pedido.",
        true
      );
    }

    const phoneBusiness =
      String(store.whatsapp || "").replace(/\D/g, "");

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

    if (
      !name ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 15
    ) {
      return showMessage(
        "Escribe tu nombre y un teléfono válido.",
        true
      );
    }

    if (
      delivery === "A domicilio" &&
      !address
    ) {
      return showMessage(
        "Escribe la dirección de entrega.",
        true
      );
    }

    const total = getConfirmedTotal();

    /*
      Crear el detalle de cada producto.
    */

    const lines = cart.map(item => {
      const linePrice = item.precioPendiente
        ? "Precio por confirmar"
        : money(item.precio * item.quantity);

      return [
        `• ${item.quantity} x ${item.nombre}`,
        `  Ingredientes/opción: ${item.opcion}`,
        `  Precio: ${linePrice}`
      ].join("\n");
    }).join("\n\n");

    const pendingNotice = hasPendingPrices()
      ? `
IMPORTANTE:
Hay productos con precio pendiente de confirmar.
Solicito que me indiquen el costo de esos productos antes de preparar el pedido.
`
      : "";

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
${delivery === "A domicilio" ? `Dirección: ${address}` : ""}

¿Me confirman la disponibilidad, los precios pendientes y el costo de entrega?

¡Gracias!
`;

    const url =
      `https://wa.me/${phoneBusiness}?text=${encodeURIComponent(text)}`;

    window.open(
      url,
      "_blank",
      "noopener,noreferrer"
    );
  });

  /* =====================================
     INICIAR
  ===================================== */

  loadStore();

})();
