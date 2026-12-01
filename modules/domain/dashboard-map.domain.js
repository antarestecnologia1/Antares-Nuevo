/**
 * Mapa de rutas de Colombia para la Torre de control (puro: sin DOM ni store).
 *
 * El contorno es el de Colombia de Natural Earth (dominio público), simplificado a ~290 puntos.
 * No hay GPS: cada viaje se dibuja como una curva entre la ciudad de origen y la de destino, y su
 * punto se coloca según el avance por tiempo (recogida → entrega estimada). Es una estimación.
 *
 * Ciudades: los municipios que el portal ofrece en los formularios (`COLOMBIA_LOCATIONS`), con la
 * coordenada de la cabecera municipal. Las coordenadas vienen de GeoNames (https://www.geonames.org,
 * licencia CC BY 4.0), redondeadas a 3 decimales; las ciudades principales conservan las que ya usaba
 * el tablero. Si una ciudad no está aquí, el viaje no se dibuja pero sí se lista (`unplaced`).
 *
 * Vistas: el mapa completo (país entero) y, cuando los viajes caben en una zona pequeña, una vista
 * «ajustada» que acerca el mapa a esa zona. Cada vista trae sus propias coordenadas ya transformadas,
 * así el SVG conserva siempre el mismo tamaño de puntos, líneas y rótulos.
 */

export const COLOMBIA_MAP = Object.freeze({
  width: 386,
  height: 521,
  scale: 30, // unidades de mapa por grado
  lngMin: -79.3762,
  latMax: 12.7839,
  outline: "M241.7 27.6L235.3 30.3L222.5 33.5L213.9 47.6L207.9 50.1L200.6 58.5L195.2 68.8L191.1 89.8L180.3 107.7L181.1 108.5L185.5 107.7L189.6 105.8L191.0 106.3L192.5 109.5L197.3 110.2L201.3 124.7L208.8 132.1L210.4 138.9L210.5 140.9L207.9 144.6L207.2 157.8L209.4 161.1L215.1 162.4L218.7 170.6L221.1 172.5L224.6 173.8L232.7 172.5L247.5 173.9L250.9 173.7L259.1 170.8L269.7 174.3L277.4 174.9L298.4 199.8L300.6 199.1L303.3 200.5L308.6 198.0L313.1 197.6L319.2 198.8L327.2 198.8L343.1 196.3L345.5 194.8L354.3 196.3L356.9 198.1L358.2 202.7L357.1 205.6L354.1 208.5L352.3 212.3L352.0 216.7L350.5 220.1L347.7 222.3L346.5 225.4L347.1 229.5L345.6 248.3L346.8 249.9L347.8 257.6L351.5 267.6L353.2 270.4L356.3 272.8L361.9 281.1L360.6 283.8L346.3 296.7L345.5 299.7L348.3 298.5L352.8 299.7L354.3 302.8L365.0 311.8L364.9 315.3L367.9 322.0L367.3 323.5L374.8 342.8L375.0 346.8L368.8 348.0L368.6 335.1L360.7 320.9L359.2 320.0L354.6 321.3L346.8 329.8L343.3 331.1L340.3 329.9L337.4 324.9L335.5 323.9L333.6 328.1L336.0 331.9L301.7 331.9L295.0 330.3L285.8 332.3L285.7 351.7L301.9 352.0L303.5 353.0L306.4 357.6L306.6 364.2L302.8 364.7L297.1 361.6L287.1 365.3L279.6 366.2L279.2 387.7L283.6 393.0L292.3 398.8L293.6 402.7L292.9 406.4L295.0 411.0L297.8 413.5L297.8 416.3L299.3 419.4L282.3 510.6L276.3 505.0L274.1 500.0L271.1 498.0L265.4 499.5L259.2 497.0L279.1 466.0L278.5 463.3L261.8 455.7L260.1 453.8L252.2 449.7L247.9 450.9L245.4 452.9L239.4 453.5L234.5 450.3L228.7 448.1L221.8 453.3L219.7 453.2L214.7 455.5L209.4 456.4L202.5 454.1L196.9 455.7L193.0 455.3L191.6 453.7L186.6 451.9L186.1 449.7L187.5 445.9L185.4 438.4L184.6 437.1L180.8 437.0L176.4 434.3L175.5 432.7L176.5 429.6L175.6 427.0L171.3 421.0L165.4 419.4L159.6 414.4L153.9 412.6L151.2 409.0L148.7 400.9L142.8 394.6L138.6 392.5L137.2 389.5L133.0 389.2L127.1 385.0L124.5 384.7L122.7 386.7L117.3 384.6L112.8 381.6L108.0 380.8L104.9 379.0L99.3 373.1L93.1 370.3L89.7 371.4L88.5 375.7L86.4 376.5L79.4 375.4L76.4 376.1L67.8 372.9L59.4 371.7L57.3 364.4L51.9 361.8L50.2 358.4L46.4 358.8L31.9 352.1L25.9 347.6L20.9 345.0L15.5 339.9L14.6 337.8L10.5 334.8L12.6 330.9L17.5 328.0L24.0 330.3L24.8 325.8L22.4 321.8L23.6 312.8L25.3 310.8L28.8 309.0L31.0 309.7L32.4 308.2L37.7 308.9L39.3 308.2L43.3 304.6L45.1 301.7L46.9 302.0L48.0 299.9L51.2 297.1L50.5 292.3L54.6 291.2L58.8 283.2L60.6 283.0L61.6 279.3L68.9 266.1L66.3 267.7L63.4 266.7L63.9 262.3L63.0 261.8L60.5 265.2L58.5 261.7L59.0 256.1L55.6 257.2L55.9 255.8L60.7 251.6L62.7 241.8L61.2 238.4L60.1 223.8L59.2 221.0L55.2 217.4L61.6 213.2L63.9 210.1L60.9 203.7L57.2 198.2L57.0 195.0L59.3 195.3L60.2 186.3L58.1 182.8L55.5 182.7L47.2 169.4L44.3 166.6L46.5 160.2L48.9 157.4L48.4 152.6L50.1 152.8L53.7 157.2L55.1 156.5L60.7 152.4L60.9 148.4L65.4 144.3L59.1 130.7L56.9 128.6L59.5 124.2L60.9 124.4L63.4 128.7L67.4 131.5L73.2 139.1L75.7 140.8L73.9 142.5L73.6 144.3L75.3 146.0L77.7 145.5L79.0 143.5L78.1 134.2L76.7 129.6L73.7 126.3L74.7 124.9L80.6 122.7L93.0 113.8L97.2 105.5L100.5 102.5L104.1 100.6L108.6 101.1L112.1 100.0L113.2 97.4L110.8 91.6L113.5 83.7L113.4 79.8L115.2 77.4L114.5 76.4L110.1 79.2L114.7 73.7L117.9 65.2L136.0 50.2L147.7 53.8L151.3 53.6L146.5 55.5L145.8 57.6L147.4 59.9L149.3 60.5L150.8 59.1L154.7 50.3L155.3 45.5L156.9 43.9L159.5 43.3L171.0 45.4L181.9 44.7L199.6 32.2L213.0 26.9L216.4 21.7L217.2 17.8L219.6 16.4L222.2 16.4L223.7 14.2L229.9 10.9L236.4 10.6L243.5 13.5L246.6 18.6L247.1 22.1L241.7 27.6Z"
});

