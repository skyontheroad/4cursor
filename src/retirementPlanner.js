const MONTHS_PER_YEAR = 12;

export const defaultInputs = {
  currentAge: 68,
  planningYears: 25,
  monthlyRetirementIncome: 2000,
  desiredMonthlySpending: 4200,
  emergencyReserveMonths: 12,

  homeValue: 950000,
  remainingMortgage: 65000,
  mortgagePayment: 950,
  annualPropertyTax: 6800,
  annualHomeInsurance: 1800,
  monthlyHoa: 0,
  monthlyMaintenance: 450,

  costBasis: 420000,
  capitalImprovements: 80000,
  sellingCostRate: 0.06,
  primaryResidenceExclusion: 250000,
  federalCapitalGainRate: 0.15,
  californiaTaxRate: 0.093,
  ordinaryIncomeTaxRate: 0.12,

  sonDownPayment: 150000,
  sonMortgageRate: 0.065,
  sonLoanYears: 30,
  sonMonthlyContribution: 1800,
  familyNoteRate: 0.045,
  familyNoteYears: 20,

  rentableMonthlyIncome: 2200,
  rentalOccupancyRate: 0.9,
  rentalExpenseRate: 0.25,

  investmentReturnRate: 0.045,
  safeWithdrawalRate: 0.04,

  reverseMortgageLtv: 0.38,
  reverseMortgageFees: 16000,
  reverseMortgageDrawYears: 15,

  trustSetupCost: 3500,
  probateCostRate: 0.025,
  estateTaxExemption: 15000000,
  estimatedOtherAssets: 200000
};

export function clampNumber(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return min;
  }
  return Math.min(Math.max(number, min), max);
}

export function normalizeInputs(rawInputs = {}) {
  const merged = { ...defaultInputs, ...rawInputs };
  return {
    currentAge: clampNumber(merged.currentAge, 18, 110),
    planningYears: clampNumber(merged.planningYears, 1, 60),
    monthlyRetirementIncome: clampNumber(merged.monthlyRetirementIncome, 0, 1000000),
    desiredMonthlySpending: clampNumber(merged.desiredMonthlySpending, 0, 1000000),
    emergencyReserveMonths: clampNumber(merged.emergencyReserveMonths, 0, 60),

    homeValue: clampNumber(merged.homeValue, 0, 100000000),
    remainingMortgage: clampNumber(merged.remainingMortgage, 0, 100000000),
    mortgagePayment: clampNumber(merged.mortgagePayment, 0, 1000000),
    annualPropertyTax: clampNumber(merged.annualPropertyTax, 0, 1000000),
    annualHomeInsurance: clampNumber(merged.annualHomeInsurance, 0, 1000000),
    monthlyHoa: clampNumber(merged.monthlyHoa, 0, 1000000),
    monthlyMaintenance: clampNumber(merged.monthlyMaintenance, 0, 1000000),

    costBasis: clampNumber(merged.costBasis, 0, 100000000),
    capitalImprovements: clampNumber(merged.capitalImprovements, 0, 100000000),
    sellingCostRate: clampNumber(merged.sellingCostRate, 0, 0.25),
    primaryResidenceExclusion: clampNumber(merged.primaryResidenceExclusion, 0, 10000000),
    federalCapitalGainRate: clampNumber(merged.federalCapitalGainRate, 0, 0.5),
    californiaTaxRate: clampNumber(merged.californiaTaxRate, 0, 0.2),
    ordinaryIncomeTaxRate: clampNumber(merged.ordinaryIncomeTaxRate, 0, 0.5),

    sonDownPayment: clampNumber(merged.sonDownPayment, 0, 100000000),
    sonMortgageRate: clampNumber(merged.sonMortgageRate, 0, 0.2),
    sonLoanYears: clampNumber(merged.sonLoanYears, 1, 50),
    sonMonthlyContribution: clampNumber(merged.sonMonthlyContribution, 0, 1000000),
    familyNoteRate: clampNumber(merged.familyNoteRate, 0, 0.2),
    familyNoteYears: clampNumber(merged.familyNoteYears, 1, 50),

    rentableMonthlyIncome: clampNumber(merged.rentableMonthlyIncome, 0, 1000000),
    rentalOccupancyRate: clampNumber(merged.rentalOccupancyRate, 0, 1),
    rentalExpenseRate: clampNumber(merged.rentalExpenseRate, 0, 0.9),

    investmentReturnRate: clampNumber(merged.investmentReturnRate, -0.5, 0.5),
    safeWithdrawalRate: clampNumber(merged.safeWithdrawalRate, 0, 0.15),

    reverseMortgageLtv: clampNumber(merged.reverseMortgageLtv, 0, 0.8),
    reverseMortgageFees: clampNumber(merged.reverseMortgageFees, 0, 1000000),
    reverseMortgageDrawYears: clampNumber(merged.reverseMortgageDrawYears, 1, 40),

    trustSetupCost: clampNumber(merged.trustSetupCost, 0, 1000000),
    probateCostRate: clampNumber(merged.probateCostRate, 0, 0.1),
    estateTaxExemption: clampNumber(merged.estateTaxExemption, 0, 1000000000),
    estimatedOtherAssets: clampNumber(merged.estimatedOtherAssets, 0, 100000000)
  };
}

