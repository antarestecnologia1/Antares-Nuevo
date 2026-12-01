/**
 * Pestaña «Taller» de Camiones › Consultar: lectura de novedades, filtros, resumen y orden.
 * Ejecutar: node qa/vehicle-workshop.test.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import {
  WORKSHOP_PERIOD_LABEL,
  WORKSHOP_PERIOD_ORDER,
  WORKSHOP_STATUS_LABEL,
  WORKSHOP_STATUS_TONE,
  WORKSHOP_TYPE_LABEL,
  WORKSHOP_TYPE_ORDER,
  buildWorkshopRows,
  compareWorkshopRows,
  countWorkshopFacets,
  formatWorkshopDate,
  formatWorkshopHours,
  formatWorkshopMoney,
  normalizeWorkshopLayout,
  normalizeWorkshopPeriodFilter,
  normalizeWorkshopPlateFilter,
  normalizeWorkshopStatusFilter,
  normalizeWorkshopTypeFilter,
  summarizeWorkshop,
  withoutWorkshopLog,
  workshopPeriodStart,
  workshopRowLabel,
  workshopRowPassesFilters,
  workshopStatusKey,
  workshopTypeKey
} from "../modules/domain/vehicle-workshop.logic.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const TODAY = "2026-11-30";

function ok(cond, msg) {
  assert.equal(Boolean(cond), true, msg);
}

/* ───────── Claves de estado y tipo ───────── */
ok(workshopStatusKey("Pendiente") === "pending", "Pendiente → pending");
ok(workshopStatusKey("En proceso") === "progress", "En proceso → progress");
ok(workshopStatusKey("en_proceso") === "progress", "en_proceso → progress");
ok(workshopStatusKey("Resuelto") === "done", "Resuelto → done");
ok(workshopStatusKey("Cerrado") === "done", "Cerrado → done");
ok(workshopStatusKey("") === "pending" && workshopStatusKey(null) === "pending", "sin estado = pendiente");
ok(workshopStatusKey("algo raro") === "pending", "estado desconocido = pendiente");
ok(workshopTypeKey("preventivo") === "preventivo", "tipo preventivo");
ok(workshopTypeKey("Mantenimiento correctivo") === "correctivo" && workshopTypeKey("Mantenimiento preventivo") === "preventivo", "acepta el texto largo del tipo");
ok(workshopTypeKey("correctivo") === "correctivo", "tipo correctivo");
ok(workshopTypeKey("Falla técnica") === "falla" && workshopTypeKey("falla") === "falla", "tipo falla");
ok(workshopTypeKey("") === "other" && workshopTypeKey("xyz") === "other", "tipo desconocido = other");
ok(WORKSHOP_STATUS_LABEL.progress === "En proceso" && WORKSHOP_TYPE_LABEL.falla === "Falla técnica", "etiquetas");

/* ───────── Filas ───────── */
const vehicles = [
  { id: "v1", plate: "abc123", brand: "Kenworth", model: "T800" },
  { id: "v2", plate: "XYZ987", brand: "Chevrolet", model: "NPR" }
];
const logs = [
  { id: "t1", date: "2026-11-10", vehicleId: "v1", plate: "ABC123", interventionType: "preventivo", description: "CAMBIO DE ACEITE", cost: 350000, downtimeHours: 2, followUpStatus: "Resuelto", registeredByName: "Julián Tobón", createdAt: "2026-11-10T14:00:00.000Z" },
  { id: "t2", date: "2026-11-28", vehicleId: "v2", plate: "XYZ987", interventionType: "correctivo", description: "FRENOS TRASEROS", cost: 1200000, downtimeHours: 12.5, followUpStatus: "En proceso", registeredByEmail: "j***@antares.co", createdAt: "2026-11-28T15:00:00.000Z" },
  { id: "t3", date: "2026-11-28", vehicleId: "v1", plate: "ABC123", interventionType: "falla", description: "FALLA EN REFRIGERACIÓN", cost: 0, downtimeHours: 0, followUpStatus: "Pendiente", createdAt: "2026-11-28T18:30:00.000Z" },
  { id: "t4", date: "2026-02-03", vehicleId: "borrado", plate: "QWE456", type: "preventivo", description: "REVISIÓN GENERAL", cost: 90000, downtimeHours: 1.5, status: "Resuelto", createdAt: "2026-02-03T10:00:00.000Z" }
];
const rows = buildWorkshopRows(logs, vehicles);

