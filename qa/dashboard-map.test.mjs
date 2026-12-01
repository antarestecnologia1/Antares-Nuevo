/**
 * Pruebas del mapa de rutas del dashboard (Torre de control).
 * Uso: node qa/dashboard-map.test.mjs
 *
 * Cubre: catálogo de municipios (contra los formularios del portal), resolución de nombres,
 * el caso de un viaje La Ceja → Rionegro, vista acercada, rótulos y el HTML real de la tarjeta.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { COLOMBIA_LOCATIONS } from "../modules/core/config.js";
import { computeTodayBoard } from "../modules/domain/dashboard-metrics.domain.js";
import {
  buildRouteMap,
  cityPoint,
  COLOMBIA_MAP,
  fitView,
  mapCities,
  projectLatLng,
  resolveCity
} from "../modules/domain/dashboard-map.domain.js";

let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed += 1;
  } catch (err) {
    console.error(`FALLA · ${name}\n  ${err.message}`);
    process.exitCode = 1;
  }
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = COLOMBIA_MAP.width;
const H = COLOMBIA_MAP.height;
const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/* Martes 1 dic 2026, 1:29 p. m. en Bogotá (UTC-5). */
const NOW = Date.parse("2026-12-01T18:29:00Z");
const TODAY = "2026-12-01";
const trip = (extra = {}) => ({
  id: "req-42",
  requestNumber: "SOL-000042",
  clientName: "FLORISTERIA PRUEBAS",
  status: "En tránsito",
  originDepartment: "Antioquia",
  originCity: "La Ceja",
  destinationDepartment: "Antioquia",
  destinationCity: "Rionegro",
  pickupAt: "2026-12-01T19:00:00Z",
  trip: { tripNumber: "VIA-000018", etaPickup: "2026-12-01T19:00:00Z", etaDelivery: "2026-12-01T20:03:00Z", vehiclePlate: "ABC123", driverName: "Conductor" },
  ...extra
});
const board = (requests) => computeTodayBoard({ requests, todayYmd: TODAY, nowTs: NOW });

/* ───────────── contorno del país (para comprobar que cada municipio cae dentro) ───────────── */
const outline = [...COLOMBIA_MAP.outline.matchAll(/[ML]\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
function insideOutline(x, y) {
  let c = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, yi] = outline[i];
    const [xj, yj] = outline[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function distanceToOutline(x, y) {
  let best = Infinity;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [x1, y1] = outline[j];
    const [x2, y2] = outline[i];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)));
  }
  return best;
}
const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

check("catálogo: cada ciudad de los formularios tiene punto en el mapa y en su departamento", () => {
  const missing = [];
  const wrong = [];
  let total = 0;
  for (const [dept, cities] of Object.entries(COLOMBIA_LOCATIONS)) {
    if (dept === "SanAndresYProvidencia") continue; // las islas quedan fuera del contorno continental
    for (const city of cities) {
      total += 1;
      const hit = resolveCity(city, dept);
      if (!hit) missing.push(`${dept}: ${city}`);
      else if (norm(hit.dept) !== norm(dept)) wrong.push(`${dept}: ${city} → ${hit.dept}`);
    }
  }
  assert.ok(total > 300, `se revisaron ${total} ciudades`);
  assert.deepEqual(missing, [], `ciudades de los formularios sin punto en el mapa: ${missing.join(", ")}`);
  assert.deepEqual(wrong, [], `ciudades que caen en otro departamento: ${wrong.join(", ")}`);
});

check("catálogo: los municipios caen dentro del contorno (tolerancia 1 punto en la frontera)", () => {
  const out = [];
  mapCities().forEach((c) => {
    const p = projectLatLng(c.lat, c.lng);
    const onCanvas = p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
    if (!onCanvas || (!insideOutline(p.x, p.y) && distanceToOutline(p.x, p.y) > 1)) out.push(`${c.dept}: ${c.label}`);
  });
  assert.deepEqual(out, [], `municipios fuera del mapa: ${out.join(", ")}`);
  assert.ok(mapCities().length >= 320, "el catálogo cubre los municipios del portal");
  const keys = mapCities().map((c) => `${norm(c.label)}|${norm(c.dept)}`);
  assert.equal(new Set(keys).size, keys.length, "sin municipios repetidos dentro de un departamento");
});

