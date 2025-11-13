// ====== MANEJO DE CORRELATIVO ======
function obtenerCorrelativo() {
  let numero = localStorage.getItem("correlativo");
  if (!numero) numero = 45; // número inicial
  return parseInt(numero);
}

function actualizarCorrelativo() {
  let numero = obtenerCorrelativo() + 1;
  localStorage.setItem("correlativo", numero);
  return numero;
}

// ====== VARIABLES GLOBALES ======
let tecnicos = [];
let articulos = [];

// ====== CARGA INICIAL ======
document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("numero").textContent = obtenerCorrelativo().toString().padStart(6, "0");

  try {
    tecnicos = await fetch("tecnicos.json").then(r => r.json());
    articulos = await fetch("articulos.json").then(r => r.json());

    // Adaptar técnicos
    tecnicos = tecnicos.map(t => ({
      nombre: t["NOMBRE DEL CLIENTE"]?.trim() || "",
      dni: (t["DNI"] ?? "").toString().trim()
    }));

    // Adaptar artículos
    articulos = articulos.map(a => ({
      codigo: (a["CODIGO SAP"] ?? "").toString(),
      descripcion: a["Descripción"] ?? "",
      und: a["UND"] ?? ""
    }));

    // Rellenar select técnicos
    const select = document.getElementById("tecnico");
    tecnicos.forEach(t => {
      const opt = document.createElement("option");
      opt.textContent = t.nombre;
      select.appendChild(opt);
    });

    // Fechas actuales
    const hoy = new Date().toISOString().split("T")[0];
    document.getElementById("fecha_solicitud").value = hoy;
    document.getElementById("fecha_entrega").value = hoy;

    // Eventos
    select.addEventListener("change", actualizarDNI);
    document.getElementById("agregar-fila").addEventListener("click", agregarFila);
    document.getElementById("body-articulos").addEventListener("input", manejarInput);
    document.getElementById("vista-previa").addEventListener("click", onVistaPrevia);
    document.getElementById("exportar-pdf").addEventListener("click", exportarPDF);
  } catch (error) {
    console.error("Error al cargar JSON:", error);
    alert("No se pudieron cargar los datos. Revisa que los JSON estén en la misma carpeta.");
  }
});

// ====== FUNCIONES ======
function actualizarDNI() {
  const nombre = document.getElementById("tecnico").value;
  const tecnico = tecnicos.find(t => t.nombre === nombre);
  document.getElementById("dni").value = tecnico ? tecnico.dni : "";
}

function manejarInput(e) {
  if (e.target.classList.contains("descripcion")) {
    const texto = e.target.value.toLowerCase();
    cerrarListas();
    if (!texto) return;

    const coincidencias = articulos.filter(a => (a.descripcion || "").toLowerCase().includes(texto));
    const lista = document.createElement("div");
    lista.className = "autocomplete-list";
    e.target.parentNode.appendChild(lista);

    coincidencias.slice(0, 5).forEach(item => {
      const opcion = document.createElement("div");
      opcion.textContent = item.descripcion;
      opcion.addEventListener("click", () => {
        e.target.value = item.descripcion;
        const fila = e.target.closest("tr");
        fila.querySelector(".codigo").textContent = item.codigo;
        fila.querySelector(".und").textContent = item.und;
        cerrarListas();
      });
      lista.appendChild(opcion);
    });
  }

  if (e.target.classList.contains("cantidad")) calcularTotal();
}

function cerrarListas() {
  document.querySelectorAll(".autocomplete-list").forEach(el => el.remove());
}
document.addEventListener("click", cerrarListas);

function agregarFila() {
  const cuerpo = document.getElementById("body-articulos");
  const index = cuerpo.children.length + 1;
  const fila = document.createElement("tr");
  fila.innerHTML = `
    <td>${index}</td>
    <td><input class="descripcion" type="text" placeholder="Buscar artículo..."></td>
    <td contenteditable="true" class="codigo editable" placeholder="Código..."></td>
    <td contenteditable="true" class="und editable" placeholder="UND..."></td>
    <td><input class="cantidad" type="number" min="0" value="0"></td>
  `;
  cuerpo.appendChild(fila);
}


function calcularTotal() {
  let total = 0;
  document.querySelectorAll(".cantidad").forEach(input => total += Number(input.value) || 0);
  document.getElementById("total").textContent = total;
}