ok(rows.length === 4, "una fila por novedad");
ok(rows.map((r) => r.id).join(",") === "t3,t2,t1,t4", "más reciente primero; a igual fecha, el último registrado primero");
const t2 = rows.find((r) => r.id === "t2");
ok(t2.plate === "XYZ987" && t2.vehicleLabel === "Chevrolet NPR" && t2.vehicleId === "v2", "marca/modelo e id desde la flota");
ok(t2.registeredBy === "j***@antares.co", "sin nombre usa el correo enmascarado");
ok(rows.find((r) => r.id === "t1").registeredBy === "Julián Tobón", "con nombre usa el nombre");
ok(t2.open === true && rows.find((r) => r.id === "t1").open === false, "abierta = no resuelta");
ok(t2.typeLabel === "Correctivo" && t2.statusLabel === "En proceso", "etiquetas en español");
const t4 = rows.find((r) => r.id === "t4");
ok(t4.vehicleId === "" && t4.vehicleLabel === "" && t4.plate === "QWE456", "camión eliminado: conserva la placa guardada, sin ficha");
ok(t4.typeKey === "preventivo" && t4.statusKey === "done", "acepta `type` y `status` (formato anterior)");
const byPlateOnly = buildWorkshopRows([{ id: "t9", date: "2026-11-01", plate: "abc-123", interventionType: "preventivo", description: "X", followUpStatus: "Pendiente" }], vehicles);
ok(byPlateOnly[0].vehicleId === "v1" && byPlateOnly[0].plate === "ABC123", "resuelve el camión por placa cuando falta el id");
ok(buildWorkshopRows(null, null).length === 0 && buildWorkshopRows([null, 5, "x"], []).length === 0, "entradas inválidas no rompen");
ok(compareWorkshopRows({ date: "", createdAt: "", plate: "A", id: "1" }, { date: "2026-01-01", createdAt: "", plate: "A", id: "2" }) > 0, "sin fecha va al final");

/* ───────── Filtros ───────── */
const pass = (filters) => rows.filter((r) => workshopRowPassesFilters(r, filters, TODAY)).map((r) => r.id).sort().join(",");
ok(pass({}) === "t1,t2,t3,t4", "sin filtros pasan todas");
ok(pass({ status: "pending" }) === "t3" && pass({ status: "progress" }) === "t2" && pass({ status: "done" }) === "t1,t4", "estado");
ok(pass({ type: "preventivo" }) === "t1,t4" && pass({ type: "falla" }) === "t3", "tipo");
ok(pass({ plate: "ABC123" }) === "t1,t3" && pass({ plate: "abc-123" }) === "t1,t3", "camión (acepta guion y minúsculas)");
ok(pass({ search: "frenos" }) === "t2" && pass({ search: "FRENOS traseros" }) === "t2", "búsqueda por descripción");
ok(pass({ search: "refrigeracion" }) === "t3", "búsqueda sin tildes");
ok(pass({ search: "kenworth" }) === "t1,t3", "búsqueda por marca");
ok(pass({ search: "abc123 aceite" }) === "t1" && pass({ search: "aceite abc123" }) === "t1", "varias palabras, en cualquier orden");
ok(pass({ search: "abc123 frenos" }) === "", "todas las palabras deben coincidir");
ok(pass({ search: "28/11/2026" }) === "t2,t3", "búsqueda por fecha como se muestra");
ok(pass({ search: "1200000" }) === "t2", "búsqueda por costo");
ok(pass({ period: "30d" }) === "t1,t2,t3", "últimos 30 días");
ok(pass({ period: "year" }) === "t1,t2,t3,t4", "este año");
ok(pass({ period: "30d", status: "done" }) === "t1", "filtros combinados");
ok(pass({ status: "nada", type: "nada", period: "nada", plate: "" }) === "t1,t2,t3,t4", "valores inválidos = todos");
ok(workshopRowPassesFilters({ ...t2, date: "" }, { period: "30d" }, TODAY) === false, "sin fecha no entra en un periodo");
ok(workshopRowPassesFilters(t2, { period: "30d" }, "") === true, "sin «hoy» el periodo no limita");