/**
 * Municipios por departamento (mismas claves que COLOMBIA_LOCATIONS).
 * [latitud, longitud, nombre, rango] · rango 1: ciudad principal (se rotula siempre en el mapa completo),
 * 2: capital de departamento (se rotula al acercar el mapa), omitido: solo se rotula si es origen o destino.
 */
const MUNICIPALITIES = {
  Amazonas: [
    [-4.211, -69.939, "Leticia", 2], [-3.789, -70.356, "Puerto Nariño"]
  ],
  Antioquia: [
    [5.789, -75.427, "Abejorral"], [6.631, -76.064, "Abriaquí"], [6.377, -75.141, "Alejandría"],
    [6.04, -75.703, "Amagá"], [6.91, -75.078, "Amalfi"], [5.656, -75.879, "Andes"], [6.111, -75.709, "Angelópolis"],
    [6.885, -75.335, "Angostura"], [7.073, -75.148, "Anorí"], [6.303, -75.854, "Anzá"], [7.883, -76.626, "Apartadó"],
    [8.851, -76.427, "Arboletes"], [5.731, -75.143, "Argelia"], [6.156, -75.787, "Armenia"],
    [6.438, -75.331, "Barbosa"], [6.337, -75.557, "Bello"], [6.605, -75.666, "Belmira"], [5.746, -75.978, "Betania"],
    [6.113, -75.984, "Betulia"], [7.111, -75.552, "Briceño"], [6.719, -75.907, "Buriticá"],
    [7.581, -75.348, "Cáceres"], [6.405, -75.983, "Caicedo"], [6.091, -75.636, "Caldas"],
    [6.979, -75.297, "Campamento"], [6.75, -76.025, "Cañasgordas"], [6.409, -74.757, "Caracolí"],
    [5.548, -75.644, "Caramanta"], [7.758, -76.653, "Carepa"], [6.724, -75.282, "Carolina del Príncipe"],
    [7.987, -75.193, "Caucasia"], [7.666, -76.681, "Chigorodó"], [6.538, -75.089, "Cisneros"],
    [5.854, -76.025, "Ciudad Bolívar"], [6.057, -75.185, "Cocorná"], [6.394, -75.258, "Concepción"],
    [6.046, -75.907, "Concordia"], [6.346, -75.509, "Copacabana"], [7, -76.269, "Dabeiba"],
    [6.486, -75.395, "Donmatías"], [6.326, -75.768, "Ebéjico"], [7.603, -74.81, "El Bagre"],
    [6.082, -75.335, "El Carmen de Viboral"], [6.218, -75.241, "El Peñol"], [6.059, -75.503, "El Retiro"],
    [6.138, -75.264, "El Santuario"], [6.565, -75.517, "Entrerríos"], [6.17, -75.59, "Envigado"],
    [5.926, -75.671, "Fredonia"], [6.771, -76.133, "Frontino"], [6.68, -75.953, "Giraldo"],
    [6.377, -75.449, "Girardota"], [6.682, -75.219, "Gómez Plata"], [6.144, -75.185, "Granada"],
    [6.814, -75.241, "Guadalupe"], [6.28, -75.444, "Guarne"], [6.234, -75.163, "Guatapé"],
    [6.208, -75.736, "Heliconia"], [5.799, -75.907, "Hispania"], [6.2, -75.57, "Itagüí"],
    [7.171, -75.764, "Ituango"], [5.599, -75.82, "Jardín"], [5.792, -75.786, "Jericó"], [6.031, -75.433, "La Ceja"],
    [6.158, -75.643, "La Estrella"], [5.749, -75.606, "La Pintada"], [5.974, -75.362, "La Unión"],
    [6.678, -75.812, "Liborina"], [6.552, -74.787, "Maceo"], [6.174, -75.336, "Marinilla"],
    [6.244, -75.581, "Medellín", 1], [5.948, -75.528, "Montebello"], [6.981, -76.821, "Murindó"],
    [7.244, -76.436, "Mutatá"], [5.609, -75.177, "Nariño"], [8.094, -74.776, "Nechí"], [8.426, -76.789, "Necoclí"],
    [6.628, -75.813, "Olaya"], [7.021, -75.909, "Peque"], [5.792, -75.841, "Pueblorrico"],
    [6.492, -74.403, "Puerto Berrío"], [6.187, -74.589, "Puerto Nare"], [5.873, -74.641, "Puerto Triunfo"],
    [7.028, -74.694, "Remedios"], [6.155, -75.374, "Rionegro"], [6.849, -75.817, "Sabanalarga"],
    [6.152, -75.617, "Sabaneta"], [5.965, -75.965, "Salgar"], [6.903, -75.683, "San Andrés de Cuerquia"],
    [6.188, -74.993, "San Carlos"], [5.964, -75.102, "San Francisco"], [6.443, -75.728, "San Jerónimo"],
    [6.85, -75.683, "San José de la Montaña"], [8.759, -76.53, "San Juan de Urabá"], [6.043, -74.994, "San Luis"],
    [6.461, -75.558, "San Pedro de los Milagros"], [8.275, -76.376, "San Pedro de Urabá"],
    [6.294, -75.026, "San Rafael"], [6.485, -75.02, "San Roque"], [6.285, -75.334, "San Vicente Ferrer"],
    [5.875, -75.567, "Santa Bárbara"], [6.557, -75.828, "Santa Fe de Antioquia"],
    [6.647, -75.46, "Santa Rosa de Osos"], [6.473, -75.165, "Santo Domingo"], [7.08, -74.699, "Segovia"],
    [5.711, -75.311, "Sonsón"], [6.502, -75.743, "Sopetrán"], [5.665, -75.713, "Támesis"],
    [7.584, -75.401, "Tarazá"], [5.865, -75.822, "Tarso"], [6.063, -75.794, "Titiribí"], [7.013, -75.695, "Toledo"],
    [8.093, -76.728, "Turbo"], [6.899, -76.174, "Uramita"], [6.317, -76.134, "Urrao"], [7.164, -75.439, "Valdivia"],
    [5.615, -75.624, "Valparaíso"], [6.761, -74.795, "Vegachí"], [5.963, -75.738, "Venecia"],
    [6.589, -76.896, "Vigía del Fuerte"], [6.675, -74.834, "Yalí"], [6.963, -75.417, "Yarumal"],
    [6.598, -75.011, "Yolombó"], [7.006, -73.91, "Yondó"], [7.49, -74.869, "Zaragoza"]
  ],
  Arauca: [
    [7.085, -70.759, "Arauca", 2], [7.029, -71.428, "Arauquita"], [6.793, -71.776, "Fortul"],
    [6.963, -71.882, "Saravena"], [6.461, -71.736, "Tame"]
  ],
  Atlantico: [
    [10.794, -74.916, "Baranoa"], [10.963, -74.796, "Barranquilla", 1], [10.897, -74.886, "Galapa"],
    [10.86, -74.78, "Malambo"], [10.988, -74.955, "Puerto Colombia"], [10.791, -74.761, "Sabanagrande"],
    [10.63, -74.92, "Sabanalarga"], [10.758, -74.755, "Santo Tomás"], [10.92, -74.77, "Soledad"]
  ],
  Bogota: [
    [4.711, -74.072, "Bogotá", 1]
  ],
  Bolivar: [
    [10.254, -75.344, "Arjona"], [10.391, -75.479, "Cartagena", 1], [9.717, -75.12, "El Carmen de Bolívar"],
    [9.24, -74.75, "Magangué"], [9.242, -74.427, "Mompox"], [9.952, -75.082, "San Juan Nepomuceno"],
    [10.329, -75.411, "Turbaco"], [10.272, -75.442, "Turbaná"]
  ],
  Boyaca: [
    [5.616, -73.817, "Chiquinquirá"], [5.827, -73.034, "Duitama"], [5.78, -73.117, "Paipa"],
    [5.97, -74.59, "Puerto Boyacá"], [5.493, -73.485, "Samacá"], [5.714, -72.934, "Sogamoso"],
    [5.535, -73.367, "Tunja", 2], [5.634, -73.524, "Villa de Leyva"]
  ],
  Caldas: [
    [5.235, -75.785, "Anserma"], [4.982, -75.604, "Chinchiná"], [5.45, -74.67, "La Dorada"],
    [5.068, -75.517, "Manizales", 2], [5.422, -75.703, "Riosucio"], [5.453, -75.651, "Supía"],
    [5.046, -75.515, "Villamaría"]
  ],
  Caqueta: [
    [1.418, -75.878, "Belén de los Andaquíes"], [1.678, -75.285, "El Doncello"], [1.614, -75.606, "Florencia", 2],
    [1.91, -75.159, "Puerto Rico"], [2.122, -74.766, "San Vicente del Caguán"]
  ],
  Casanare: [
    [5.173, -72.547, "Aguazul"], [4.878, -72.896, "Monterrey"], [5.881, -71.892, "Paz de Ariporo"],
    [5.018, -72.747, "Tauramena"], [4.612, -72.928, "Villanueva"], [5.337, -72.395, "Yopal", 2]
  ],
  Cauca: [
    [3.173, -76.263, "Corinto"], [2.571, -77.885, "Guapí"], [2.117, -76.982, "Patía"], [2.639, -76.531, "Piendamo"],
    [2.444, -76.614, "Popayán", 2], [3.231, -76.417, "Puerto Tejada"], [3.009, -76.485, "Santander de Quilichao"]
  ],
  Cesar: [
    [8.31, -73.62, "Aguachica"], [9.971, -73.888, "Bosconia"], [10.037, -73.236, "Codazzi"],
    [9.2, -73.543, "Curumaní"], [9.562, -73.334, "La Jagua de Ibirico"], [10.477, -73.25, "Valledupar", 2]
  ],
  Choco: [
    [6.226, -77.404, "Bahía Solano"], [5.094, -76.65, "Condoto"], [5.161, -76.684, "Istmina"],
    [5.693, -76.658, "Quibdó", 2], [5.266, -76.565, "Tadó"]
  ],
  Cordoba: [
    [8.885, -75.791, "Cereté"], [8.874, -75.62, "Ciénaga de Oro"], [9.236, -75.814, "Lorica"],
    [7.979, -75.42, "Montelíbano"], [8.75, -75.881, "Montería", 2], [8.412, -75.585, "Planeta Rica"],
    [8.946, -75.443, "Sahagún"], [8.174, -76.059, "Tierralta"]
  ],
  Cundinamarca: [
    [4.918, -74.028, "Cajicá"], [4.86, -74.06, "Chía"], [4.81, -74.356, "Facatativá"], [4.716, -74.21, "Funza"],
    [4.337, -74.364, "Fusagasugá"], [4.991, -73.872, "Gachancipá"], [4.303, -74.803, "Girardot"],
    [4.721, -73.969, "La Calera"], [4.732, -74.264, "Madrid"], [4.706, -74.23, "Mosquera"],
    [4.579, -74.217, "Soacha"], [4.907, -73.938, "Sopó"], [4.917, -74.094, "Tabio"], [4.965, -73.913, "Tocancipá"],
    [5.026, -74.005, "Zipaquirá"]
  ],
  Guainia: [
    [3.49, -69.81, "Barranco Minas"], [3.88, -68.3, "Cacahual"], [3.865, -67.924, "Inírida", 2]
  ],
  Guaviare: [
    [1.96, -72.653, "Calamar"], [2.33, -72.628, "El Retorno"], [1.337, -71.951, "Miraflores"],
    [2.568, -72.64, "San José del Guaviare", 2]
  ],
  Huila: [
    [2.685, -75.323, "Campoalegre"], [2.2, -75.65, "Garzón"], [2.393, -75.892, "La Plata"],
    [2.935, -75.282, "Neiva", 2], [2.892, -75.438, "Palermo"], [1.86, -76.05, "Pitalito"]
  ],
  LaGuajira: [
    [10.886, -72.849, "Fonseca"], [11.378, -72.239, "Maicao"], [11.775, -72.444, "Manaure"],
    [11.544, -72.907, "Riohacha", 2], [10.771, -73.003, "San Juan del Cesar"], [11.715, -72.266, "Uribia"],
    [10.604, -72.98, "Villanueva"]
  ],
  Magdalena: [
    [10.592, -74.19, "Aracataca"], [11, -74.25, "Ciénaga"], [9.001, -73.976, "El Banco"],
    [10.521, -74.185, "Fundación"], [10.462, -74.616, "Pivijay"], [9.79, -74.782, "Plato"],
    [11.241, -74.199, "Santa Marta", 2]
  ],
  Meta: [
    [3.99, -73.76, "Acacías"], [4.271, -73.487, "Cumaral"], [3.546, -73.707, "Granada"],
    [4.313, -72.082, "Puerto Gaitán"], [4.099, -72.956, "Puerto López"], [4.258, -73.561, "Restrepo"],
    [4.142, -73.627, "Villavicencio", 2]
  ],
  Narino: [
    [0.825, -77.64, "Ipiales"], [1.605, -77.132, "La Unión"], [1.214, -77.281, "Pasto", 1],
    [1.338, -77.596, "Samaniego"], [1.286, -77.469, "Sandoná"], [1.791, -78.793, "Tumaco"],
    [1.086, -77.619, "Túquerres"]
  ],
  NorteDeSantander: [
    [7.607, -72.601, "Chinácota"], [7.893, -72.508, "Cúcuta", 1], [7.838, -72.504, "Los Patios"],
    [8.237, -73.356, "Ocaña"], [7.378, -72.648, "Pamplona"], [8.639, -72.736, "Tibú"],
    [7.834, -72.474, "Villa del Rosario"]
  ],
  Putumayo: [
    [1.149, -76.647, "Mocoa", 2], [0.667, -76.873, "Orito"], [0.505, -76.496, "Puerto Asís"],
    [1.203, -76.923, "Sibundoy"], [0.453, -76.919, "Valle del Guamuez"], [1.038, -76.627, "Villagarzón"]
  ],
  Quindio: [
    [4.533, -75.681, "Armenia", 2], [4.529, -75.64, "Calarcá"], [4.619, -75.636, "Circasia"],
    [4.453, -75.787, "La Tebaida"], [4.566, -75.751, "Montenegro"], [4.623, -75.763, "Quimbaya"]
  ],
  Risaralda: [
    [5.201, -75.869, "Belén de Umbría"], [4.84, -75.67, "Dosquebradas"], [4.9, -75.882, "La Virginia"],
    [4.937, -75.738, "Marsella"], [4.813, -75.696, "Pereira", 2], [4.868, -75.621, "Santa Rosa de Cabal"]
  ],
  SanAndresYProvidencia: [

  ],
  Santander: [
    [7.065, -73.854, "Barrancabermeja"], [7.119, -73.123, "Bucaramanga", 1], [6.314, -73.95, "Cimitarra"],
    [7.074, -73.17, "Floridablanca"], [7.07, -73.17, "Girón"], [6.699, -72.732, "Málaga"],
    [6.99, -73.05, "Piedecuesta"], [7.348, -73.896, "Puerto Wilches"], [6.56, -73.136, "San Gil"],
    [6.468, -73.26, "Socorro"]
  ],
  Sucre: [
    [9.318, -75.293, "Corozal"], [9.403, -75.68, "Coveñas"], [9.184, -75.382, "Sampués"],
    [8.66, -75.128, "San Marcos"], [9.305, -75.397, "Sincelejo", 2], [9.524, -75.581, "Tolu"],
    [9.451, -75.439, "Toluviejo"]
  ],
  Tolima: [
    [3.723, -75.483, "Chaparral"], [4.15, -74.883, "Espinal"], [5.2, -74.74, "Honda"], [4.438, -75.232, "Ibagué", 2],
    [4.862, -74.91, "Lérida"], [4.922, -75.062, "Líbano"], [5.199, -74.893, "Mariquita"], [4.205, -74.641, "Melgar"]
  ],
  ValleDelCauca: [
    [3.88, -77.031, "Buenaventura"], [3.901, -76.298, "Buga"], [3.451, -76.532, "Cali", 1],
    [3.42, -76.35, "Candelaria"], [4.746, -75.912, "Cartago"], [3.322, -76.235, "Florida"],
    [3.261, -76.535, "Jamundí"], [3.539, -76.303, "Palmira"], [3.421, -76.245, "Pradera"],
    [4.413, -76.155, "Roldanillo"], [4.084, -76.195, "Tuluá"], [3.583, -76.495, "Yumbo"], [4.395, -76.072, "Zarzal"]
  ],
  Vaupes: [
    [1.014, -71.296, "Carurú"], [1.257, -70.236, "Mitú", 2], [-0.567, -69.633, "Taraira"]
  ],
  Vichada: [
    [4.446, -69.799, "Cumaribo"], [5.491, -70.409, "La Primavera"], [6.19, -67.484, "Puerto Carreño", 2],
    [5.134, -70.862, "Santa Rosalia"]
  ]
};

