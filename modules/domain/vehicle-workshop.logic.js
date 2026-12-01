/**
 * Reglas puras de la pestaña «Taller» (Camiones › Consultar): lectura de cada novedad, filtros,
 * resumen y orden. Sin DOM ni almacenamiento: las usan `modules/app/camiones.js` y las pruebas.
 *
 * Una «novedad de taller» es una fila de `registros_mantenimiento_vehiculo` (mantenimiento preventivo,
 * correctivo o falla técnica) tal como la deja `normalizeVehicleTechnicalLogPortalRow` en el portal.
 */
import { normalizeVehiclePlate } from "./vehicles.logic.js";

/** Tipos de intervención del formulario «Novedad de taller» (+ «other» para valores antiguos). */
export const WORKSHOP_TYPE_ORDER = Object.freeze(["preventivo", "correctivo", "falla"]);
export const WORKSHOP_TYPE_LABEL = Object.freeze({
  preventivo: "Preventivo",
  correctivo: "Correctivo",
  falla: "Falla técnica",
  other: "Otro"
});

/** Clave de filtro ↔ texto que guarda la base («Pendiente», «En proceso», «Resuelto»). */
export const WORKSHOP_STATUS_ORDER = Object.freeze(["pending", "progress", "done"]);
export const WORKSHOP_STATUS_LABEL = Object.freeze({
  pending: "Pendiente",
  progress: "En proceso",
  done: "Resuelto"
});
/** Tono de la píldora de estado (`ag-status--*`). */
export const WORKSHOP_STATUS_TONE = Object.freeze({
  pending: "warn",
  progress: "busy",
  done: "ok"
});

export const WORKSHOP_PERIOD_ORDER = Object.freeze(["30d", "90d", "year"]);
export const WORKSHOP_PERIOD_LABEL = Object.freeze({
  all: "Todo el historial",
  "30d": "Últimos 30 días",
  "90d": "Últimos 90 días",
  year: "Este año"
});

const WORKSHOP_STATUS_FILTERS = new Set(["all", ...WORKSHOP_STATUS_ORDER]);
const WORKSHOP_TYPE_FILTERS = new Set(["all", ...WORKSHOP_TYPE_ORDER, "other"]);
const WORKSHOP_PERIOD_FILTERS = new Set(["all", ...WORKSHOP_PERIOD_ORDER]);

