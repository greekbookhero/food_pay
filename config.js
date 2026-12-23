'use strict';

module.exports = {
  minPlayers: 1,
  maxPlayers: 8,
  savings: { 1: 900, 2: 900, 3: 900, 4: 1000, 5: 1100, 6: 1200, 7: 1300, 8: 1400 },
  baseHand: 5,
  maxHand: 10,
  tokenSupply: 20,
  billWindowSec: 0,
  turnWindowSec: 50,

  winePrices: [0, 30, 60, 120, 180, 240],
  wineCards: 10,

  values: { cake: 40, coffee: 0 },
  burntValues: [0, -10, -20, -30, -40, -50, -60, -70],

  dishCopies: 2,
  dishes: {
    meat: [
      { price: 10, es: 'Chorizo', ru: 'Чорисо' },
      { price: 20, es: 'Croquetas', ru: 'Крокеты' },
      { price: 30, es: 'Albóndigas', ru: 'Фрикадельки' },
      { price: 40, es: 'Pinchito moruno', ru: 'Шашлычок' },
      { price: 50, es: 'Morcilla', ru: 'Кровяная колбаса' },
      { price: 60, es: 'Callos', ru: 'Рубец' },
      { price: 70, es: 'Rabo de toro', ru: 'Бычий хвост' },
      { price: 100, es: 'Jamón de Jabugo', ru: 'Хамон Хабуго' },
    ],
    sea: [
      { price: 10, es: 'Mejillones', ru: 'Мидии' },
      { price: 20, es: 'Sardinas fritas', ru: 'Жареные сардины' },
      { price: 30, es: 'Calamares a la romana', ru: 'Кальмары в кляре' },
      { price: 40, es: 'Chipirones fritos', ru: 'Жареные кальмарчики' },
      { price: 50, es: 'Anchoa', ru: 'Анчоус' },
      { price: 60, es: 'Pulpo a la gallega', ru: 'Осьминог по-галисийски' },
      { price: 70, es: 'Gambas al ajillo', ru: 'Креветки с чесноком' },
      { price: 100, es: 'Percebes', ru: 'Морские уточки' },
    ],
    veg: [
      { price: 10, es: 'Aceitunas', ru: 'Оливки' },
      { price: 20, es: 'Gazpacho', ru: 'Гаспачо' },
      { price: 30, es: 'Patatas bravas', ru: 'Картофель брава' },
      { price: 40, es: 'Tortilla de patatas', ru: 'Испанский омлет' },
      { price: 50, es: 'Pimientos del Padrón', ru: 'Перцы падрон' },
      { price: 60, es: 'Ensaladilla rusa', ru: 'Оливье' },
      { price: 70, es: 'Berenjenas con miel', ru: 'Баклажаны с мёдом' },
      { price: 100, es: 'Tabla de quesos', ru: 'Сырная тарелка' },
    ],
  },

  specials: { premium: 4, reverse: 4, toilet: 5, coffee: 10, cake: 1, fifty: 3, dutch: 1, tip: 6 },
};
