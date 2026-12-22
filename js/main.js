document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  const mainNav = document.getElementById("mainNav");
  const handleScroll = () => mainNav.classList.toggle("navbar-scrolled", window.scrollY > 50);
  window.addEventListener("scroll", handleScroll);
  handleScroll();

  const navLinks = document.querySelectorAll(".navbar-nav .nav-link");
  const navCollapse = document.getElementById("navbarNav");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (navCollapse.classList.contains("show")) {
        bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
      }
    });
  });

  const container = document.getElementById("carruselesPersonas");
  const { personas, error } = await cargarManifestManual();

  if (error) {
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-warning rounded-4 p-4 mb-0">
          <strong>Error en manifest:</strong> ${escapeHtml(error)}
        </div>
      </div>`;
  } else if (!personas.length) {
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-light border text-center rounded-4 p-4 mb-0">
          No hay personas configuradas en <code>imagenes/manifest.json</code>.
        </div>
      </div>`;
  } else {
    container.innerHTML = personas.map((persona, idx) => renderCarruselPersona(persona, idx)).join("");
    activarLightbox();
  }

  const contactForm = document.getElementById("contactForm");
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = document.getElementById("nombre").value.trim();
    const telefono = document.getElementById("telefono").value.trim();
    const servicio = document.getElementById("servicio").value;
    const mensaje = document.getElementById("mensaje").value.trim();
    const numeroWhatsApp = "56900000000";
    const texto = `Hola, soy ${nombre} (${telefono}). Me interesa: ${servicio}. ${mensaje}`;
    window.open(`https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(texto)}`, "_blank");
  });
});

async function cargarManifestManual() {
  // 1) Intenta leer imagenes/manifest.json (requiere servidor HTTP/HTTPS)
  if (window.location.protocol !== "file:") {
    try {
      const res = await fetch("imagenes/manifest.json", { cache: "no-store" });
      if (!res.ok) {
        return { personas: [], error: `No se pudo cargar imagenes/manifest.json (HTTP ${res.status}).` };
      }
      const data = await res.json();
      return normalizarManifest(data);
    } catch (err) {
      return { personas: [], error: `JSON inválido en imagenes/manifest.json (${err.message}).` };
    }
  }

  // 2) Fallback para file:// (doble clic sin servidor) usando js/manifest.js
  if (window.MANIFEST_PERSONAS) {
    return normalizarManifest(window.MANIFEST_PERSONAS);
  }

  return {
    personas: [],
    error: "Estás abriendo el archivo con file://. Usa un servidor local o define window.MANIFEST_PERSONAS en js/manifest.js."
  };
}

function normalizarManifest(data) {
  if (!data || !Array.isArray(data.personas)) {
    return { personas: [], error: 'El manifest debe tener la estructura { "personas": [ ... ] }.' };
  }

  const personas = data.personas
    .filter((p) => p && Array.isArray(p.imagenes) && p.imagenes.length > 0)
    .map((p, i) => {
      const carpeta = String(p.carpeta || p.nombre || `persona-${i + 1}`).trim();
      const nombre = String(p.nombre || carpeta).trim();
      const imagenes = p.imagenes.map((src) => {
        const limpia = String(src).trim();
        if (/^(https?:\/\/|\/|imagenes\/)/i.test(limpia)) return limpia;
        return `imagenes/${carpeta}/${limpia}`;
      });
      return { carpeta, nombre, imagenes };
    });

  return { personas, error: null };
}

function renderCarruselPersona(persona, index) {
  const slug = persona.carpeta.replace(/[^a-zA-Z0-9_-]/g, "") || "persona";
  const carouselId = `carousel-${slug}-${index}`;

  const slides = persona.imagenes
    .map((src, i) => `
      <div class="carousel-item ${i === 0 ? "active" : ""}">
        <img src="${escapeAttr(src)}" class="persona-carousel-img" alt="${escapeAttr(persona.nombre)} - foto ${i + 1}" />
      </div>
    `)
    .join("");

  const indicadores = persona.imagenes
    .map((_, i) => `
      <button type="button" data-bs-target="#${carouselId}" data-bs-slide-to="${i}"
        ${i === 0 ? 'class="active" aria-current="true"' : ""} aria-label="Foto ${i + 1}"></button>
    `)
    .join("");

  const msgWa = encodeURIComponent(`Hola, quisiera consultar disponibilidad con ${persona.nombre}.`);

  return `
    <div class="col-md-6 col-lg-4">
      <div class="card border-0 shadow-sm rounded-4 overflow-hidden h-100">
        <div id="${carouselId}" class="carousel slide" data-bs-ride="false">
          <div class="carousel-indicators">${indicadores}</div>
          <div class="carousel-inner">${slides}</div>
          ${persona.imagenes.length > 1 ? `
            <button class="carousel-control-prev" type="button" data-bs-target="#${carouselId}" data-bs-slide="prev">
              <span class="carousel-control-prev-icon" aria-hidden="true"></span>
              <span class="visually-hidden">Anterior</span>
            </button>
            <button class="carousel-control-next" type="button" data-bs-target="#${carouselId}" data-bs-slide="next">
              <span class="carousel-control-next-icon" aria-hidden="true"></span>
              <span class="visually-hidden">Siguiente</span>
            </button>
          ` : ""}
        </div>
        <div class="card-body p-4 d-flex justify-content-between align-items-center">
          <div>
            <h5 class="font-serif fw-bold mb-0">${escapeHtml(persona.nombre)}</h5>
            <small class="text-muted">${persona.imagenes.length} foto(s)</small>
          </div>
          <a href="https://wa.me/56900000000?text=${msgWa}" target="_blank" class="btn btn-sm btn-accent rounded-pill px-3">
            Consultar
          </a>
        </div>
      </div>
    </div>
  `;
}

function activarLightbox() {
  const modalEl = document.getElementById("imageModal");
  const modalImg = document.getElementById("modalImage");
  const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

  document.querySelectorAll(".persona-carousel-img").forEach((img) => {
    img.addEventListener("click", () => {
      modalImg.src = img.getAttribute("src");
      modalImg.alt = img.alt;
      modal.show();
    });
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function escapeAttr(str) {
  return escapeHtml(str);
}
