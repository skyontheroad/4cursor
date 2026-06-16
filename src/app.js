import { buildRecommendation, buildScenarios, defaultInputs } from "./retirementPlanner.js";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

const percentFormatter = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1
});

const fieldGroups = [
  {
    title: "생활비 목표",
    description: "SSA, pension, 목표 생활비를 입력하세요.",
    fields: [
      ["monthlyRetirementIncome", "SSA + pension 월 수입", "월 $2,000 예상"],
      ["desiredMonthlySpending", "원하는 월 생활비", "주거비 포함 목표"],
      ["emergencyReserveMonths", "비상금 목표 개월", "현금 여유 기준"]
    ]
  },
  {
    title: "주택 정보",
    description: "오렌지카운티 집의 가치와 보유 비용을 입력하세요.",
    fields: [
      ["homeValue", "현재 집 시가", "감정가 또는 Zillow 참고"],
      ["remainingMortgage", "남은 mortgage", "pay off까지 남은 금액"],
      ["mortgagePayment", "월 mortgage payment", "원금/이자"],
      ["annualPropertyTax", "연 재산세", "property tax"],
      ["annualHomeInsurance", "연 보험료", "home insurance"],
      ["monthlyHoa", "월 HOA", "없으면 0"],
      ["monthlyMaintenance", "월 수리/관리 예산", "지붕, 배관, 가전 등"]
    ]
  },
  {
    title: "세금 가정",
    description: "실제 신고 전 CPA 확인이 필요한 조정값입니다.",
    fields: [
      ["costBasis", "주택 원가 basis", "구입가 및 일부 비용"],
      ["capitalImprovements", "자본적 수리비", "증축, 대형 개선"],
      ["sellingCostRate", "매각 비용률", "중개료/closing cost"],
      ["primaryResidenceExclusion", "주 거주 양도차익 공제", "single $250k, married $500k"],
      ["federalCapitalGainRate", "연방 capital gain 세율", "예: 15%"],
      ["californiaTaxRate", "CA 세율 가정", "ordinary income 기반"],
      ["ordinaryIncomeTaxRate", "임대/이자 소득 세율", "간이 가정"]
    ]
  },
  {
    title: "아들 매입/기여",
    description: "아들이 집을 갖기 원하는 경우의 월 부담과 부모 현금흐름을 봅니다.",
    fields: [
      ["sonMonthlyContribution", "아들 가족 월 기여액", "동거 비용 분담"],
      ["sonDownPayment", "아들 down payment", "매입 시 현금"],
      ["sonMortgageRate", "아들 mortgage rate", "은행 loan 금리"],
      ["sonLoanYears", "아들 loan 기간", "년"],
      ["familyNoteRate", "가족 간 note 이자율", "AFR 이상 검토"],
      ["familyNoteYears", "가족 간 note 기간", "년"]
    ]
  },
  {
    title: "임대/투자/상속",
    description: "일부 임대, 매각 후 인출, trust와 probate 가정입니다.",
    fields: [
      ["rentableMonthlyIncome", "방/ADU 월 임대료", "시장 임대료"],
      ["rentalOccupancyRate", "임대 점유율", "공실 감안"],
      ["rentalExpenseRate", "임대 비용률", "수리/공실/관리"],
      ["safeWithdrawalRate", "매각대금 인출률", "보수적 연 인출률"],
      ["reverseMortgageLtv", "리버스 모기지 LTV", "간이 추정"],
      ["reverseMortgageFees", "리버스 모기지 비용", "closing/fees"],
      ["reverseMortgageDrawYears", "리버스 draw 기간", "년"],
      ["trustSetupCost", "trust 설정 비용", "변호사 비용"],
      ["probateCostRate", "probate 비용률", "집 equity 대비"],
      ["estateTaxExemption", "상속세 면제액 가정", "연방 기준 조정"],
      ["estimatedOtherAssets", "기타 자산", "현금/은퇴계좌 등"]
    ]
  }
];

const percentFields = new Set([
  "sellingCostRate",
  "federalCapitalGainRate",
  "californiaTaxRate",
  "ordinaryIncomeTaxRate",
  "sonMortgageRate",
  "familyNoteRate",
  "rentalOccupancyRate",
  "rentalExpenseRate",
  "safeWithdrawalRate",
  "reverseMortgageLtv",
  "probateCostRate"
]);

const integerFields = new Set([
  "currentAge",
  "planningYears",
  "emergencyReserveMonths",
  "sonLoanYears",
  "familyNoteYears",
  "reverseMortgageDrawYears"
]);

const form = document.querySelector("#planner-form");
const scenarioList = document.querySelector("#scenario-list");
const summary = document.querySelector("#summary");
const insights = document.querySelector("#insights");
const detailPanel = document.querySelector("#detail-panel");
const resetButton = document.querySelector("#reset-button");
const printButton = document.querySelector("#print-button");