export function calculateMonthlyPayment(principal, annualRate, years) {
  const sanitizedPrincipal = Math.max(0, Number(principal) || 0);
  const months = Math.max(1, Math.round((Number(years) || 0) * MONTHS_PER_YEAR));
  const monthlyRate = Math.max(0, Number(annualRate) || 0) / MONTHS_PER_YEAR;

  if (sanitizedPrincipal === 0) {
    return 0;
  }

  if (monthlyRate === 0) {
    return sanitizedPrincipal / months;
  }

  const growth = Math.pow(1 + monthlyRate, months);
  return sanitizedPrincipal * ((monthlyRate * growth) / (growth - 1));
}

export function calculateSale(inputs) {
  const adjustedBasis = inputs.costBasis + inputs.capitalImprovements;
  const sellingCosts = inputs.homeValue * inputs.sellingCostRate;
  const grossGain = Math.max(0, inputs.homeValue - adjustedBasis - sellingCosts);
  const taxableGain = Math.max(0, grossGain - inputs.primaryResidenceExclusion);
  const capitalGainTax = taxableGain * (inputs.federalCapitalGainRate + inputs.californiaTaxRate);
  const netSaleProceeds = Math.max(0, inputs.homeValue - inputs.remainingMortgage - sellingCosts - capitalGainTax);

  return {
    adjustedBasis,
    sellingCosts,
    grossGain,
    taxableGain,
    capitalGainTax,
    netSaleProceeds
  };
}

export function calculateBaselineCosts(inputs) {
  return (
    inputs.mortgagePayment +
    inputs.monthlyHoa +
    inputs.monthlyMaintenance +
    inputs.annualPropertyTax / MONTHS_PER_YEAR +
    inputs.annualHomeInsurance / MONTHS_PER_YEAR
  );
}

function calculateShortfall(monthlyCashFlow, desiredMonthlySpending) {
  return Math.max(0, desiredMonthlySpending - monthlyCashFlow);
}

function calculateScore({ monthlyCashFlow, desiredMonthlySpending, liquidity, sonKeepsHome, taxDrag, complexity }) {
  const coverage = desiredMonthlySpending === 0 ? 1 : monthlyCashFlow / desiredMonthlySpending;
  const coverageScore = Math.min(45, coverage * 45);
  const liquidityScore = Math.min(20, liquidity / Math.max(1, desiredMonthlySpending * 24) * 20);
  const familyScore = sonKeepsHome ? 15 : 5;
  const taxScore = Math.max(0, 12 - taxDrag / 25000);
  const simplicityScore = Math.max(0, 8 - complexity);
  return Math.round(Math.min(100, coverageScore + liquidityScore + familyScore + taxScore + simplicityScore));
}

function createScenario({
  id,
  title,
  category,
  monthlyCashFlow,
  liquidity,
  estateValue,
  taxDrag,
  sonKeepsHome,
  complexity,
  oneTimeCost = 0,
  highlights = [],
  cautions = [],
  advisorQuestions = [],
  inputs
}) {
  const shortfall = calculateShortfall(monthlyCashFlow, inputs.desiredMonthlySpending);
  return {
    id,
    title,
    category,
    monthlyCashFlow,
    monthlyShortfall: shortfall,
    liquidity,
    estateValue,
    taxDrag,
    sonKeepsHome,
    complexity,
    oneTimeCost,
    score: calculateScore({
      monthlyCashFlow,
      desiredMonthlySpending: inputs.desiredMonthlySpending,
      liquidity,
      sonKeepsHome,
      taxDrag,
      complexity
    }),
    highlights,
    cautions,
    advisorQuestions
  };
}