/* ───────── Normalizadores y periodos ───────── */
ok(normalizeWorkshopStatusFilter("Progress") === "progress" && normalizeWorkshopStatusFilter("x") === "all", "normaliza estado");
ok(normalizeWorkshopTypeFilter("OTHER") === "other" && normalizeWorkshopTypeFilter(undefined) === "all", "normaliza tipo");
ok(normalizeWorkshopPeriodFilter("90D") === "90d" && normalizeWorkshopPeriodFilter("mes") === "all", "normaliza periodo");
ok(normalizeWorkshopPlateFilter(" abc-123 ") === "ABC123" && normalizeWorkshopPlateFilter("all") === "all" && normalizeWorkshopPlateFilter("") === "all", "normaliza camión");
ok(workshopPeriodStart("30d", "2026-11-30") === "2026-11-01", "30 días: hoy y los 29 anteriores (como el Dashboard)");
ok(workshopPeriodStart("90d", "2026-11-30") === "2026-09-02", "90 días");
ok(workshopPeriodStart("year", "2026-11-30") === "2026-01-01", "este año");
ok(workshopPeriodStart("all", "2026-11-30") === "" && workshopPeriodStart("30d", "") === "" && workshopPeriodStart("30d", "mal") === "", "sin límite");
ok(workshopPeriodStart("30d", "2026-03-05") === "2026-02-04", "cruza de mes sin depender de la zona horaria");

/* ───────── Resumen ───────── */
const sum = summarizeWorkshop(rows, TODAY);
ok(sum.total === 4 && sum.pending === 1 && sum.progress === 1 && sum.done === 2, "conteo por estado");
ok(sum.open === 2 && sum.openPlates === 2, "abiertas y camiones afectados");
ok(sum.cost === 1640000 && sum.hours === 16, "costo y horas acumulados");
ok(sum.recent.count === 3 && sum.recent.cost === 1550000 && sum.recent.hours === 14.5, "últimos 30 días");
ok(summarizeWorkshop(rows).recent.count === 0, "sin «hoy» no calcula los últimos 30 días");
ok(summarizeWorkshop([], TODAY).total === 0 && summarizeWorkshop(null).open === 0, "vacío");
const dup = summarizeWorkshop(buildWorkshopRows([
  { id: "a", date: "2026-11-20", plate: "AAA111", description: "x", followUpStatus: "Pendiente", downtimeHours: 0.1 },
  { id: "b", date: "2026-11-21", plate: "AAA111", description: "y", followUpStatus: "En proceso", downtimeHours: 0.2 }
]), TODAY);
ok(dup.openPlates === 1 && dup.hours === 0.3, "un camión con varias novedades abiertas cuenta una vez; sin errores de coma flotante");
const edge = summarizeWorkshop(buildWorkshopRows([
  { id: "e1", date: "2026-11-01", plate: "AAA111", description: "dentro", followUpStatus: "Resuelto", cost: 1 },
  { id: "e2", date: "2026-10-31", plate: "AAA111", description: "fuera", followUpStatus: "Resuelto", cost: 1 }
]), TODAY);
ok(edge.recent.count === 1, "el día 30 hacia atrás (hoy−29) entra; el anterior no");

