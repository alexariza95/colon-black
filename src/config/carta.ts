/**
 * Carta de precios, tal como está impresa en el local. Es lo que pinta la
 * página /carta: para cambiar un precio o añadir algo basta con editar aquí.
 *
 * Cada producto lleva un precio por columna de su sección (`null` si no se
 * vende en ese formato). Sin `columns`, la sección tiene una sola columna.
 */
export interface Product {
  name: string;
  /** Aclaración en pequeño bajo el nombre. */
  note?: string;
  prices: (number | null)[];
}

export interface Section {
  title: string;
  /** Familia a la que pertenece, en pequeño sobre el título. */
  kicker?: string;
  columns?: string[];
  products: Product[];
}

const item = (name: string, price: number, note?: string): Product => ({
  name,
  note,
  prices: [price],
});

export const sections: Section[] = [
  {
    title: 'Café',
    products: [
      item('Café con leche', 1.6),
      item('Café manchado', 1.6),
      item('Café solo', 1.6),
      item('Café expreso', 1.6),
      item('Café cortado', 1.6),
      item('Café capuchino', 2.4),
      item('Café carajillo', 2.2, 'Anís, Baileys o coñac'),
      item('Café bombón', 2.5),
      item('Café irlandés', 6),
    ],
  },
  {
    title: 'Infusión',
    products: [
      item('Té verde', 1.8),
      item('Té rojo', 1.8),
      item('Té rooibos', 1.8),
      item('Menta poleo', 1.8),
      item('Manzanilla', 1.8),
      item('Tila', 1.8),
    ],
  },
  {
    title: 'Bebida',
    products: [
      item('Refresco', 2.7),
      item('Batido / Zumo', 2.7),
      item('Agua', 2.5),
      item('Agua con gas', 2.5),
      item('Tinto con limón', 3.5),
      item('Red Bull', 4),
    ],
  },
  {
    kicker: 'Cerveza',
    title: 'Tercio',
    products: [
      item('Cruzcampo', 2.5),
      item('Amstel', 2.5),
      item('Águila', 2.5),
      item('Radler', 2.5),
      item('Estrella Galicia', 2.8),
      item('Heineken', 3),
      item('Cruzcampo sin gluten', 3),
      item('1925', 3.5),
      item('Estrella Galicia sin gluten', 3.5),
      item('1906 / 1906 Red', 3.5),
    ],
  },
  {
    kicker: 'Cerveza',
    title: 'Quintos',
    products: [item('Mahou', 1.8)],
  },
  {
    kicker: 'Cerveza',
    title: 'Barril',
    products: [item('Caña', 1.8), item('Copa', 2.5), item('Maceta', 3)],
  },
  {
    kicker: 'Cerveza',
    title: 'Sin alcohol',
    products: [
      item('Estrella Galicia sin alcohol', 3),
      item('Amstel 0,0 tostada', 3),
    ],
  },
  {
    title: 'Vino',
    columns: ['Copa', 'Botella'],
    products: [
      { name: 'Fino', prices: [2, null] },
      { name: 'Verdejo', prices: [3, 18] },
      { name: 'Rioja', prices: [3, 18] },
      { name: 'Frizzante', prices: [3, 18] },
      { name: 'Ribera del Duero', prices: [3, 18] },
    ],
  },
  {
    title: 'Combinado',
    products: [
      item('DYC o Larios', 5),
      item('Copa', 7),
      item('Copa plus', 9),
      item('Copa premium', 12),
      item('Licor', 6),
      item('Anís', 4),
      item('Chupito', 3),
      item('Chupito premium', 3.5),
      item('Mojito', 7.5),
    ],
  },
  {
    title: 'Cóctel',
    products: [
      item(
        'Cóctel',
        5,
        'Bacardí o vodka: piña, mango, coco, maracuyá, fresa, fruta de dragón o arándanos',
      ),
      item('Jarra de 2 L', 30),
    ],
  },
  {
    title: 'Cachimba',
    products: [item('Cachimba', 10, 'Sin nicotina · distintos sabores')],
  },
  {
    title: 'Comida',
    products: [item('Montaditos', 3.5), item('Tostas de pizza', 6)],
  },
];

/** Precio por hora de una mesa de billar. */
export const billar = { label: 'Mesa de billar', price: 8, unit: 'h' };

/** Especial de la casa: la sala privada. */
export const sala = {
  kicker: 'Especial de la casa',
  title: 'Sala privada',
  terms: '2 horas · 6 personas · picoteo incluido',
  rates: [
    { when: 'Lunes a jueves', price: 130 },
    { when: 'Viernes, sábados y vísperas', price: 150 },
  ],
  choose: [
    '1 botella (no premium) y 8 refrescos',
    '18 tercios de cerveza',
    '1 jarra de cóctel y 6 tercios de cerveza',
  ],
  extra: {
    label: 'Cada persona de más',
    price: 10,
    choose: ['1 copa adicional', '2 cervezas o refrescos', '1 copa de vino'],
  },
  /** Mensaje con el que se abre el chat de WhatsApp para reservarla. */
  whatsappMessage: 'Hola, os escribo desde la web de Colón Black. Quería reservar la sala privada.',
};

/** Lotes de botella. */
export const lotes = [
  { name: 'Botella (no premium) con 8 refrescos', price: 80 },
  { name: 'Botella premium con 8 refrescos', price: 100 },
];