/** Minúsculas y sin tildes: la búsqueda no distingue «Frenos» de «frénos». */
function plain(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

function ymdOf(value) {
  const text = String(value ?? "").trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

function numberOf(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Evita restos como 0.30000000000000004 al sumar horas de 0,5 en 0,5. */
function round2(value) {
  return Math.round(value * 100) / 100;
}

/** «Pendiente» | «En proceso» | «Resuelto» (o variantes) → pending | progress | done. Lo desconocido es pendiente. */
export function workshopStatusKey(raw) {
  const key = plain(raw).replace(/[_-]+/g, " ");
  if (!key) return "pending";
  if (/^(resuel|cerrad|complet|finaliz|termin)/.test(key)) return "done";
  if (/(proceso|curso|progres)/.test(key)) return "progress";
  return "pending";
}

/** preventivo | correctivo | falla | other. Acepta también el texto largo («Mantenimiento correctivo», «Falla técnica»). */
export function workshopTypeKey(raw) {
  const key = plain(raw);
  if (key.includes("prevent")) return "preventivo";
  if (key.includes("correct")) return "correctivo";
  if (key.includes("fall") || key.includes("averi")) return "falla";
  return "other";
}

export function normalizeWorkshopStatusFilter(raw) {
  const value = String(raw || "all").trim().toLowerCase();
  return WORKSHOP_STATUS_FILTERS.has(value) ? value : "all";
}

export function normalizeWorkshopTypeFilter(raw) {
  const value = String(raw || "all").trim().toLowerCase();
  return WORKSHOP_TYPE_FILTERS.has(value) ? value : "all";
}

export function normalizeWorkshopPeriodFilter(raw) {
  const value = String(raw || "all").trim().toLowerCase();
  return WORKSHOP_PERIOD_FILTERS.has(value) ? value : "all";
}

/** Vista de la pestaña Taller: «cards» (tarjetas, igual que Flota) o «list» (tabla). Lo desconocido es tarjetas. */
export function normalizeWorkshopLayout(raw) {
  return String(raw || "").trim().toLowerCase() === "list" ? "list" : "cards";
}

/**
 * Lista de novedades sin la que tiene ese id (no modifica la original). Sirve para quitar de la vista local
 * una novedad ya eliminada en el servidor sin tocar las demás.
 * @returns {Array<object>}
 */
export function withoutWorkshopLog(logs, id) {
  const target = String(id ?? "").trim();
  const list = Array.isArray(logs) ? logs : [];
  if (!target) return list.slice();
  return list.filter((log) => String(log?.id ?? "") !== target);
}

/** Texto corto de una novedad para confirmaciones y avisos: «Preventivo · ABC123 · 20/11/2026». */
export function workshopRowLabel(row) {
  return [row?.typeLabel, row?.plate, row?.date ? formatWorkshopDate(row.date) : ""].filter(Boolean).join(" · ");
}

/** «all» o la placa en mayúsculas y sin separadores («abc-123» → «ABC123»). */
export function normalizeWorkshopPlateFilter(raw) {
  const text = String(raw ?? "").trim();
  if (!text || text.toLowerCase() === "all") return "all";
  return normalizeVehiclePlate(text) || "all";
}

/** Suma (o resta) días a una fecha AAAA-MM-DD sin depender de la zona horaria del equipo. */
function shiftYmd(ymd, days) {
  const base = ymdOf(ymd);
  if (!base) return "";
  const [year, month, day] = base.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + Number(days || 0))).toISOString().slice(0, 10);
}

/**
 * Primer día (AAAA-MM-DD) que entra en el periodo; vacío = sin límite. `today` es la fecha de hoy (Colombia).
 * «Últimos 30 días» cuenta hoy y los 29 anteriores, igual que el periodo del Dashboard.
 */
export function workshopPeriodStart(period, today) {
  const todayYmd = ymdOf(today);
  const key = normalizeWorkshopPeriodFilter(period);
  if (!todayYmd || key === "all") return "";
  if (key === "30d") return shiftYmd(todayYmd, -29);
  if (key === "90d") return shiftYmd(todayYmd, -89);
  return `${todayYmd.slice(0, 4)}-01-01`;
}

/** AAAA-MM-DD → DD/MM/AAAA (como el resto del portal). */
export function formatWorkshopDate(ymd) {
  const value = ymdOf(ymd);
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export function formatWorkshopMoney(value) {
  return `$${Math.round(numberOf(value)).toLocaleString("es-CO")}`;
}

/** «12 h», «0,5 h» o «Sin parada». */
export function formatWorkshopHours(value) {
  const hours = numberOf(value);
  if (hours <= 0) return "Sin parada";
  return `${hours.toLocaleString("es-CO", { maximumFractionDigits: 1 })} h`;
}

/** Más reciente primero: fecha de la novedad, luego fecha de registro; después placa e id para un orden estable. */
export function compareWorkshopRows(a, b) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return (
    String(a.plate).localeCompare(String(b.plate), "es", { numeric: true, sensitivity: "base" }) ||
    String(a.id).localeCompare(String(b.id))
  );
}

/**
 * Convierte las novedades guardadas en filas listas para pintar, filtrar y exportar (más reciente primero).
 * @param {Array<object>} logs      novedades (`readVehicleTechnicalLogs()`)
 * @param {Array<object>} vehicles  flota: aporta marca/modelo y el id del camión si aún existe
 */
export function buildWorkshopRows(logs, vehicles = []) {
  const byId = new Map();
  const byPlate = new Map();
  (Array.isArray(vehicles) ? vehicles : []).forEach((vehicle) => {
    if (!vehicle || typeof vehicle !== "object") return;
    if (vehicle.id != null && String(vehicle.id) !== "") byId.set(String(vehicle.id), vehicle);
    const plate = normalizeVehiclePlate(vehicle.plate);
    if (plate) byPlate.set(plate, vehicle);
  });
  return (Array.isArray(logs) ? logs : [])
    .filter((log) => log && typeof log === "object")
    .map((log) => {
      const logPlate = normalizeVehiclePlate(log.vehiclePlate || log.plate);
      const vehicle = byId.get(String(log.vehicleId ?? "")) || byPlate.get(logPlate) || null;
      const plate = logPlate || normalizeVehiclePlate(vehicle?.plate);
      const vehicleLabel = vehicle
        ? `${String(vehicle.brand || "").trim()} ${String(vehicle.model || "").trim()}`.trim()
        : "";
      const typeKey = workshopTypeKey(log.interventionType ?? log.type);
      const statusKey = workshopStatusKey(log.followUpStatus ?? log.status);
      const date = ymdOf(log.date) || ymdOf(log.createdAt);
      const description = String(log.description ?? "").trim();
      const cost = numberOf(log.cost);
      const downtimeHours = numberOf(log.downtimeHours);
      const registeredBy = String(log.registeredByName || log.registeredByEmail || "").trim();
      const typeLabel = WORKSHOP_TYPE_LABEL[typeKey];
      const statusLabel = WORKSHOP_STATUS_LABEL[statusKey];
      return {
        id: String(log.id ?? ""),
        vehicleId: vehicle?.id != null ? String(vehicle.id) : "",
        plate,
        vehicleLabel,
        date,
        createdAt: String(log.createdAt ?? ""),
        typeKey,
        typeLabel,
        statusKey,
        statusLabel,
        description,
        cost,
        downtimeHours,
        registeredBy,
        open: statusKey !== "done",
        searchBlob: plain(
          [plate, vehicleLabel, typeLabel, statusLabel, description, registeredBy, date, formatWorkshopDate(date), Math.round(cost)].join(" ")
        )
      };
    })
    .sort(compareWorkshopRows);
}

/**
 * ¿La fila cumple los filtros? La búsqueda exige todas las palabras escritas (en cualquier orden).
 * @param {object} filters  { search, status, type, period, plate }
 * @param {string} today    fecha de hoy AAAA-MM-DD (solo la usa el filtro de periodo)
 */
export function workshopRowPassesFilters(row, filters = {}, today = "") {
  const status = normalizeWorkshopStatusFilter(filters.status);
  const type = normalizeWorkshopTypeFilter(filters.type);
  const plate = normalizeWorkshopPlateFilter(filters.plate);
  const from = workshopPeriodStart(filters.period, today);
  const blob = String(row?.searchBlob || "");
  const terms = plain(filters.search).split(/\s+/).filter(Boolean);
  if (terms.some((term) => !blob.includes(term))) return false;
  if (status !== "all" && row?.statusKey !== status) return false;
  if (type !== "all" && row?.typeKey !== type) return false;
  if (plate !== "all" && row?.plate !== plate) return false;
  if (from && !(row?.date && row.date >= from)) return false;
  return true;
}

/** Totales de un conjunto de filas: estados, abiertas, camiones afectados, horas, costo y últimos 30 días. */
export function summarizeWorkshop(rows, today = "") {
  const list = Array.isArray(rows) ? rows : [];
  const from30 = ymdOf(today) ? shiftYmd(today, -29) : "";
  const openPlates = new Set();
  const out = {
    total: list.length,
    pending: 0,
    progress: 0,
    done: 0,
    open: 0,
    openPlates: 0,
    hours: 0,
    cost: 0,
    recent: { count: 0, hours: 0, cost: 0 }
  };
  list.forEach((row) => {
    if (row.statusKey in out) out[row.statusKey] += 1;
    if (row.statusKey !== "done") {
      out.open += 1;
      if (row.plate) openPlates.add(row.plate);
    }
    out.hours += row.downtimeHours;
    out.cost += row.cost;
    if (from30 && row.date && row.date >= from30) {
      out.recent.count += 1;
      out.recent.hours += row.downtimeHours;
      out.recent.cost += row.cost;
    }
  });
  out.openPlates = openPlates.size;
  out.hours = round2(out.hours);
  out.cost = round2(out.cost);
  out.recent.hours = round2(out.recent.hours);
  out.recent.cost = round2(out.recent.cost);
  return out;
}

/** Conteos para las píldoras y listas de filtro (sobre todo el historial, como en Flota). */
export function countWorkshopFacets(rows) {
  const status = { pending: 0, progress: 0, done: 0 };
  const type = { preventivo: 0, correctivo: 0, falla: 0, other: 0 };
  const plates = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    if (row.statusKey in status) status[row.statusKey] += 1;
    if (row.typeKey in type) type[row.typeKey] += 1;
    if (row.plate) plates.set(row.plate, (plates.get(row.plate) || 0) + 1);
  });
  return {
    status,
    type,
    plates: [...plates.entries()].sort((a, b) => a[0].localeCompare(b[0], "es", { numeric: true, sensitivity: "base" }))
  };
}