check("resolución de nombres: mayúsculas, tildes, alias y texto libre con departamento o dirección", () => {
  assert.equal(resolveCity("LA CEJA").label, "La Ceja");
  assert.equal(resolveCity("La Ceja del Tambo").label, "La Ceja");
  assert.equal(resolveCity("Antioquia, La Ceja — Calle 5 # 3-2").label, "La Ceja");
  assert.equal(resolveCity("Rionegro, Antioquia").label, "Rionegro");
  assert.equal(resolveCity("Bogotá, D.C.").label, "Bogotá");
  assert.equal(resolveCity("Santafé de Bogotá").label, "Bogotá");
  assert.equal(resolveCity("Cartagena de Indias").label, "Cartagena");
  assert.ok(resolveCity("Mompós"), "Mompós se reconoce con tilde");
  assert.equal(resolveCity(""), null);
  assert.equal(resolveCity("   "), null);
  assert.equal(resolveCity(null), null);
  assert.equal(resolveCity(undefined), null);
  assert.equal(resolveCity("Atlantis"), null);
  assert.equal(cityPoint("Atlantis"), null);
  assert.ok(cityPoint("La Ceja").x > 0 && cityPoint("La Ceja").y > 0);
});

check("nombres repetidos: el departamento decide cuál es", () => {
  assert.equal(resolveCity("Armenia").dept, "Quindio", "sin departamento gana el municipio más grande");
  assert.equal(resolveCity("Armenia", "Antioquia").dept, "Antioquia");
  assert.equal(resolveCity("Armenia, Quindío").dept, "Quindio");
  const a = cityPoint("Sabanalarga", "Atlantico");
  const b = cityPoint("Sabanalarga", "Antioquia");
  assert.ok(a && b && Math.hypot(a.x - b.x, a.y - b.y) > 20, "Sabanalarga de Atlántico y de Antioquia están en sitios distintos");
  assert.equal(resolveCity("Sabanalarga, Atlántico").dept, "Atlantico");
  assert.equal(resolveCity("Sabanalarga, Antioquia").dept, "Antioquia");
});

check("viaje reportado: La Ceja → Rionegro «En tránsito» se cuenta, se dibuja y el mapa se acerca", () => {
  const b = board([trip()]);
  assert.equal(b.counts.route, 1);
  assert.equal(b.rows[0].origin, "La Ceja");
  assert.equal(b.rows[0].originDepartment, "Antioquia");
  const map = buildRouteMap(b.rows);
  assert.deepEqual(map.counts, { route: 1, late: 0, plan: 0 });
  assert.equal(map.routes.length, 1);
  assert.equal(map.unplaced.length, 0);
  assert.equal(map.missing, 0);
  const r = map.routes[0];
  assert.equal(r.state, "route");
  assert.equal(r.originLabel, "La Ceja");
  assert.equal(r.destinationLabel, "Rionegro");
  assert.ok(r.path.startsWith("M"), "trazo en el mapa completo");
  assert.ok(map.fit, "los dos municipios están muy cerca: el mapa se acerca a esa zona");
  assert.ok(map.fit.view.z > 6, `acercamiento ${map.fit.view.z}`);
  assert.ok(r.fit.path.startsWith("M"));
  const inView = (p) => p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
  [r.origin, r.destination, r.pos, r.fit.origin, r.fit.destination, r.fit.pos].forEach((p) => assert.ok(inView(p), JSON.stringify(p)));
  assert.ok(Math.hypot(r.fit.origin.x - r.fit.destination.x, r.fit.origin.y - r.fit.destination.y) > 25, "en el acercamiento se distinguen los dos puntos");
  assert.deepEqual(r.pos, r.origin, "aún no es la hora de recogida: el punto está en el origen");
  const names = map.fit.cities.filter((c) => c.endpoint).map((c) => c.label).sort();
  assert.deepEqual(names, ["La Ceja", "Rionegro"], "se rotulan origen y destino");
  assert.ok(map.cities.length > 5, "el mapa completo rotula las ciudades principales");
});

check("el viaje se dibuja aunque origen y destino vengan como texto libre «Departamento, Ciudad — dirección»", () => {
  const b = board([
    trip({
      originDepartment: "",
      originCity: "",
      origin: "Antioquia, La Ceja — Calle 5 # 3-2",
      destinationDepartment: "",
      destinationCity: "",
      destination: "Antioquia, Rionegro — Parque Principal"
    })
  ]);
  assert.equal(b.rows[0].origin, "Antioquia, La Ceja — Calle 5 # 3-2");
  const map = buildRouteMap(b.rows);
  assert.equal(map.routes.length, 1);
  assert.equal(map.routes[0].originLabel, "La Ceja");
  assert.equal(map.routes[0].destinationLabel, "Rionegro");
});