export function buildScenarios(rawInputs = {}) {
  const inputs = normalizeInputs(rawInputs);
  const sale = calculateSale(inputs);
  const baselineCosts = calculateBaselineCosts(inputs);
  const monthlyNetWorthDraw = sale.netSaleProceeds * inputs.safeWithdrawalRate / MONTHS_PER_YEAR;
  const currentHomeEquity = Math.max(0, inputs.homeValue - inputs.remainingMortgage);
  const probateEstimate = currentHomeEquity * inputs.probateCostRate;
  const taxableEstate = Math.max(0, inputs.homeValue + inputs.estimatedOtherAssets - inputs.estateTaxExemption);

  const rentalNet =
    inputs.rentableMonthlyIncome *
    inputs.rentalOccupancyRate *
    (1 - inputs.rentalExpenseRate) *
    (1 - inputs.ordinaryIncomeTaxRate);
  const reverseAvailable = Math.max(
    0,
    currentHomeEquity * inputs.reverseMortgageLtv - inputs.reverseMortgageFees
  );
  const reverseDraw = reverseAvailable / (inputs.reverseMortgageDrawYears * MONTHS_PER_YEAR);

  const sonLoanPrincipal = Math.max(0, inputs.homeValue - inputs.sonDownPayment);
  const sonBankPayment = calculateMonthlyPayment(sonLoanPrincipal, inputs.sonMortgageRate, inputs.sonLoanYears);
  const familyNotePrincipal = Math.max(0, inputs.homeValue - inputs.sonDownPayment - inputs.remainingMortgage);
  const familyNotePayment = calculateMonthlyPayment(familyNotePrincipal, inputs.familyNoteRate, inputs.familyNoteYears);

  const scenarios = [
    createScenario({
      id: "keep-family-contribution",
      title: "집 보유 + 아들 가족 월 기여",
      category: "보유",
      monthlyCashFlow: inputs.monthlyRetirementIncome + inputs.sonMonthlyContribution - baselineCosts,
      liquidity: Math.max(0, inputs.sonMonthlyContribution * inputs.emergencyReserveMonths),
      estateValue: currentHomeEquity + inputs.estimatedOtherAssets,
      taxDrag: 0,
      sonKeepsHome: true,
      complexity: 2,
      highlights: [
        "주거 안정성과 가족 승계를 유지합니다.",
        "매매 비용과 양도소득세를 당장 발생시키지 않습니다.",
        "아들 가족의 월 기여액을 생활비 보조로 바로 사용할 수 있습니다."
      ],
      cautions: [
        "구두 약속만으로는 가족 간 기대치가 어긋날 수 있습니다.",
        "모기지, 보험, 수리비가 오르면 현금흐름이 빠르게 악화될 수 있습니다.",
        "소유권과 거주권, 비용 분담을 서면으로 정리해야 합니다."
      ],
      advisorQuestions: [
        "월 기여액을 임대료로 볼지 생활비 분담으로 볼지 세무상 처리 방법은?",
        "아들이 향후 상속받을 경우 재산세 재평가와 Prop 19 영향은?",
        "동거 중 돌봄 비용과 퇴거/매각 의사결정권은 어떻게 정할지?"
      ],
      inputs
    }),
    createScenario({
      id: "rent-part-home",
      title: "집 보유 + 방/ADU 일부 임대",
      category: "임대",
      monthlyCashFlow: inputs.monthlyRetirementIncome + rentalNet - baselineCosts,
      liquidity: Math.max(0, rentalNet * inputs.emergencyReserveMonths),
      estateValue: currentHomeEquity + inputs.estimatedOtherAssets,
      taxDrag: inputs.rentableMonthlyIncome * inputs.rentalOccupancyRate * inputs.ordinaryIncomeTaxRate * MONTHS_PER_YEAR,
      sonKeepsHome: true,
      complexity: 5,
      highlights: [
        "소유권을 유지하면서 외부 현금흐름을 만들 수 있습니다.",
        "시장 임대료와 공실률을 바꿔 보며 보수적인 계획을 세울 수 있습니다.",
        "아들이 집을 원한다는 목표와 비교적 잘 맞습니다."
      ],
      cautions: [
        "오렌지카운티 도시별 ADU, 임대 규정, 보험 조건을 확인해야 합니다.",
        "임대소득 과세, 감가상각, 비용 공제는 세무사 검토가 필요합니다.",
        "사생활과 가족 생활의 마찰 비용이 생길 수 있습니다."
      ],
      advisorQuestions: [
        "해당 도시에서 합법적으로 임대 가능한 구조인지?",
        "임대소득 신고와 비용 배분 방식은?",
        "장기요양이나 메디캘 계획과 임대소득이 충돌하지 않는지?"
      ],
      inputs
    }),
    createScenario({
      id: "son-bank-purchase",
      title: "아들이 은행 loan으로 매입",
      category: "매각",
      monthlyCashFlow: inputs.monthlyRetirementIncome + monthlyNetWorthDraw,
      liquidity: sale.netSaleProceeds,
      estateValue: sale.netSaleProceeds + inputs.estimatedOtherAssets,
      taxDrag: sale.capitalGainTax,
      sonKeepsHome: true,
      complexity: 6,
      oneTimeCost: sale.sellingCosts + sale.capitalGainTax,
      highlights: [
        "주택 자산을 투자 가능 현금으로 바꿔 생활비 인출 재원을 만듭니다.",
        "아들이 명확하게 소유권을 확보할 수 있습니다.",
        `현재 가정상 아들의 예상 원리금은 월 약 ${roundCurrency(sonBankPayment)}입니다.`
      ],
      cautions: [
        "매각가, 감정가, 관련자 거래 조건이 시장가격에 가까워야 세무 리스크가 줄어듭니다.",
        "양도소득세와 매각 비용 때문에 집 가치 전체가 생활비 재원이 되지는 않습니다.",
        "집을 판 뒤 본인의 평생 거주권 또는 임대계약을 별도로 확보해야 합니다."
      ],
      advisorQuestions: [
        "아들이 실제로 대출 승인을 받을 수 있는 DTI와 다운페이먼트 수준은?",
        "부모가 계속 거주한다면 lease-back 조건은?",
        "매각 후 현금을 어떻게 투자하고 인출 규칙을 정할지?"
      ],
      inputs
    }),
    createScenario({
      id: "family-installment-sale",
      title: "아들에게 가족 간 할부매매",
      category: "매각",
      monthlyCashFlow: inputs.monthlyRetirementIncome + familyNotePayment,
      liquidity: inputs.sonDownPayment,
      estateValue: Math.max(0, sale.netSaleProceeds) + inputs.estimatedOtherAssets,
      taxDrag: sale.capitalGainTax,
      sonKeepsHome: true,
      complexity: 8,
      oneTimeCost: sale.capitalGainTax,
      highlights: [
        "은행 대출보다 가족 상황에 맞춘 월 지급 구조를 만들 수 있습니다.",
        "부모에게는 정기 현금흐름, 아들에게는 장기 취득 경로가 생깁니다.",
        `현재 가정상 가족 note 지급액은 월 약 ${roundCurrency(familyNotePayment)}입니다.`
      ],
      cautions: [
        "적정 이자율, 담보권, 미지급 시 절차를 반드시 문서화해야 합니다.",
        "증여로 재분류되지 않도록 시장성 있는 조건과 기록이 필요합니다.",
        "할부매매 세금 인식은 개인 상황에 따라 달라집니다."
      ],
      advisorQuestions: [
        "Applicable Federal Rate 이상 이자율과 payment schedule을 어떻게 잡을지?",
        "deed of trust 또는 promissory note를 등기할지?",
        "부모 사망 시 남은 note가 상속재산에서 어떻게 처리되는지?"
      ],
      inputs
    }),
    createScenario({
      id: "reverse-mortgage",
      title: "리버스 모기지로 생활비 보조",
      category: "대출",
      monthlyCashFlow: inputs.monthlyRetirementIncome + reverseDraw - baselineCosts,
      liquidity: reverseAvailable,
      estateValue: Math.max(0, currentHomeEquity - reverseAvailable) + inputs.estimatedOtherAssets,
      taxDrag: 0,
      sonKeepsHome: false,
      complexity: 7,
      oneTimeCost: inputs.reverseMortgageFees,
      highlights: [
        "집을 팔지 않고도 주택 equity를 생활비로 전환할 수 있습니다.",
        "월 지급, line of credit 등 구조를 비교할 수 있습니다.",
        "대출 수령액은 일반적으로 소득세 과세소득이 아닙니다."
      ],
      cautions: [
        "대출 잔액과 이자가 쌓여 아들이 집을 유지하기 어려워질 수 있습니다.",
        "세금, 보험, 관리 의무를 지키지 않으면 default 위험이 있습니다.",
        "상속 목표가 강하면 마지막 선택지로 검토하는 편이 안전합니다."
      ],
      advisorQuestions: [
        "HECM counselor 상담 결과와 실제 principal limit는?",
        "아들이 사망 후 상환 또는 refinance를 감당할 수 있는지?",
        "배우자/동거 가족 보호 조항이 필요한지?"
      ],
      inputs
    }),
    createScenario({
      id: "living-trust",
      title: "Revocable Living Trust로 보유",
      category: "상속/관리",
      monthlyCashFlow: inputs.monthlyRetirementIncome + inputs.sonMonthlyContribution - baselineCosts,
      liquidity: Math.max(0, inputs.sonMonthlyContribution * inputs.emergencyReserveMonths - inputs.trustSetupCost),
      estateValue: currentHomeEquity + inputs.estimatedOtherAssets - inputs.trustSetupCost,
      taxDrag: taxableEstate > 0 ? taxableEstate * 0.4 : 0,
      sonKeepsHome: true,
      complexity: 4,
      oneTimeCost: inputs.trustSetupCost,
      highlights: [
        "소유권 승계, 무능력 시 관리 권한, probate 회피를 정리하는 데 유용합니다.",
        "집을 보유하면서 아들이 이어받는 계획을 문서화할 수 있습니다.",
        `현재 가정상 probate 비용 노출은 약 ${roundCurrency(probateEstimate)}로 추정됩니다.`
      ],
      cautions: [
        "Revocable trust 자체가 양도소득세나 재산세를 자동으로 줄여주지는 않습니다.",
        "집 title 이전, beneficiary, successor trustee 지정까지 완료해야 효과가 있습니다.",
        "Prop 19, step-up basis, 메디캘 회수 이슈는 별도 검토가 필요합니다."
      ],
      advisorQuestions: [
        "trust에 집을 넣어도 기존 mortgage 조항에 문제가 없는지?",
        "아들에게 outright 분배할지, 조건부 분배할지?",
        "advance health care directive와 durable power of attorney도 같이 정비할지?"
      ],
      inputs
    })
  ];

  return {
    inputs,
    sale,
    baselineCosts,
    currentHomeEquity,
    probateEstimate,
    taxableEstate,
    sonBankPayment,
    familyNotePayment,
    scenarios: scenarios.sort((a, b) => b.score - a.score)
  };
}

export function buildRecommendation(result) {
  const best = result.scenarios[0];
  const cashPositive = result.scenarios.filter((scenario) => scenario.monthlyShortfall === 0);
  const sonFriendly = result.scenarios.filter((scenario) => scenario.sonKeepsHome);
  const leastTaxDrag = [...result.scenarios].sort((a, b) => a.taxDrag - b.taxDrag)[0];

  return {
    headline: best,
    cashPositiveCount: cashPositive.length,
    sonFriendlyCount: sonFriendly.length,
    leastTaxDrag,
    nextSteps: [
      "오렌지카운티 부동산 변호사에게 trust, life estate, lease-back, 가족 간 매매 문서화를 문의하세요.",
      "CPA에게 주택 원가, 수리비 영수증, 주 거주 요건, 양도소득세와 캘리포니아 세금을 검토받으세요.",
      "아들이 lender pre-approval을 받아 실제 매입 가능 금액과 월 부담을 확인하세요.",
      "장기요양, 메디캘, 가족 돌봄 기대치를 포함한 생활비 예산을 별도 표로 확정하세요."
    ]
  };
}

export function roundCurrency(value) {
  return Math.round(Number(value) || 0);
}
