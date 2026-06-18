import assert from "node:assert/strict";
import test from "node:test";

import {
  buildRecommendation,
  buildScenarios,
  calculateMonthlyPayment,
  calculateSale,
  defaultInputs,
  normalizeInputs
} from "../src/retirementPlanner.js";

test("calculateMonthlyPayment handles zero interest loans", () => {
  assert.equal(calculateMonthlyPayment(120000, 0, 10), 1000);
});

test("calculateMonthlyPayment estimates a standard amortized mortgage", () => {
  const payment = calculateMonthlyPayment(800000, 0.065, 30);
  assert.equal(Math.round(payment), 5057);
});

test("calculateSale applies selling costs, exclusion, and taxes", () => {
  const inputs = normalizeInputs({
    homeValue: 950000,
    remainingMortgage: 50000,
    costBasis: 400000,
    capitalImprovements: 50000,
    sellingCostRate: 0.06,
    primaryResidenceExclusion: 250000,
    federalCapitalGainRate: 0.15,
    californiaTaxRate: 0.093
  });

  const sale = calculateSale(inputs);

  assert.equal(sale.adjustedBasis, 450000);
  assert.equal(sale.sellingCosts, 57000);
  assert.equal(sale.grossGain, 443000);
  assert.equal(sale.taxableGain, 193000);
  assert.equal(Math.round(sale.capitalGainTax), 46899);
  assert.equal(Math.round(sale.netSaleProceeds), 796101);
});

test("buildScenarios returns ranked planning options with required fields", () => {
  const result = buildScenarios(defaultInputs);

  assert.equal(result.scenarios.length, 6);
  assert.ok(result.currentHomeEquity > 0);
  assert.ok(result.baselineCosts > 0);
  assert.ok(result.scenarios[0].score >= result.scenarios.at(-1).score);

  for (const scenario of result.scenarios) {
    assert.equal(typeof scenario.title, "string");
    assert.equal(typeof scenario.monthlyCashFlow, "number");
    assert.equal(typeof scenario.monthlyShortfall, "number");
    assert.equal(typeof scenario.score, "number");
    assert.ok(Array.isArray(scenario.highlights));
    assert.ok(Array.isArray(scenario.cautions));
    assert.ok(Array.isArray(scenario.advisorQuestions));
  }
});

test("strong son contribution can satisfy target spending in at least one scenario", () => {
  const result = buildScenarios({
    ...defaultInputs,
    desiredMonthlySpending: 3500,
    sonMonthlyContribution: 3500,
    mortgagePayment: 0
  });
  const recommendation = buildRecommendation(result);

  assert.ok(recommendation.cashPositiveCount >= 1);
});
