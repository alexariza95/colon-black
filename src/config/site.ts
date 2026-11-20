/**
 * Datos del negocio. Todo lo que aparece en la web sale de aquí.
 * Los campos a `null` están pendientes de confirmar y no se pintan.
 */
export const site = {
  name: 'Colón Black',
  tagline: 'Bar y ocio',
  description:
    'Colón Black, bar y ocio en Plaza de Colón, 13, en el centro de Córdoba. Copas, billar, música y buen ambiente.',
  /**
   * Posición de la bola 8 dentro de src/assets/logo.png, en fracciones del
   * ancho (x, r) y del alto (y). Es el punto por el que la portada "entra" al
   * local. Los valores los imprime `npm run brand`.
   */
  logoBall: { x: 0.493, y: 0.2857, r: 0.0666 },
  lang: 'es',
  locale: 'es_ES',

  address: {
    street: 'Plaza de Colón, 13',
    postalCode: '14001',
    city: 'Córdoba',
    region: 'Andalucía',
    country: 'ES',
  },
  /** Ficha de Colón Black en Google Maps. */
  mapsUrl:
    'https://www.google.com/maps/place/Col%C3%B3n+Black/@37.8896181,-4.7796378,17z/data=!4m15!1m8!3m7!1s0xd6cdf64d57d3615:0x3eb8d1fa997d22f1!2sPl.+de+Col%C3%B3n,+13,+Centro,+14001+C%C3%B3rdoba!3b1!8m2!3d37.8896181!4d-4.7796378!16s%2Fg%2F11nntnsh1y!3m5!1s0xd6cdf0f203ce2f5:0xbee5cf7e9f6340bc!8m2!3d37.8896181!4d-4.7796378!16s%2Fg%2F11z_2sg4rd',
  geo: { latitude: 37.8896181, longitude: -4.7796378 },
  /** Abre directamente el formulario para escribir una reseña en Google. */
  reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJ9eI8IA_fbA0RvEBjn37P5b4',

  hours: [
    { days: 'Lunes a jueves', time: '12:30 – 02:00' },
    { days: 'Fines de semana y festivos', time: '12:30 – 03:00' },
  ] as { days: string; time: string }[],

  /** Teléfono tal como se muestra y en formato internacional para los enlaces. */
  phone: '690 20 65 72' as string | null,
  phoneIntl: '+34690206572',
  /** Mensaje con el que se abre el chat de WhatsApp. */
  whatsappMessage: 'Hola, os escribo desde la web de Colón Black. Quería hacer una consulta.',
  /** Pendiente */
  email: null as string | null,
  /** Pendiente: usuario sin @ */
  instagram: null as string | null,
};

export type Site = typeof site;