/** Las islas de San Andrés y Providencia quedan fuera del contorno continental: no se dibujan. */

const MAP_W = COLOMBIA_MAP.width;
const MAP_H = COLOMBIA_MAP.height;
const ASPECT = MAP_W / MAP_H;
const FULL_VIEW = Object.freeze({ x: 0, y: 0, w: MAP_W, h: MAP_H, z: 1 });

/** «Bogotá D.C.» → «bogota»; «MEDELLÍN (Antioquia)» → «medellin». */
export function normalizeCity(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/\bd\.?\s?c\.?(?=\s|$)/g, " ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** «NorteDeSantander», «Norte de Santander» y «norte de santander» → «nortedesantander». */
function deptKey(name) {
  return normalizeCity(name).replace(/ /g, "");
}

/** Otras formas habituales de escribir una ciudad (ya normalizadas). */
const ALIASES = {
  "santafe de bogota": "bogota",
  "cartagena de indias": "cartagena",
  "santa cruz de mompox": "mompox",
  "mompos": "mompox",
  "penol": "el penol",
  "la ceja del tambo": "la ceja",
  "santafe de antioquia": "santa fe de antioquia"
};

/** Si un nombre se repite entre departamentos y no se sabe cuál es, gana el municipio más grande. */
const PREFERRED_DEPT = { armenia: "quindio", granada: "meta", "la union": "narino", villanueva: "casanare" };

/** ciudad → entrada principal · `ciudad|departamento` → entrada exacta · departamentos conocidos. */
const INDEX = new Map();
const BY_DEPT = new Map();
const DEPT_KEYS = new Set();
const CATALOG = [];

Object.entries(MUNICIPALITIES).forEach(([dept, list]) => {
  const dk = deptKey(dept);
  DEPT_KEYS.add(dk);
  list.forEach(([lat, lng, label, rank]) => {
    const key = normalizeCity(label);
    const entry = Object.freeze({ lat, lng, label, dept, rank: rank || 0, major: rank === 1 });
    BY_DEPT.set(`${key}|${dk}`, entry);
    if (!INDEX.has(key) || PREFERRED_DEPT[key] === dk) INDEX.set(key, entry);
    CATALOG.push(entry);
  });
});

/** Todas las ciudades del mapa (para pruebas y para validar el catálogo contra los formularios). */
export function mapCities() {
  return CATALOG.slice();
}

/** Lat/lng → coordenadas del mapa. */
export function projectLatLng(lat, lng) {
  const m = COLOMBIA_MAP;
  return { x: (lng - m.lngMin) * m.scale, y: (m.latMax - lat) * m.scale };
}

const SPLIT = /\s*[,;|/>–—]\s*|\s+-\s+/;

/**
 * Busca una ciudad por su nombre. Acepta el nombre solo («La Ceja»), con departamento
 * («La Ceja, Antioquia», «Antioquia, La Ceja — Calle 5») o con el departamento aparte;
 * así se distinguen los municipios que se llaman igual (Armenia de Antioquia y de Quindío).
 */
export function resolveCity(text, department = "") {
  const raw = String(text ?? "").trim();
  if (!raw) return null;
  const parts = raw.split(SPLIT);
  const keys = parts.map((p) => normalizeCity(p)).filter(Boolean).map((k) => ALIASES[k] || k);
  if (!keys.length) return null;
  const hints = [];
  [department, ...parts].forEach((p) => {
    const k = deptKey(p);
    if (k && DEPT_KEYS.has(k) && !hints.includes(k)) hints.push(k);
  });
  for (const hint of hints) {
    for (const key of keys) {
      const hit = BY_DEPT.get(`${key}|${hint}`);
      if (hit) return hit;
    }
  }
  for (const key of keys) {
    const hit = INDEX.get(key);
    if (hit) return hit;
  }
  return null;
}

export function cityPoint(name, department = "") {
  const hit = resolveCity(name, department);
  if (!hit) return null;
  return { ...projectLatLng(hit.lat, hit.lng), label: hit.label, major: hit.major, rank: hit.rank, dept: hit.dept };
}

/** Punto de una curva cuadrática en t (0–1). */
export function quadPoint(p0, c, p1, t) {
  const u = 1 - t;
  return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y };
}