function formatCurrency(value) {
  return currencyFormatter.format(Math.round(value || 0));
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(value || 0));
}

function formatFieldValue(key, value) {
  if (percentFields.has(key)) {
    return (value * 100).toString();
  }
  return String(value);
}

function parseFieldValue(key, value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return defaultInputs[key] ?? 0;
  }
  if (percentFields.has(key)) {
    return parsed / 100;
  }
  if (integerFields.has(key)) {
    return Math.round(parsed);
  }
  return parsed;
}

function createInputGroup(group) {
  const section = document.createElement("section");
  section.className = "input-group";
  section.innerHTML = `
    <div>
      <h3>${group.title}</h3>
      <p>${group.description}</p>
    </div>
  `;

  const grid = document.createElement("div");
  grid.className = "field-grid";

  for (const [key, label, hint] of group.fields) {
    const wrapper = document.createElement("label");
    wrapper.className = "field";
    const step = percentFields.has(key) ? "0.1" : integerFields.has(key) ? "1" : "100";
    const value = formatFieldValue(key, defaultInputs[key]);
    wrapper.innerHTML = `
      <span>${label}</span>
      <input
        id="${key}"
        name="${key}"
        type="number"
        inputmode="decimal"
        step="${step}"
        value="${value}"
      />
      <small>${hint}${percentFields.has(key) ? " (%)" : ""}</small>
    `;
    grid.appendChild(wrapper);
  }

  section.appendChild(grid);
  return section;
}

function renderForm() {
  const fragment = document.createDocumentFragment();
  for (const group of fieldGroups) {
    fragment.appendChild(createInputGroup(group));
  }
  form.prepend(fragment);
}

function readInputs() {
  return Object.fromEntries(
    new FormData(form).entries().map(([key, value]) => [key, parseFieldValue(key, value)])
  );
}

function metricCard(label, value, note, tone = "") {
  return `
    <article class="metric-card ${tone}">
      <span>${label}</span>
      <strong>${value}</strong>
      <small>${note}</small>
    </article>
  `;
}

function renderSummary(result) {
  const recommendation = buildRecommendation(result);
  const best = recommendation.headline;
  const baseShortfall = Math.max(
    0,
    result.inputs.desiredMonthlySpending - result.inputs.monthlyRetirementIncome
  );

  summary.innerHTML = [
    metricCard("현재 월 부족액", formatCurrency(baseShortfall), "SSA+pension만 기준", "warning"),
    metricCard("집 순자산", formatCurrency(result.currentHomeEquity), "시가 - 남은 mortgage"),
    metricCard("매각 후 순현금", formatCurrency(result.sale.netSaleProceeds), "세금/비용/loan 상환 후"),
    metricCard("추천 1순위", best.title, `점수 ${best.score}/100`, "accent")
  ].join("");

  insights.innerHTML = `
    <div class="insight-copy">
      <p>
        현재 입력값에서는 <strong>${best.title}</strong> 시나리오가 현금흐름, 세금 부담,
        아들의 주택 승계 목표를 함께 고려했을 때 가장 높은 점수를 받았습니다.
      </p>
      <ul>
        <li>월 현금흐름이 목표 생활비를 충족하는 시나리오: ${recommendation.cashPositiveCount}개</li>
        <li>아들이 집을 유지할 가능성이 높은 시나리오: ${recommendation.sonFriendlyCount}개</li>
        <li>세금 drag가 가장 낮은 시나리오: ${recommendation.leastTaxDrag.title}</li>
      </ul>
    </div>
    <div class="advisor-box">
      <h3>다음 전문가 질문</h3>
      <ol>
        ${recommendation.nextSteps.map((step) => `<li>${step}</li>`).join("")}
      </ol>
    </div>
  `;
}

function scenarioCard(scenario, maxCashFlow) {
  const cashFlowWidth = Math.max(4, Math.min(100, (scenario.monthlyCashFlow / maxCashFlow) * 100));
  const shortfallLabel =
    scenario.monthlyShortfall === 0 ? "목표 충족" : `${formatCurrency(scenario.monthlyShortfall)} 부족`;

  return `
    <article class="scenario-card" data-scenario="${scenario.id}">
      <div class="scenario-head">
        <span class="pill">${scenario.category}</span>
        <strong>${scenario.score}</strong>
      </div>
      <h3>${scenario.title}</h3>
      <div class="bar" aria-label="월 현금흐름">
        <span style="width: ${cashFlowWidth}%"></span>
      </div>
      <dl>
        <div>
          <dt>월 현금흐름</dt>
          <dd>${formatCurrency(scenario.monthlyCashFlow)}</dd>
        </div>
        <div>
          <dt>목표 대비</dt>
          <dd>${shortfallLabel}</dd>
        </div>
        <div>
          <dt>가용 유동성</dt>
          <dd>${formatCurrency(scenario.liquidity)}</dd>
        </div>
        <div>
          <dt>세금/비용 drag</dt>
          <dd>${formatCurrency(scenario.taxDrag + scenario.oneTimeCost)}</dd>
        </div>
      </dl>
      <button type="button" class="link-button" data-detail="${scenario.id}">자세히 보기</button>
    </article>
  `;
}