/* ───────── Conteos de filtros ───────── */
const facets = countWorkshopFacets(rows);
ok(facets.status.pending === 1 && facets.status.progress === 1 && facets.status.done === 2, "conteo de estados");
ok(facets.type.preventivo === 2 && facets.type.correctivo === 1 && facets.type.falla === 1 && facets.type.other === 0, "conteo de tipos");
ok(facets.plates.map(([plate, n]) => `${plate}:${n}`).join(",") === "ABC123:2,QWE456:1,XYZ987:1", "camiones con novedades, ordenados");

/* ───────── Formatos ───────── */
ok(formatWorkshopDate("2026-11-30") === "30/11/2026" && formatWorkshopDate("") === "—" && formatWorkshopDate("2026-11-30T10:00:00Z") === "30/11/2026", "fecha DD/MM/AAAA");
ok(formatWorkshopHours(0) === "Sin parada" && formatWorkshopHours(-3) === "Sin parada" && formatWorkshopHours("x") === "Sin parada", "sin horas");
ok(/^12,5 h$/.test(formatWorkshopHours(12.5)) && /^2 h$/.test(formatWorkshopHours(2)), "horas con coma decimal");
ok(/^\$1[.,\s ]?500[.,\s ]?000$/.test(formatWorkshopMoney(1500000)) && formatWorkshopMoney("x") === "$0", "dinero en pesos");

/* ───────── Cableado en el módulo (pestaña, permisos, exportación y guardado) ───────── */
const utils = read("modules/core/utils.js");
ok(/VEHICLE_SECTIONS = new Set\(\[[^\]]*"workshop"[^\]]*\]\)/.test(utils), "utils: «workshop» es una sección válida");
ok(/VEHICLE_DATA_SECTIONS = new Set\(\[[^\]]*"workshop"[^\]]*\]\)/.test(utils), "utils: «workshop» es una sección de Consultar (no de Registrar)");

const domain = read("modules/domain/vehicles.domain.js");
["buildWorkshopRows", "summarizeWorkshop", "workshopRowPassesFilters", "countWorkshopFacets"].forEach((name) => {
  ok(new RegExp(`\\b${name}\\b`).test(domain), `vehicles.domain re-exporta ${name}`);
});