check("posición estimada por tiempo: en ruta avanza por la curva, programado queda en el origen", () => {
  const late = buildRouteMap(board([trip({ trip: { etaPickup: "2026-12-01T17:00:00Z", etaDelivery: "2026-12-01T18:00:00Z" } })]).rows);
  assert.equal(late.routes[0].state, "late");
  assert.deepEqual(late.routes[0].pos, late.routes[0].destination, "pasó la hora estimada: está en el destino");
  assert.deepEqual(late.routes[0].fit.pos, late.routes[0].fit.destination);
  const half = buildRouteMap(board([trip({ trip: { etaPickup: "2026-12-01T17:29:00Z", etaDelivery: "2026-12-01T19:29:00Z" } })]).rows);
  const h = half.routes[0];
  assert.equal(h.state, "route");
  assert.ok(h.progress >= 49 && h.progress <= 51);
  assert.notDeepEqual(h.pos, h.origin);
  assert.notDeepEqual(h.pos, h.destination);
  const planned = buildRouteMap(board([trip({ status: "Viaje asignado" })]).rows);
  assert.equal(planned.routes[0].state, "plan");
  assert.deepEqual(planned.routes[0].pos, planned.routes[0].origin);
  const same = buildRouteMap([{ id: "x", number: "S", origin: "Medellín", destination: "Medellín", bucket: "route", progress: 50, client: "A" }]);
  assert.equal(same.routes[0].path, "", "origen y destino iguales: sin trazo");
  assert.deepEqual(same.routes[0].pos, same.routes[0].origin);
});

check("viajes sin ubicación: no se dibujan pero no desaparecen", () => {
  const rows = [
    { id: "1", number: "S1", origin: "Cali", destination: "Atlantis", bucket: "route", progress: 20, client: "A" },
    { id: "2", number: "S2", origin: "", destination: "Pasto", bucket: "assigned", client: "B" },
    { id: "3", number: "S3", origin: "San Andrés", destination: "Cartagena", bucket: "route", delayed: true, client: "C" },
    { id: "4", number: "S4", origin: "Cali", destination: "Pasto", bucket: "done", client: "D" }
  ];
  const map = buildRouteMap(rows);
  assert.equal(map.routes.length, 0);
  assert.equal(map.unplaced.length, 3, "los terminados no entran al mapa");
  assert.equal(map.missing, 3);
  assert.deepEqual(map.counts, { route: 1, late: 1, plan: 1 });
  assert.deepEqual(map.unplaced.map((r) => r.number), ["S3", "S1", "S2"], "primero los retrasados, luego en ruta y programados");
  assert.equal(map.unplaced.find((r) => r.number === "S2").originLabel, "Sin origen");
  assert.equal(map.unplaced.find((r) => r.number === "S1").destinationLabel, "Atlantis");
  assert.equal(map.unplaced.find((r) => r.number === "S1").originLabel, "Cali", "lo que sí se reconoce conserva su nombre");
  assert.equal(map.fit, null, "sin trazos no hay a dónde acercar");
  assert.ok(map.cities.length > 5, "el país se rotula igual");
  [undefined, null, [], [{}], [{ bucket: "route" }]].forEach((input) => assert.doesNotThrow(() => buildRouteMap(input)));
  assert.equal(buildRouteMap(undefined).routes.length, 0);
});

check("vista acercada: contiene los puntos, conserva la proporción y no se acerca de más", () => {
  assert.equal(fitView([]), null);
  assert.equal(fitView(undefined), null);
  const one = fitView([{ x: 200, y: 250 }]);
  assert.equal(one.w, 24, "un solo punto: ventana mínima (≈75 km)");
  assert.ok(Math.abs(one.h / one.w - H / W) < 0.01, "misma proporción que el mapa");
  assert.ok(Math.abs(one.z - W / one.w) < 1e-9);
  const corner = fitView([{ x: 2, y: 3 }]);
  assert.ok(corner.x >= 0 && corner.y >= 0 && corner.x + corner.w <= W && corner.y + corner.h <= H, "la ventana no se sale del lienzo");
  const pts = [
    { x: 150, y: 220 },
    { x: 190, y: 270 }
  ];
  const v = fitView(pts);
  pts.forEach((p) => assert.ok(p.x >= v.x && p.x <= v.x + v.w && p.y >= v.y && p.y <= v.y + v.h, "ambos puntos quedan dentro"));
  assert.equal(fitView([{ x: 10, y: 10 }, { x: 370, y: 500 }]), null, "viajes repartidos por todo el país: se deja el mapa completo");
  const wide = buildRouteMap([{ id: "w", number: "W", origin: "Leticia", destination: "Riohacha", bucket: "route", progress: 10, client: "A" }]);
  assert.equal(wide.fit, null);
  assert.equal(wide.view.z, 1);
  const medium = buildRouteMap([{ id: "m", number: "M", origin: "Medellín", destination: "Bogotá", bucket: "route", progress: 10, client: "A" }]);
  assert.ok(medium.fit && medium.fit.view.z > 1 && medium.fit.view.z <= W / 24 + 1e-9, "acerca, pero nunca más que la ventana mínima");
});

