/**
 * Datos del negocio. Todo lo que aparece en la web sale de aquí.
 * Los campos a `null` están pendientes de confirmar y no se pintan.
 */
export const site = {
  name: 'Colón Black',
  /** Palabras del rótulo gigante del inicio (una línea en horizontal, apiladas en móvil). */
  wordmark: ['COLÓN', 'BLACK'],
  tagline: 'Bar de ocio',
  description:
    'Colón Black, bar de ocio en Plaza de Colón, 13, en el centro de Córdoba. Copas, música y buen ambiente.',
  lang: 'es',
  locale: 'es_ES',

  address: {
    street: 'Plaza de Colón, 13',
    postalCode: '14001',
    city: 'Córdoba',
    region: 'Andalucía',
    country: 'ES',
  },
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Plaza de Colón 13, 14001 Córdoba'),

  /** Pendiente: p. ej. [{ days: 'Jueves a sábado', time: '16:00 – 03:00' }] */
  hours: [] as { days: string; time: string }[],
  /** Pendiente: p. ej. '+34 957 000 000' */
  phone: null as string | null,
  /** Pendiente */
  email: null as string | null,
  /** Pendiente: usuario sin @ */
  instagram: null as string | null,
};

export type Site = typeof site;
