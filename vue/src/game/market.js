// рынок: обмен одного ресурса на другой по ценам с комиссией

export const MARKET_FEE = 0.2 // рынок забирает 20% сделки

// цена единицы в дереве: редкие ресурсы дороже
export const PRICES = { wood: 1, stone: 1, game: 2, blood: 4 }

// сколько получим за amount ресурса give, если меняем на get; дробное округляем вниз
export const tradeResult = (give, get, amount) =>
  Math.floor(((amount * PRICES[give]) / PRICES[get]) * (1 - MARKET_FEE))

// новый запас клана после сделки; null - сделка невозможна (тот же ресурс, не хватает, получим 0)
export const exchange = (stock, give, get, amount) => {
  const received = tradeResult(give, get, amount)
  if (give === get || !(amount > 0) || amount > stock[give] || received <= 0) return null
  return { ...stock, [give]: stock[give] - amount, [get]: stock[get] + received }
}
