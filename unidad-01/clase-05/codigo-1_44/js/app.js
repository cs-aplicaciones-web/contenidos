// js/app.js
$(function () {
  console.log("app.js CARGADO");

  // =========================
  // UTILIDADES
  // =========================
  // Marcar link activo
  (function marcarActivo() {
    const here = location.pathname.replace(/\\/g, "/");
    $(".navbar .nav-link").each(function () {
      const href = $(this).attr("href");
      if (!href) return;
      const abs = new URL(href, location.origin + (here.startsWith("/") ? "" : "/")).pathname;
      if (here.endsWith(href) || here.endsWith(abs)) $(this).addClass("active");
    });
  })();

  // Helper: carga JSON intentando dos rutas (para / y /pages)
  function getJSONDual(pathFromRoot, pathRelative) {
    // 1) intenta como si estuvieras en /pages  → ../data/...
    // 2) si falla, intenta como si estuvieras en /
    return $.getJSON(pathFromRoot).catch(() => $.getJSON(pathRelative));
  }

  // =========================
  // INICIO (index.html)
  // =========================
  if ($("#galeria").length) {
    console.log("Index detectado, cargando películas...");
    setTimeout(cargarPeliculas, 800);

    function cargarPeliculas() {
      // En index: data/peliculas.json funciona a la primera;
      // el helper igual intentará ambas por robustez.
      getJSONDual("data/peliculas.json", "data/peliculas.json")
        .done(function (peliculas) {
          console.log("Películas cargadas:", peliculas);
          renderGaleria(peliculas);
          $("#loading").addClass("d-none");
          $("#galeria").removeClass("d-none").hide().fadeIn(300);
        })
        .fail(function (jq, status, err) {
          console.error("Error cargando JSON (index):", status, err);
          $("#loading").html('<p class="text-danger">No se pudieron cargar las películas.</p>');
        });
    }

    function renderGaleria(peliculas) {
      const hoy = new Date();
      const $galeria = $("#galeria").empty();

      peliculas.forEach((p) => {
        const fechaEstreno = new Date(p.estreno + "T00:00:00");
        const esEstreno = hoy <= new Date(fechaEstreno.getTime() + 7 * 24 * 60 * 60 * 1000);
        const precio = esEstreno ? p.precios.estreno : p.precios.normal;
        const badge = esEstreno
          ? '<span class="badge bg-danger">Estreno</span>'
          : '<span class="badge bg-secondary">En cartelera</span>';

        const card = `
        <div class="col">
          <div class="card h-100">
            <img src="${p.imagen}" class="card-img-top" alt="${p.titulo}">
            <div class="card-body d-flex flex-column">
              <h5 class="card-title d-flex justify-content-between align-items-center">
                ${p.titulo} ${badge}
              </h5>
              <p class="card-text">${p.sinopsis}</p>
              <p class="mt-auto"><strong>Precio actual: $${precio.toFixed(2)}</strong></p>
              <div class="d-flex gap-2">
                <a href="pages/detalle.html?id=${p.id}" class="btn btn-outline-primary btn-sm">Ver detalle</a>
                <button class="btn btn-primary btn-sm"
                        data-bs-toggle="modal"
                        data-bs-target="#modalTrailer"
                        data-trailer="${p.trailer}">
                  Ver tráiler
                </button>
              </div>
            </div>
          </div>
        </div>`;
        $galeria.append(card);
      });

      // Modal de tráiler (si existe)
      const modalEl = document.getElementById("modalTrailer");
      if (modalEl) {
        modalEl.addEventListener("show.bs.modal", function (event) {
          const btn = event.relatedTarget;
          const src = btn.getAttribute("data-trailer");
          modalEl.querySelector("iframe").src = src + "?autoplay=1";
        });
        modalEl.addEventListener("hidden.bs.modal", function () {
          modalEl.querySelector("iframe").src = "";
        });
      }
    }
  }

  // =========================
  // DETALLE (pages/detalle.html)
  // =========================
  if ($("#seccionResenas").length) {
    console.log("Detalle detectado…");

    const params = new URLSearchParams(location.search);
    const id = Number(params.get("id"));
    if (!id) {
      $("#estado").html('<div class="alert alert-warning">No se indicó una película válida.</div>');
      return;
    }

    // Película
    getJSONDual("../data/peliculas.json", "data/peliculas.json")
      .done(function (peliculas) {
        const p = peliculas.find((x) => x.id === id);
        if (!p) {
          $("#estado").html('<div class="alert alert-danger">Película no encontrada.</div>');
          return;
        }

        const hoy = new Date();
        const fechaEstreno = new Date(p.estreno + "T00:00:00");
        const esEstreno = hoy <= new Date(fechaEstreno.getTime() + 7 * 24 * 60 * 60 * 1000);
        const precio = esEstreno ? p.precios.estreno : p.precios.normal;

        $("#titulo").text(p.titulo);
        $("#img").attr("src", "../" + p.imagen).attr("alt", p.titulo);
        $("#sinopsis").text(p.sinopsis);
        $("#badge").html(
          esEstreno
            ? `<div class="alert alert-danger mb-0">ESTRENO · Precio: $${precio.toFixed(2)}</div>`
            : `<div class="alert alert-secondary mb-0">Cartelera Regular · Precio: $${precio.toFixed(2)}</div>`
        );

        $("#btnRentar").attr("href", `renta.html?pelicula=${p.id}`);
      })
      .fail(function (jq, status, err) {
        console.error("Error película (detalle):", status, err);
        $("#estado").html('<div class="alert alert-danger">No se pudo cargar la información de la película.</div>');
      });

    // Reseñas
    getJSONDual("../data/resenas.json", "data/resenas.json")
      .done(function (map) {
        const lista = map[id] || [];
        const $sec = $("#seccionResenas").empty().append("<h4>Reseñas</h4>");
        if (!lista.length) {
          $sec.append('<p class="text-muted">Aún no hay reseñas para esta película.</p>');
          return;
        }
        lista.forEach((r) => {
          const estrellas = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
          $sec.append(`<div class="border rounded p-2 mb-2">
            <div><strong>${r.autor}</strong> — <span>${estrellas}</span></div>
            <div>${r.comentario}</div>
          </div>`);
        });
      })
      .fail(function (jq, status, err) {
        console.error("Error reseñas (detalle):", status, err);
        $("#seccionResenas").html('<div class="alert alert-warning">No se pudieron cargar las reseñas.</div>');
      });
  }

  // =========================
  // RENTA (pages/renta.html)
  // =========================
  if ($("#formRenta").length) {
    console.log("Renta detectada…");
    let cachePeliculas = [];

    const $sel = $("#peliculasSel")
      .empty()
      .append('<option disabled selected value="">(cargando catálogo…)</option>');

    getJSONDual("../data/peliculas.json", "data/peliculas.json")
      .done(function (peliculas) {
        console.log("Películas para renta:", peliculas);
        cachePeliculas = peliculas;
        $sel.empty();
        peliculas.forEach((p) => $sel.append(`<option value="${p.id}">${p.titulo}</option>`));

        // Preselección si llegas desde Detalle
        const params = new URLSearchParams(location.search);
        const pid = params.get("pelicula");
        if (pid) {
          $sel.val([String(pid)]);
          $("#rentaEstado").html(
            '<div class="alert alert-info py-2 mb-2">Preseleccionada desde Detalle.</div>'
          );
        }
      })
      .fail(function (jq, status, err) {
        console.error("Error catálogo (renta):", status, err);
        $("#rentaEstado").html('<div class="alert alert-danger">No se pudieron cargar las películas.</div>');
        $sel.empty().append('<option disabled>(sin catálogo)</option>');
      });

    // Calcular y confirmar
    $("#formRenta").on("submit", function (e) {
      e.preventDefault();

      const nombre = $("#cliente").val().trim();
      const dias = Number($("#dias").val());
      const pago = $("#pago").val();
      const ids = $("#peliculasSel").val() || [];
      const hoy = new Date();

      const errores = [];
      if (nombre.length < 3) errores.push("El nombre debe tener al menos 3 caracteres.");
      if (!dias || dias < 1) errores.push("Los días deben ser 1 o más.");
      if (!pago) errores.push("Selecciona forma de pago.");
      if (!ids.length) errores.push("Elige al menos una película.");
      if (errores.length) {
        $("#rentaEstado").html(
          errores.map((x) => `<div class="alert alert-warning py-2 mb-2">${x}</div>`).join("")
        );
        return;
      } else {
        $("#rentaEstado").empty();
      }

      let total = 0;
      const items = ids
        .map((id) => {
          const p = cachePeliculas.find((x) => String(x.id) === String(id));
          if (!p) return `<li>Película desconocida (id ${id})</li>`;
          const fechaEstreno = new Date(p.estreno + "T00:00:00");
          const esEstreno = hoy <= new Date(fechaEstreno.getTime() + 7 * 24 * 60 * 60 * 1000);
          const precio = esEstreno ? p.precios.estreno : p.precios.normal;
          const subtotal = precio * dias;
          total += subtotal;
          const tag = esEstreno ? "Estreno" : "Cartelera";
          return `<li>${p.titulo} — <em>${tag}</em> — $${precio.toFixed(2)} × ${dias} día(s) = <strong>$${subtotal.toFixed(2)}</strong></li>`;
        })
        .join("");

      $("#resumen").html(`
        <p><strong>Cliente:</strong> ${nombre}</p>
        <p><strong>Pago:</strong> ${pago}</p>
        <ul>${items}</ul>
        <p class="mt-2 fs-5"><strong>Total:</strong> $${total.toFixed(2)}</p>
      `);

      new bootstrap.Modal(document.getElementById("modalCompra")).show();

      $("#btnPagar")
        .off("click")
        .on("click", function () {
          alert("¡Pago exitoso! Gracias por su renta 😊");
          bootstrap.Modal.getInstance(document.getElementById("modalCompra")).hide();
        });
    });
  }

  /* =========================
   CONTACTO (pages/contacto.html)
   Bloque autónomo y seguro
========================= */
(function contactoInit() {
  // Si no estamos en contacto.html, no hace nada
  const form = document.getElementById("formContacto");
  if (!form) return;

  console.log("Contacto detectado…");

  const $err = $("#errores"); // contenedor de alertas

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const nombre = ($("#nombre").val() || "").trim();
    const email  = ($("#email").val()  || "").trim();
    const msg    = ($("#mensaje").val()|| "").trim();

    const errores = [];
    if (nombre.length < 3)
      errores.push("El nombre debe tener al menos 3 caracteres.");
    if (!/^\S+@\S+\.\S+$/.test(email))
      errores.push("Ingresa un correo electrónico válido.");
    if (msg.length < 20 || msg.length > 50)
      errores.push("El mensaje debe tener entre 20 y 50 caracteres.");

    if (errores.length) {
      $err.html(errores.map(t => `<div class="alert alert-danger py-2 mb-2">${t}</div>`).join(""));
      // respaldo visible por si el contenedor no se viera
      alert("Corrige los errores:\n• " + errores.join("\n• "));
      return;
    }

    $err.html('<div class="alert alert-success">Formulario válido. ¡Gracias por contactarnos!</div>');
    alert("¡Enviado! (Demo)");
    form.reset();
  });
})();
  }
);
