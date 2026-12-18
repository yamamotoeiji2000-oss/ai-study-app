// メニュー原価計算ロジックのテスト。実行: node tools/test-menu-cost.js
const assert = require("assert");
const c = require("../business/products/menu-cost/calc.js");

// 食材の原価：歩留まり100%なら単価×量
assert.strictEqual(c.ingredientCost({ unitPrice: 2, amount: 150 }), 300);
// 歩留まり80%なら、使える分が減るので原価は割高（300 / 0.8 = 375）
assert.strictEqual(c.ingredientCost({ unitPrice: 2, amount: 150, yieldRate: 80 }), 375);
assert.throws(() => c.ingredientCost({ unitPrice: 2, amount: 1, yieldRate: 0 }));

// メニュー原価：食材の合計を四捨五入
assert.strictEqual(
  c.menuCost([
    { unitPrice: 2, amount: 150 },
    { unitPrice: 0.5, amount: 200, yieldRate: 90 },
  ]),
  Math.round(300 + 200 * 0.5 / 0.9)
);

// 原価率
assert.strictEqual(c.costRate(300, 1000), 30);
assert.strictEqual(c.costRate(300, 0), null);

// 目標原価率30%なら、原価300円は1000円（10円単位）
assert.strictEqual(c.suggestPrice(300, 30), 1000);
// 原価310円、目標30%なら 1033.3… → 1040円に切り上げ
assert.strictEqual(c.suggestPrice(310, 30), 1040);
assert.throws(() => c.suggestPrice(300, 0));
assert.throws(() => c.suggestPrice(300, 100));

// 粗利
assert.strictEqual(c.unitGrossProfit(300, 1000), 700);
assert.strictEqual(c.monthlyGrossProfit(300, 1000, 120), 84000);

console.log("menu-cost: all tests passed");