check("rótulos: no se pisan entre sí ni con el punto del viaje", () => {
  const scenarios = [
    [["La Ceja", "Rionegro"]],
    [["Medellín", "Bogotá"]],
    [["Cali", "Pasto"], ["Barranquilla", "Santa Marta"]],
    [["Bogotá", "Villavicencio"], ["Bogotá", "Tunja"], ["Bogotá", "Girardot"]],
    [["Envigado", "Sabaneta"], ["Itagüí", "Medellín"]]
  ];
  scenarios.forEach((pairs, i) => {
    const rows = pairs.map(([o, d], k) => ({ id: `r${i}${k}`, number: `R${i}${k}`, origin: o, destination: d, bucket: "route", progress: 30 + k * 20, client: "A" }));
    const map = buildRouteMap(rows);
    const layouts = [{ name: "completo", cities: map.cities, routes: map.routes, geo: (r) => r }];
    if (map.fit) layouts.push({ name: "acercado", cities: map.fit.cities, routes: map.routes, geo: (r) => r.fit });
    layouts.forEach(({ name, cities, routes, geo }) => {
      assert.ok(cities.every((c) => c.box.length === 4 && ["start", "end"].includes(c.anchor)), `escenario ${i} ${name}: rótulos completos`);
      for (let a = 0; a < cities.length; a += 1) {
        for (let b = a + 1; b < cities.length; b += 1) {
          assert.ok(!overlap(cities[a].box, cities[b].box), `escenario ${i} ${name}: «${cities[a].label}» pisa «${cities[b].label}»`);
        }
      }
      routes.forEach((r) => {
        const p = geo(r).pos;
        const dot = [p.x - 5, p.y - 5, p.x + 5, p.y + 5];
        cities.forEach((c) => {
          assert.ok(!overlap(c.box, dot), `escenario ${i} ${name}: «${c.label}» queda debajo del punto del viaje ${r.number}`);
        });
      });
    });
  });
});

/* ───────────── HTML real de la tarjeta (se evalúa buildMap de modules/app/dashboard.js) ───────────── */
const dashSrc = fs.readFileSync(path.join(ROOT, "modules/app/dashboard.js"), "utf8").replace(/\r\n/g, "\n");
function fnSrc(name) {
  const start = dashSrc.indexOf(`  function ${name}(`);
  assert.ok(start >= 0, `dashboard.js: no se encontró ${name}()`);
  const end = dashSrc.indexOf("\n  }\n", start);
  return dashSrc.slice(start, end + 5);
}
const escHtml = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const mapStart = dashSrc.indexOf("/* ───────────────────────── mapa de rutas");
const mapEnd = dashSrc.indexOf("/* ───────────────────────── vencimientos");
assert.ok(mapStart > 0 && mapEnd > mapStart, "dashboard.js: no se encontró la sección del mapa");
const sandbox = {
  escapeHtml: escHtml,
  escapeAttr: escHtml,
  IC: new Proxy({}, { get: (_t, key) => `<svg data-ic="${String(key)}"></svg>` }),
  CSS: { escape: (s) => String(s) }
};
vm.createContext(sandbox);
vm.runInContext(
  [
    (dashSrc.match(/const ui = \{[^}]*\};/) || [])[0],
    ...["icon", "esc", "attr", "nf", "plural", "minutesLabel", "cardHead", "emptyState"].map(fnSrc),
    dashSrc.slice(mapStart, mapEnd),
    "this.buildMap = buildMap; this.ui = ui;"
  ].join("\n"),
  sandbox
);
const model = (rows) => ({ map: { ...buildRouteMap(rows), shape: COLOMBIA_MAP } });
const render = (rows, over = {}) => {
  Object.assign(sandbox.ui, { mapSel: "", mapFull: false, ...over });
  return sandbox.buildMap(model(rows));
};