function hashSign(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0;
  return h % 2 === 0 ? 1 : -1;
}

const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/* ───────────────────────────── vista ajustada ───────────────────────────── */

const MIN_FIT_W = 24; // unidades de mapa ≈ 0,7° de longitud (~75 km): no se acerca más que esto
const MAX_FIT_RATIO = 0.8; // si los viajes ocupan más del 80 % del ancho, se deja el país completo
const FIT_PAD_MIN = 6;
const FIT_PAD_RATIO = 0.18;

/**
 * Ventana (con la proporción del mapa) que contiene todos los puntos con un margen.
 * `null` si los viajes están repartidos por medio país: ahí no vale la pena acercar.
 */
export function fitView(points) {
  if (!Array.isArray(points) || !points.length) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  points.forEach((p) => {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  });
  const padX = Math.max((maxX - minX) * FIT_PAD_RATIO, FIT_PAD_MIN);
  const padY = Math.max((maxY - minY) * FIT_PAD_RATIO, FIT_PAD_MIN);
  const need = Math.max(maxX - minX + 2 * padX, (maxY - minY + 2 * padY) * ASPECT);
  const w = r1(Math.max(need, MIN_FIT_W));
  if (w > MAP_W * MAX_FIT_RATIO) return null;
  const h = r1((w * MAP_H) / MAP_W);
  const x = r1(clamp((minX + maxX) / 2 - w / 2, 0, MAP_W - w));
  const y = r1(clamp((minY + maxY) / 2 - h / 2, 0, MAP_H - h));
  return { x, y, w, h, z: MAP_W / w };
}

