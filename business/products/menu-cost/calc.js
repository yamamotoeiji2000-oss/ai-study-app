// メニュー原価計算の計算ロジック（画面・テスト・将来の有料版で共通利用）。
// 金額は円、割合は%で扱う。

// 食材1つの「実際に使った分」の原価。
// unitPrice: 仕入れ単価（円/単位）、amount: 使用量（単位）、yieldRate: 歩留まり（%、100で無駄なし）
function ingredientCost({ unitPrice, amount, yieldRate = 100 }) {
  if (!(yieldRate > 0 && yieldRate <= 100)) throw new Error("歩留まりは0より大きく100以下にしてください");
  return (unitPrice * amount) / (yieldRate / 100);
}

// メニュー1品の原価（食材の合計）。
function menuCost(ingredients) {
  return Math.round(ingredients.reduce((sum, i) => sum + ingredientCost(i), 0));
}

// 原価率（%）。販売価格が0以下なら計算しない。
function costRate(cost, price) {
  if (!(price > 0)) return null;
  return (cost / price) * 100;
}

// 目標原価率から、必要な販売価格を求める（10円単位で切り上げ）。
function suggestPrice(cost, targetRatePercent) {
  if (!(targetRatePercent > 0 && targetRatePercent < 100)) throw new Error("目標原価率は0より大きく100未満にしてください");
  return Math.ceil(cost / (targetRatePercent / 100) / 10) * 10;
}

// 1品あたりの粗利（販売価格 − 原価）。
function unitGrossProfit(cost, price) {
  return price - cost;
}

// 月間の粗利（1品あたり粗利 × 月間販売数）。
function monthlyGrossProfit(cost, price, monthlySales) {
  return unitGrossProfit(cost, price) * monthlySales;
}

if (typeof module !== "undefined") {
  module.exports = { ingredientCost, menuCost, costRate, suggestPrice, unitGrossProfit, monthlyGrossProfit };
}
