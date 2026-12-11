/** 1,60 € en la carta; 130 € en los precios redondos de la sala (`decimals` a 0). */
export const eur = (value: number, decimals = 2) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