check("tarjeta: el viaje La Ceja → Rionegro aparece con marcador, trazo, rótulos y lista", () => {
  const html = render(board([trip()]).rows);
  assert.ok(html.includes('id="dt-map"') && html.includes("Mapa de rutas"));
  assert.ok(html.includes(`viewBox="0 0 ${W} ${H}"`));
  assert.equal((html.match(/class="dt-mk dt-mk--route is-sel"/g) || []).length, 1, "un marcador, seleccionado");
  assert.ok(html.includes('data-action="dash-map-pick" data-id="req-42"'));
  assert.ok(html.includes('class="dt-route dt-route--route is-sel"'));
  assert.ok(/<text[^>]*>La Ceja<\/text>/.test(html) && /<text[^>]*>Rionegro<\/text>/.test(html), "rótulos de origen y destino");
  assert.ok(html.includes("La Ceja → Rionegro"), "fila en la lista");
  assert.ok(html.includes('data-action="detail" data-id="req-42"'), "«Ver detalle» del viaje seleccionado");
  assert.ok(html.includes("dt-map__svg--zoom") && /<path class="dt-map__land"[^>]*transform="scale\(/.test(html), "mapa acercado a la zona");
  assert.ok(html.includes('data-action="dash-map-zoom">Ver todo el país</button>'));
  assert.ok(!html.includes("sin ubicación en el mapa"), "sin avisos cuando todo se dibuja");
});

check("tarjeta: «Ver todo el país» muestra el mapa completo y se puede volver a acercar", () => {
  const html = render(board([trip()]).rows, { mapFull: true });
  assert.ok(!html.includes("dt-map__svg--zoom") && !/<path class="dt-map__land"[^>]*transform=/.test(html));
  assert.ok(html.includes('data-action="dash-map-zoom">Ajustar a los viajes</button>'));
  assert.ok(/<text[^>]*>Bogotá<\/text>/.test(html), "el mapa completo rotula las ciudades principales");
  const far = render([{ id: "w", number: "W", origin: "Leticia", destination: "Riohacha", bucket: "route", progress: 10, client: "A" }]);
  assert.ok(!far.includes("dash-map-zoom"), "viajes por todo el país: no hay nada que acercar");
});

check("tarjeta: los viajes sin ubicación se listan con aviso y se cuentan en la nota", () => {
  const rows = [
    { id: "ok", number: "S1", origin: "Cali", destination: "Pasto", bucket: "route", progress: 40, client: "Cliente A", plate: "AAA111", etaLabel: "3:00 p. m." },
    { id: "bad", number: "S2", origin: "Cali", destination: "Atlantis", bucket: "route", progress: 10, client: "Cliente B", etaLabel: "4:00 p. m." }
  ];
  const html = render(rows);
  assert.ok(html.includes("Ciudad sin ubicación en el mapa"), "aviso en la fila");
  assert.ok(html.includes("Cali → Atlantis"), "se muestra el texto original");
  assert.ok(html.includes("1 viaje sin ubicación en el mapa"));
  assert.equal((html.match(/class="dt-mk /g) || []).length, 1, "solo el viaje reconocido tiene marcador");
  const sel = render(rows, { mapSel: "bad" });
  assert.ok(sel.includes('data-action="detail" data-id="bad"'), "también se puede abrir el detalle de un viaje sin ubicación");
  assert.ok(/class="dt-map__row is-sel is-unplaced"/.test(sel));
});

check("tarjeta: estado vacío, lista larga y texto de clientes escapado", () => {
  assert.ok(render([]).includes("No hay viajes en ruta ni programados para dibujar en el mapa."));
  const many = Array.from({ length: 8 }, (_, i) => ({ id: `m${i}`, number: `M${i}`, origin: "Medellín", destination: "Bogotá", bucket: "route", progress: 10 + i, client: `C${i}` }));
  const html = render(many);
  assert.equal((html.match(/class="dt-map__row(?: [^"]*)?"/g) || []).length, 6, "la lista muestra 6 viajes");
  assert.ok(html.includes("Ver los 8 viajes en la tabla"));
  const evil = render([{ id: "e", number: "E", origin: "Cali", destination: "Pasto", bucket: "route", progress: 10, client: '<img src=x onerror="alert(1)">', plate: "<b>x</b>" }]);
  assert.ok(!evil.includes("<img src=x") && !evil.includes("<b>x</b>"), "el texto de los clientes va escapado");
  assert.equal(sandbox.buildMap({ map: null }), "", "sin mapa en el modelo no pinta nada");
});

console.log(process.exitCode ? "dashboard-map: hay fallas" : `dashboard-map: ${passed} comprobaciones OK`);