// ====== VISTA PREVIA ======
function llenarPlantillaPDF() {
  document.getElementById("pdf-numero").textContent = document.getElementById("numero").textContent;
  document.getElementById("pdf-tecnico").textContent = document.getElementById("tecnico").value;
  document.getElementById("pdf-dni").textContent = document.getElementById("dni").value;
  document.getElementById("pdf-fecha-solicitud").textContent = document.getElementById("fecha_solicitud").value;
  document.getElementById("pdf-fecha-entrega").textContent = document.getElementById("fecha_entrega").value;
  document.getElementById("pdf-total").textContent = document.getElementById("total").textContent;
  document.getElementById("pdf-notas").textContent = document.getElementById("notas").value;

  const cuerpoPDF = document.querySelector("#pdf-articulos tbody");
  cuerpoPDF.innerHTML = "";

  document.querySelectorAll("#body-articulos tr").forEach((fila, i) => {
    const descripcion = fila.querySelector(".descripcion")?.value || "";
    const codigo = fila.querySelector(".codigo")?.textContent || "";
    const und = fila.querySelector(".und")?.textContent || "";
    const cantidad = fila.querySelector(".cantidad")?.value || "";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${codigo}</td>
      <td>${descripcion}</td>
      <td>${und}</td>
      <td style="text-align:center">${cantidad}</td>
    `;
    cuerpoPDF.appendChild(tr);
  });
}

function onVistaPrevia() {
  // 🔹 Incrementa correlativo y refleja en HTML
  const nuevo = actualizarCorrelativo();
  document.getElementById("numero").textContent = nuevo.toString().padStart(6, "0");

  // Llenar plantilla con todos los datos (incluye notas)
  llenarPlantillaPDF();

  const plantilla = document.getElementById("plantillaPDF");
  plantilla.classList.remove("oculto");
  plantilla.scrollIntoView({ behavior: "smooth" });
}

// ====== EXPORTAR PDF ======
async function exportarPDF() {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF("p", "mm", "a4");

  // COLORES Y FUENTES
  const azul = [0, 45, 114];
  const grisClaro = [234, 240, 252];
  pdf.setFont("helvetica", "bold");

  // ENCABEZADO
  pdf.setTextColor(...azul);
  pdf.setFontSize(12);
  pdf.text("ASCENSORES ASTECA SOCIEDAD ANÓNIMA CERRADA", 105, 15, { align: "center" });
  pdf.setFontSize(10);
  pdf.text("RUC: 20613396338", 105, 20, { align: "center" });
  pdf.setDrawColor(...azul);
  pdf.line(10, 23, 200, 23);

  // SUBTÍTULO
  pdf.setFontSize(11);
  pdf.setTextColor(0, 0, 0);
  pdf.text(`N° ${document.getElementById("numero").textContent}`, 15, 32);
  pdf.setFont("helvetica", "bold");
  pdf.text("Solicitud de traslado", 195, 32, { align: "right" });

  // INFORMACIÓN
  const tecnico = document.getElementById("tecnico").value || "";
  const dni = document.getElementById("dni").value || "";
  const fechaSolicitud = document.getElementById("fecha_solicitud").value || "";
  const fechaEntrega = document.getElementById("fecha_entrega").value || "";

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...azul);
  pdf.text("Técnico:", 15, 42);
  pdf.text("Fecha solicitud", 125, 42);
  pdf.text("DNI", 15, 47);
  pdf.text("Fecha de entrega", 125, 47);
  pdf.setTextColor(0, 0, 0);
  pdf.text(tecnico, 35, 42);
  pdf.text(fechaSolicitud, 165, 42);
  pdf.text(dni, 35, 47);
  pdf.text(fechaEntrega, 165, 47);

  // ALMACÉN
  pdf.setFillColor(...grisClaro);
  pdf.rect(10, 58, 190, 7, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(...azul);
  pdf.text("Almacén de entrada:", 15, 63);
  pdf.setTextColor(0, 0, 0);
  pdf.text("MANTTO - ASCENSORES ASTECA SAC", 65, 63);

  // TABLA
  const startY = 72;
  const headers = ["#", "Número de artículo", "Descripción", "UND", "Cantidad"];
  const colX = [10, 20, 65, 160, 180];
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setFillColor(...grisClaro);
  pdf.rect(10, startY, 190, 8, "F");
  pdf.setTextColor(0, 0, 0);
  headers.forEach((h, i) => pdf.text(h, colX[i] + 1, startY + 5));

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  let y = startY + 10;

  const filas = document.querySelectorAll("#body-articulos tr");
  filas.forEach((fila, index) => {
    const descripcion = fila.querySelector(".descripcion")?.value || "";
    const codigo = fila.querySelector(".codigo")?.textContent || "";
    const und = fila.querySelector(".und")?.textContent || "";
    const cantidad = fila.querySelector(".cantidad")?.value || "";

    pdf.text(String(index + 1), colX[0] + 1, y + 5);
    pdf.text(codigo, colX[1] + 1, y + 5);
    pdf.text(descripcion.substring(0, 60), colX[2] + 1, y + 5);
    pdf.text(und, colX[3] + 3, y + 5);
    pdf.text(cantidad, colX[4] + 3, y + 5);

    pdf.setDrawColor(...azul);
    pdf.line(10, y + 7, 200, y + 7);
    y += 8;
  });

  // TOTAL
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text(`TOTAL: ${document.getElementById("total").textContent}`, 195, y + 10, { align: "right" });

  // NOTAS
  const notas = document.getElementById("notas").value.trim();
  if (notas) {
    pdf.setFont("helvetica", "bold");
    pdf.text("Notas:", 15, y + 20);
    pdf.setFont("helvetica", "normal");
    const lineas = pdf.splitTextToSize(notas, 180);
    pdf.text(lineas, 15, y + 25);
  }

  // GUARDAR PDF
  const tecnicoNombre = (tecnico || "SIN_TECNICO").replace(/\s+/g, "_").toUpperCase();
  const correlativoActual = document.getElementById("numero").textContent;
  pdf.save(`ST-${tecnicoNombre}-${correlativoActual}.pdf`);

  // 🔹 Incrementa correlativo para el siguiente documento
  const nuevo = actualizarCorrelativo();
  document.getElementById("numero").textContent = nuevo.toString().padStart(6, "0");
}