const camiones = read("modules/app/camiones.js");
ok(camiones.includes('data-vehicle-data-pane="workshop"'), "camiones: panel de Taller en Consultar");
ok(/\{ id: "workshop", label: "Taller"/.test(camiones), "camiones: pestaña Taller en Consultar");
ok(/canDo\(currentUser\(\), "history", "view"\)/.test(camiones), "camiones: Taller se ve con el permiso de Historial (el servidor solo envía los datos a quien lo tiene)");
ok(/id: "workshop"[\s\S]{0,400}canDo\(undefined, "history", "export"\)/.test(camiones), "camiones: exportar Taller exige permiso de exportar Historial");
ok(/id: "workshop"[\s\S]{0,900}itemSelector: "\.vwk-cards \[data-workshop-id\], \.vwk-table tr\[data-workshop-id\]"/.test(camiones), "camiones: filas y tarjetas del Taller con id propio (no se mezclan con la selección de Flota)");
ok(/id: "workshop"[\s\S]{0,900}anchor: \(root\) => root\.querySelector\("\.vwk-cards"\) \|\| root\.querySelector\("\.vwk-table-wrap"\)/.test(camiones), "camiones: la barra de selección del Taller se ancla a la vista activa (tarjetas o lista)");
ok(/<tr data-workshop-id=/.test(camiones) && !/<tr data-vehicle-id="\$\{escapeAttr\(r\.id\)\}"/.test(camiones), "camiones: cada fila del Taller lleva su propio id");

const techSubmit = camiones.slice(camiones.indexOf('const technicalLogForm = document.getElementById("form-technical-log")'));
const techBlock = techSubmit.slice(0, techSubmit.indexOf("vehicles-simit-refresh"));
ok(techBlock.includes('section: "workshop"') && techBlock.includes("renderPortalView()"), "guardar una novedad deja al usuario en Consultar › Taller");
ok(!techBlock.includes('setView("history")'), "guardar una novedad ya no salta al Historial");

/* Plantilla de la tabla del Taller */
const paneSrc = camiones.slice(camiones.indexOf("function vehiclesWorkshopPaneHtml("), camiones.indexOf("function vehiclesHtml() {"));
ok(!/class="[^"]*vehicle-fleet-list-wrap/.test(paneSrc), "tabla Taller: no usa .vehicle-fleet-list-wrap (es el ancla de respaldo de la barra de selección de Flota y la dibujaría dentro de Taller)");
const headCols = (paneSrc.match(/<thead><tr>([\s\S]*?)<\/tr><\/thead>/) || [])[1] || "";
const rowTpl = (paneSrc.match(/<tr data-workshop-id=[\s\S]*?<\/tr>/) || [])[0] || "";
const thCount = (headCols.match(/<th>/g) || []).length;
const tdCount = (rowTpl.match(/<td[ >]/g) || []).length;
ok(thCount > 0 && thCount === tdCount, `tabla Taller: ${thCount} encabezados y ${tdCount} celdas por fila`);
ok((rowTpl.match(/<td data-label="[^"]+"/g) || []).length === tdCount, "tabla Taller: todas las celdas llevan data-label (vista de tarjeta en el celular)");
ok(/<th>Novedad<\/th>/.test(headCols) && /data-label="Novedad"/.test(rowTpl), "tabla Taller: columna «Novedad» con el tipo y la descripción juntos");

const css = read("styles/vehicles-module.css");
ok(/\.vehicles-studio \.vwk-/.test(css), "estilos .vwk-* de la pestaña Taller");
ok(/body\[data-theme="dark"\] \.vehicles-studio \.vwk-/.test(css), "estilos .vwk-* en modo oscuro");
ok(/\.vehicles-studio \.simit-search input \{[^}]*border: 0 !important/.test(css), "buscador sin doble borde en SIMIT y Taller");
ok(/body\[data-theme="dark"\] \.vehicles-studio \.simit-pill \{/.test(css), "píldoras legibles en modo oscuro");


/* ───────── Vista (lista o tarjetas) y eliminación de novedades ───────── */
ok(normalizeWorkshopLayout("list") === "list" && normalizeWorkshopLayout(" LIST ") === "list", "vista: lista");
ok(normalizeWorkshopLayout("cards") === "cards" && normalizeWorkshopLayout("") === "cards" && normalizeWorkshopLayout(null) === "cards" && normalizeWorkshopLayout("grid") === "cards", "vista: lo demás es tarjetas (como Flota)");
const base = [{ id: "a" }, { id: "b" }, { id: 7 }];
ok(withoutWorkshopLog(base, "b").map((l) => l.id).join() === "a,7", "quita solo la novedad indicada");
ok(withoutWorkshopLog(base, 7).length === 2 && withoutWorkshopLog(base, "7").length === 2, "el id se compara como texto");
ok(withoutWorkshopLog(base, "zzz").length === 3 && withoutWorkshopLog(base, "zzz") !== base, "si no existe devuelve una copia igual");
ok(base.length === 3, "no modifica la lista original");
ok(withoutWorkshopLog(null, "a").length === 0 && withoutWorkshopLog(base, "").length === 3 && withoutWorkshopLog(base, undefined).length === 3, "entradas vacías no rompen ni borran nada");
ok(workshopRowLabel(t2) === "Correctivo · XYZ987 · 28/11/2026" && workshopRowLabel({}) === "", "texto corto de la novedad para la confirmación");

/* Renderizado real de la pestaña: se evalúa la función de camiones.js con piezas mínimas. */
const camionesSrc = read("modules/app/camiones.js");
const paneFnSrc = camionesSrc.slice(camionesSrc.indexOf("function vehiclesWorkshopPaneHtml("), camionesSrc.indexOf("function vehiclesHtml() {"));
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sandbox = {
  IC: new Proxy({}, { get: (_t, key) => `<svg data-ic="${String(key)}"></svg>` }),
  escapeHtml: esc,
  escapeAttr: esc,
  emptyState: (msg) => `<div class="empty">${esc(msg)}</div>`,
  ucTile: ({ label = "", value = "" }) => `<div class="uc-tile">${esc(label)}: ${esc(value)}</div>`,
  renderAgActionMenu: (items) =>
    `<details class="ag-menu">${(items || []).filter(Boolean).map((i) => (i === "sep" ? "<hr>" : `<button data-action="${esc(i.action)}" data-id="${esc(i.id)}">${esc(i.label)}</button>`)).join("")}</details>`,
  WORKSHOP_TYPE_ORDER, WORKSHOP_TYPE_LABEL, WORKSHOP_PERIOD_ORDER, WORKSHOP_PERIOD_LABEL, WORKSHOP_STATUS_TONE,
  formatWorkshopDate, formatWorkshopHours, formatWorkshopMoney, summarizeWorkshop
};
vm.createContext(sandbox);
vm.runInContext(`${paneFnSrc}\nthis.vehiclesWorkshopPaneHtml = vehiclesWorkshopPaneHtml;`, sandbox);
const evilRows = buildWorkshopRows([...logs, { id: "t5", date: "2026-11-29", vehicleId: "v1", plate: "ABC123", interventionType: "correctivo", description: '<img src=x onerror="alert(1)">', cost: 5, downtimeHours: 0, followUpStatus: "Pendiente" }], vehicles);
const render = (over = {}) =>
  sandbox.vehiclesWorkshopPaneHtml({
    rows: evilRows,
    filtered: evilRows,
    visible: evilRows,
    facets: countWorkshopFacets(evilRows),
    summary: summarizeWorkshop(evilRows, TODAY),
    filters: { search: "", status: "all", type: "all", period: "all", plate: "all" },
    filtersOn: false,
    canCreate: true,
    canDelete: false,
    layout: "cards",
    moreBar: "",
    ...over
  });
const count = (html, re) => (html.match(re) || []).length;

const cardsHtml = render({ layout: "cards" });
const listHtml = render({ layout: "list" });
ok(count(cardsHtml, /<article[^>]*data-workshop-id=/g) === evilRows.length && !/<table/.test(cardsHtml), "tarjetas: una por novedad y sin tabla");
ok(cardsHtml.includes('class="vwk-cards"') && !/vehicle-ops-cards|vehicle-fleet-list-wrap/.test(cardsHtml), "tarjetas: rejilla propia (no usa las anclas de Flota)");
ok(count(listHtml, /<tr data-workshop-id=/g) === evilRows.length && !/vwk-cards/.test(listHtml) && count(listHtml, /<article[^>]*data-workshop-id=/g) === 0, "lista: una fila por novedad y sin tarjetas");
ok(/data-layout="cards"[^>]*aria-pressed="true"/.test(cardsHtml) && /data-layout="list"[^>]*aria-pressed="false"/.test(cardsHtml), "selector: tarjetas activa");
ok(/data-layout="list"[^>]*aria-pressed="true"/.test(listHtml) && /data-layout="cards"[^>]*aria-pressed="false"/.test(listHtml), "selector: lista activa");
ok(/btn-primary" data-action="vehicles-workshop-layout" data-layout="cards"/.test(cardsHtml) && /btn-outline" data-action="vehicles-workshop-layout" data-layout="list"/.test(cardsHtml), "selector: la activa va en azul, la otra con borde (como Flota)");
const emptyHtml = render({ rows: [], filtered: [], visible: [] });
ok(!/vehicles-workshop-layout/.test(emptyHtml) && /Registrar novedad/.test(emptyHtml), "sin novedades no hay selector de vista");
ok(/vehicles-workshop-layout/.test(render({ filtered: [], visible: [] })), "con filtros sin resultados el selector sigue disponible");

/* Eliminar: solo con permiso, en la lista y en la tarjeta */
ok(!/vehicles-workshop-delete/.test(cardsHtml) && !/vehicles-workshop-delete/.test(listHtml), "sin permiso no hay botón de eliminar (ni en tarjetas ni en lista)");
const delCards = render({ layout: "cards", canDelete: true });
const delList = render({ layout: "list", canDelete: true });
ok(count(delCards, /data-action="vehicles-workshop-delete" data-id="[^"]+"/g) === evilRows.length, "tarjetas: «Eliminar novedad» en el menú de cada una");
ok(count(delList, /data-action="vehicles-workshop-delete" data-id="[^"]+"/g) === evilRows.length, "lista: botón de eliminar en cada fila");
ok(evilRows.every((r) => delCards.includes(`data-action="vehicles-workshop-delete" data-id="${r.id}"`) && delList.includes(`data-action="vehicles-workshop-delete" data-id="${r.id}"`)), "cada botón lleva el id de SU novedad");
const t4Card = (delCards.match(/<article[^>]*data-workshop-id="t4"[\s\S]*?<\/article>/) || [""])[0];
ok(/Camión eliminado/.test(t4Card) && !/data-action="view-vehicle"/.test(t4Card) && /vehicles-workshop-delete/.test(t4Card), "camión eliminado: no ofrece ver ficha pero sí eliminar la novedad");
const t1Card = (delCards.match(/<article[^>]*data-workshop-id="t1"[\s\S]*?<\/article>/) || [""])[0];
ok(count(t1Card, /data-action="view-vehicle"/g) === 2 && /Ver camión/.test(t1Card), "con camión: ver ficha (menú y botón principal)");
const t4Row = (delList.match(/<tr data-workshop-id="t4"[\s\S]*?<\/tr>/) || [""])[0];
ok(/Camión eliminado/.test(t4Row) && /vehicles-workshop-delete/.test(t4Row) && !/view-vehicle/.test(t4Row), "lista: camión eliminado muestra el aviso y el botón de eliminar");
ok(!/<img src=x/.test(delCards) && !/<img src=x/.test(delList) && /&lt;img src=x/.test(delCards), "la descripción se escapa (sin HTML inyectado) en tarjetas y lista");
ok(/<td data-label="Acciones"[^>]*><\/td>/.test(render({ layout: "list", rows: [t4], filtered: [t4], visible: [t4], canDelete: false }).replace(/Camión eliminado/g, "")) === false, "lista: la celda de acciones nunca queda rota");

/* Permiso y servidor */
ok(/canViewWorkshop =[\s\S]{0,400}canDeleteVeh/.test(camionesSrc), "camiones: Taller también lo ve quien puede eliminar en Camiones (si no, su lista llegaría vacía)");
ok(/canDelete: canDeleteVeh/.test(camionesSrc) && /layout: workshopLayout/.test(camionesSrc), "camiones: la pestaña recibe el permiso de eliminar y la vista elegida");
ok(/workshopLayout: normalizeWorkshopLayout\(btn\.dataset\.layout\)/.test(camionesSrc) && /vehicles-workshop-layout/.test(camionesSrc), "camiones: el botón de vista guarda la elección y repinta");
const delBlock = camionesSrc.slice(camionesSrc.indexOf("[data-action='vehicles-workshop-delete']"), camionesSrc.indexOf("[data-action='vehicles-workshop-render-more']"));
ok(delBlock.includes("abortUnlessCanDeleteVehicle()"), "eliminar: exige el permiso de eliminar en Camiones");
ok(delBlock.includes("openConfirmModal(") && delBlock.includes("no se puede deshacer"), "eliminar: pide confirmación");
ok(delBlock.includes('postPortalAuthorized("/portal/fleet/maintenance-logs/delete", { id: logId })'), "eliminar: llama al endpoint del servidor");
ok(delBlock.indexOf("postPortalAuthorized(") < delBlock.indexOf("withoutWorkshopLog("), "eliminar: primero el servidor, después la copia local");
ok(/write\(KEYS\.vehicleTechnicalLogs, withoutWorkshopLog\([^)]*\)[^)]*\), \{ skipSyncSchedule: true \}\)/.test(delBlock), "eliminar: actualiza la copia local sin sincronización masiva");
ok(!/removeFromPortalListAwaitServer|writeAwaitServerDelete/.test(delBlock), "eliminar: no usa sync-key (exigiría permisos de Historial y podría reponer filas)");
ok(delBlock.includes('userMessage("technicalDeleted")') && read("modules/core/feedback-messages.js").includes("technicalDeleted:"), "eliminar: aviso de éxito");

const controller = read("apps/api/src/portal/portal.controller.ts").replace(/\r/g, "");
const service = read("apps/api/src/portal/portal.service.ts");
const dto = read("apps/api/src/portal/dto/delete-fleet-maintenance-log.dto.ts").replace(/\r/g, "");
ok(/@Post\("fleet\/maintenance-logs\/delete"\)\s+deleteFleetMaintenanceLog\([\s\S]{0,120}?dto: DeleteFleetMaintenanceLogDto\)/.test(controller) && /this\.portal\.deleteFleetMaintenanceLog\(req\.user\.userId, req\.user\.role, dto\.id\)/.test(controller), "API: ruta POST /portal/fleet/maintenance-logs/delete");
ok(/class DeleteFleetMaintenanceLogDto \{\s+@IsUUID\(\)\s+id!: string;/.test(dto), "API: el cuerpo solo trae un id UUID");
const delMethod = service.slice(service.indexOf("async deleteFleetMaintenanceLog("), service.indexOf("private mapFuelLogDbRow("));
ok(/if \(!this\.isAdmin\(role\)\) \{[\s\S]{0,200}canDeleteVehicleByPermission\(permissionSet\)\) throw new ForbiddenException\(\)/.test(delMethod), "API: solo administrador o permiso de eliminar en Camiones");
ok(/DELETE FROM registros_mantenimiento_vehiculo\s+WHERE id = \$1::uuid/.test(delMethod) && delMethod.includes("PG_UUID_V4_RE.test(id)"), "API: borra por id validado");
ok(/insertPortalAuditEventTx\([\s\S]{0,400}action: "delete"[\s\S]{0,200}moduleId: "vehicles"/.test(delMethod) && delMethod.indexOf("BEGIN") < delMethod.indexOf("DELETE FROM") && delMethod.indexOf("insertPortalAuditEventTx(") < delMethod.indexOf('"COMMIT"'), "API: el borrado y su auditoría van en una transacción");
ok(/removed: false/.test(delMethod), "API: si ya no existe responde ok (la pantalla solo la quita)");
ok(/canVehicleTechnicalLogsBootstrap = isClient\s+\? false\s+: canTransportHistory \|\| this\.canDeleteVehicleByPermission\(permissionSet\)/.test(service), "API: las novedades las reciben Historial/Reportería y quien puede eliminarlas; nunca los clientes");
ok(service.includes("canVehicleTechnicalLogsBootstrap ? this.loadVehicleTechnicalLogs() : Promise.resolve([])") && !service.includes("canTransportHistoryBootstrap ? this.loadVehicleTechnicalLogs()"), "API: el arranque carga las novedades con la nueva regla");
ok(service.includes("canTransportHistoryBootstrap ? this.loadFuelLogs()"), "API: combustible sigue limitado a Historial/Reportería");

const cssSrc = read("styles/vehicles-module.css");
ok(/\.vehicles-studio \.vwk-cards \{[^}]*display: grid/.test(cssSrc) && /\.vehicles-studio \.vwk-card \.vwk-card__desc \{[^}]*-webkit-line-clamp: 3/.test(cssSrc), "estilos: rejilla de tarjetas del Taller y descripción recortada a 3 líneas");

console.log("OK vehicle-workshop: lógica, filtros, resumen y cableado");