function renderScenarios(result) {
  const maxCashFlow = Math.max(...result.scenarios.map((scenario) => scenario.monthlyCashFlow), 1);
  scenarioList.innerHTML = result.scenarios.map((scenario) => scenarioCard(scenario, maxCashFlow)).join("");
  renderDetail(result.scenarios[0], result);
}

function renderDetail(scenario, result) {
  const sonKeepsHome = scenario.sonKeepsHome ? "높음" : "낮음/조건부";
  detailPanel.innerHTML = `
    <div class="detail-heading">
      <div>
        <span class="pill">${scenario.category}</span>
        <h3>${scenario.title}</h3>
      </div>
      <strong>${scenario.score}/100</strong>
    </div>
    <div class="detail-grid">
      ${metricCard("월 현금흐름", formatCurrency(scenario.monthlyCashFlow), "세전/세후 간이 혼합 추정")}
      ${metricCard("월 부족액", formatCurrency(scenario.monthlyShortfall), "목표 생활비 대비", scenario.monthlyShortfall ? "warning" : "positive")}
      ${metricCard("아들 주택 승계", sonKeepsHome, "정성 평가")}
      ${metricCard("상속/잔여 가치", formatCurrency(scenario.estateValue), "간이 추정")}
    </div>
    <div class="split">
      <section>
        <h4>좋은 점</h4>
        <ul>${scenario.highlights.map((item) => `<li>${item}</li>`).join("")}</ul>
      </section>
      <section>
        <h4>주의할 점</h4>
        <ul>${scenario.cautions.map((item) => `<li>${item}</li>`).join("")}</ul>
      </section>
    </div>
    <section>
      <h4>전문가에게 확인할 질문</h4>
      <ol>${scenario.advisorQuestions.map((item) => `<li>${item}</li>`).join("")}</ol>
    </section>
    <section class="calculation-note">
      <h4>핵심 계산 참고</h4>
      <p>
        보유비용은 월 ${formatCurrency(result.baselineCosts)}로 추정됩니다.
        매각 시 추정 양도차익 과세 대상은 ${formatCurrency(result.sale.taxableGain)},
        추정 양도세는 ${formatCurrency(result.sale.capitalGainTax)}입니다.
        아들 은행 loan 예상 월 payment는 ${formatCurrency(result.sonBankPayment)}입니다.
      </p>
    </section>
  `;
}

function renderChecklist(result) {
  const checklist = document.querySelector("#checklist");
  checklist.innerHTML = `
    <li><strong>Prop 19:</strong> 부모-자녀 이전 시 주 거주 요건, 자녀의 실거주, 재산세 재평가 예외 한도를 확인하세요.</li>
    <li><strong>Step-up basis:</strong> 생전 증여와 사망 시 상속은 basis 결과가 크게 다를 수 있습니다.</li>
    <li><strong>Living trust:</strong> probate 회피와 관리 권한 정리에 유용하지만, 세금 절감 도구로만 보면 한계가 있습니다.</li>
    <li><strong>가족 간 계약:</strong> 월 기여, 매매, 돌봄, 수리비, 거주권은 서면 합의가 안전합니다.</li>
    <li><strong>양도세:</strong> 현재 입력 기준 예상 taxable gain은 ${formatCurrency(result.sale.taxableGain)}입니다.</li>
    <li><strong>상속세:</strong> 캘리포니아 주 상속세는 별도로 두지 않았고, 연방 면제액은 입력값으로 조정하세요.</li>
  `;
}

function updateDashboard() {
  const result = buildScenarios(readInputs());
  renderSummary(result);
  renderScenarios(result);
  renderChecklist(result);
}

function resetInputs() {
  for (const [key, value] of Object.entries(defaultInputs)) {
    const field = form.elements.namedItem(key);
    if (field) {
      field.value = formatFieldValue(key, value);
    }
  }
  updateDashboard();
}

renderForm();
updateDashboard();

form.addEventListener("input", updateDashboard);
resetButton.addEventListener("click", resetInputs);
printButton.addEventListener("click", () => window.print());
scenarioList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-detail]");
  if (!button) {
    return;
  }

  const result = buildScenarios(readInputs());
  const scenario = result.scenarios.find((item) => item.id === button.dataset.detail);
  if (scenario) {
    renderDetail(scenario, result);
    detailPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.querySelector("#last-updated").textContent = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long"
}).format(new Date());