/* ───────────────────────────── rótulos ───────────────────────────── */

const LABEL_CHAR_W = 6.3; // ancho medio de un carácter a 11 px (igual que .dt-city text)
const LABEL_GAP = 6;

const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/**
 * Coloca el rótulo de cada ciudad sin pisar puntos ni otros rótulos. Se atiende por prioridad (primero los extremos
 * de los viajes); si una ciudad no tiene hueco, su rótulo se omite: el nombre sigue en la lista de viajes y en el
 * título del marcador. Todo en coordenadas de la vista.
 */
function placeLabels(items, markers, margin) {
  const taken = markers.map((m) => [m.x - 8, m.y - 8, m.x + 8, m.y + 8]);
  const dot = (it) => [it.x - 4, it.y - 4, it.x + 4, it.y + 4];
  items.filter((it) => it.endpoint).forEach((it) => taken.push(dot(it)));
  const out = [];
  items.forEach((it) => {
    if (!it.endpoint && taken.some((t) => overlaps(dot(it), t))) return;
    const w = it.label.length * LABEL_CHAR_W;
    const base = it.y + 3.5;
    const right = { anchor: "start", tx: it.x + LABEL_GAP, ty: base, box: [it.x + LABEL_GAP, base - 9, it.x + LABEL_GAP + w, base + 3] };
    const left = { anchor: "end", tx: it.x - LABEL_GAP, ty: base, box: [it.x - LABEL_GAP - w, base - 9, it.x - LABEL_GAP, base + 3] };
    const upR = { anchor: "start", tx: it.x + 4, ty: it.y - 7, box: [it.x + 4, it.y - 16, it.x + 4 + w, it.y - 4] };
    const upL = { anchor: "end", tx: it.x - 4, ty: it.y - 7, box: [it.x - 4 - w, it.y - 16, it.x - 4, it.y - 4] };
    const downR = { anchor: "start", tx: it.x + 4, ty: it.y + 17, box: [it.x + 4, it.y + 8, it.x + 4 + w, it.y + 20] };
    const downL = { anchor: "end", tx: it.x - 4, ty: it.y + 17, box: [it.x - 4 - w, it.y + 8, it.x - 4, it.y + 20] };
    const tries = it.x < MAP_W * 0.35 ? [left, right, upL, upR, downL, downR] : [right, left, upR, upL, downR, downL];
    const fits = (c) => c.box[0] >= -margin && c.box[2] <= MAP_W + margin && c.box[1] >= -margin && c.box[3] <= MAP_H + margin;
    const pick = tries.find((c) => fits(c) && !taken.some((t) => overlaps(c.box, t)));
    if (!pick) return;
    taken.push(pick.box);
    if (!it.endpoint) taken.push(dot(it));
    out.push({ label: it.label, x: r1(it.x), y: r1(it.y), endpoint: it.endpoint, anchor: pick.anchor, tx: r1(pick.tx), ty: r1(pick.ty), box: pick.box.map(r1) });
  });
  return out;
}

/* ───────────────────────────── rutas ───────────────────────────── */

/**
 * Rutas dibujables a partir de las filas del tablero de hoy (solo viajes en ruta o programados).
 *
 * - `routes`: viajes con origen y destino reconocidos. Traen la geometría del mapa completo
 *   (`path`, `origin`, `destination`, `pos`) y, si procede, la de la vista ajustada en `fit`.
 * - `unplaced`: viajes en ruta o programados que no se pueden dibujar (ciudad desconocida o fuera del mapa);
 *   se muestran en la lista para que nunca desaparezcan del tablero.
 * - `counts`: todos los viajes (dibujados o no), igual que los indicadores del tablero.
 * - `cities` / `view`: rótulos del mapa completo; `fit` (o null): la vista ajustada y sus rótulos.
 * @returns {{ routes: object[], unplaced: object[], cities: object[], view: object, fit: object|null,
 *   missing: number, counts: {route:number, late:number, plan:number} }}
 */
export function buildRouteMap(rows) {
  const drawn = [];
  const unplaced = [];
  (Array.isArray(rows) ? rows : []).forEach((r) => {
    if (r.bucket !== "route" && r.bucket !== "assigned") return;
    const state = r.delayed ? "late" : r.bucket === "route" ? "route" : "plan";
    const base = {
      id: r.id,
      number: r.number,
      client: r.client,
      plate: r.plate,
      driver: r.driver,
      state,
      progress: r.progress,
      etaLabel: r.etaLabel,
      lateMin: r.lateMin
    };
    const A = resolveCity(r.origin, r.originDepartment);
    const B = resolveCity(r.destination, r.destinationDepartment);
    if (!A || !B) {
      unplaced.push({
        ...base,
        originLabel: A ? A.label : String(r.origin || "").trim() || "Sin origen",
        destinationLabel: B ? B.label : String(r.destination || "").trim() || "Sin destino"
      });
      return;
    }
    const a = projectLatLng(A.lat, A.lng);
    const b = projectLatLng(B.lat, B.lng);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const bend = (dist < 1 ? 0 : 0.2) * hashSign(String(r.id || r.number));
    const c = { x: (a.x + b.x) / 2 - dy * bend, y: (a.y + b.y) / 2 + dx * bend };
    const t = r.bucket === "assigned" || r.progress == null ? 0 : clamp(r.progress / 100, 0, 1);
    const pos = dist < 1 ? { x: a.x, y: a.y } : quadPoint(a, c, b, t);
    drawn.push({ ...base, originLabel: A.label, destinationLabel: B.label, A, B, a, b, c, pos, dist });
  });

  const order = { late: 0, route: 1, plan: 2 };
  drawn.sort((x, y) => order[x.state] - order[y.state]);
  unplaced.sort((x, y) => order[x.state] - order[y.state]);

  const fit = fitView(drawn.flatMap((d) => (d.dist < 1 ? [d.a] : [d.a, d.b, d.c])));
  const geometry = (d, view) => {
    const T = (p) => ({ x: (p.x - view.x) * view.z, y: (p.y - view.y) * view.z });
    const a = T(d.a);
    const b = T(d.b);
    const c = T(d.c);
    const pos = T(d.pos);
    return {
      path: d.dist < 1 ? "" : `M${r1(a.x)} ${r1(a.y)}Q${r1(c.x)} ${r1(c.y)} ${r1(b.x)} ${r1(b.y)}`,
      origin: { x: r1(a.x), y: r1(a.y) },
      destination: { x: r1(b.x), y: r1(b.y) },
      pos: { x: r1(pos.x), y: r1(pos.y) }
    };
  };
  const cityLayout = (view, maxRank) => {
    const T = (p) => ({ x: (p.x - view.x) * view.z, y: (p.y - view.y) * view.z });
    const items = [];
    const seen = new Set();
    const push = (entry, endpoint, prio) => {
      if (seen.has(entry)) return;
      const p = T(projectLatLng(entry.lat, entry.lng));
      const m = endpoint ? 40 : 0;
      if (p.x < -m || p.x > MAP_W + m || p.y < -m || p.y > MAP_H + m) return;
      seen.add(entry);
      items.push({ label: entry.label, x: p.x, y: p.y, endpoint, prio });
    };
    const ends = new Set();
    drawn.forEach((d) => {
      ends.add(d.A);
      ends.add(d.B);
    });
    /* Prioridad de los rótulos: extremos de los viajes, luego ciudades principales y al final las capitales. */
    ends.forEach((e) => push(e, true, 0));
    CATALOG.filter((e) => e.rank === 1 && !ends.has(e)).forEach((e) => push(e, false, 1));
    if (maxRank >= 2) CATALOG.filter((e) => e.rank === 2 && !ends.has(e)).forEach((e) => push(e, false, 2));
    items.sort((x, y) => x.prio - y.prio);
    const markers = drawn.map((d) => T(d.pos));
    return placeLabels(items, markers, view === FULL_VIEW ? 40 : 6);
  };

  const routes = drawn.map((d) => {
    const { A: _A, B: _B, a: _a, b: _b, c: _c, pos: _pos, dist: _dist, ...data } = d;
    return { ...data, ...geometry(d, FULL_VIEW), ...(fit ? { fit: geometry(d, fit) } : {}) };
  });

  const counts = { route: 0, late: 0, plan: 0 };
  [...routes, ...unplaced].forEach((r) => {
    counts[r.state] += 1;
  });
  return {
    routes,
    unplaced,
    cities: cityLayout(FULL_VIEW, 1),
    view: FULL_VIEW,
    fit: fit ? { view: fit, cities: cityLayout(fit, 2) } : null,
    missing: unplaced.length,
    counts
  };
}
