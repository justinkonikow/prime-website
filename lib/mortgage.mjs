// Canadian fixed mortgages compound semi-annually, not in advance.
export function canadianMonthlyRate(annualRatePercent) {
  const annual = Number(annualRatePercent);
  if (!Number.isFinite(annual) || annual < 0) return null;
  return Math.pow(1 + annual / 100 / 2, 1 / 6) - 1;
}

export function canadianMonthlyPayment(principal, annualRatePercent, years) {
  const amount = Number(principal);
  const termYears = Number(years);
  const monthlyRate = canadianMonthlyRate(annualRatePercent);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(termYears) || termYears <= 0 || monthlyRate == null) return null;
  const payments = Math.round(termYears * 12);
  if (monthlyRate === 0) return amount / payments;
  const growth = Math.pow(1 + monthlyRate, payments);
  return amount * monthlyRate * growth / (growth - 1);
}

export function mortgagePrincipal(price, downPayment, mode = 'percent') {
  const asking = Number(price);
  const down = Number(downPayment);
  if (!Number.isFinite(asking) || asking <= 0 || !Number.isFinite(down) || down < 0) return null;
  const cash = mode === 'amount' ? down : asking * (down / 100);
  const principal = asking - cash;
  return principal > 0 ? principal : null;
}

export function downPaymentPercent(price, downPayment, mode = 'percent') {
  const asking = Number(price);
  const down = Number(downPayment);
  if (!Number.isFinite(asking) || asking <= 0 || !Number.isFinite(down) || down < 0) return null;
  return mode === 'amount' ? (down / asking) * 100 : down;
}

export function minimumDownPercent(price) {
  const asking = Number(price);
  if (!Number.isFinite(asking) || asking <= 0) return null;
  if (asking <= 500000) return 5;
  return ((500000 * 0.05) + (asking - 500000) * 0.10) / asking * 100;
}

export function cmhcPremiumRate(price, downPercent) {
  const asking = Number(price);
  const down = Number(downPercent);
  if (!Number.isFinite(asking) || asking <= 0 || !Number.isFinite(down)) return null;
  if (down >= 20) return 0;
  if (asking > 1500000) return null;
  const minimum = minimumDownPercent(asking);
  if (minimum == null || down + 1e-9 < minimum) return null;
  if (down >= 15) return 0.028;
  if (down >= 10) return 0.031;
  if (down >= 5) return 0.04;
  return null;
}

export function cmhcPremium(price, downPayment, mode = 'percent') {
  const principal = mortgagePrincipal(price, downPayment, mode);
  const percent = downPaymentPercent(price, downPayment, mode);
  const rate = cmhcPremiumRate(price, percent);
  if (principal == null || rate == null) return null;
  return principal * rate;
}

export function ontarioLandTransferTax(price) {
  const value = Number(price);
  if (!Number.isFinite(value) || value <= 0) return null;
  const bands = [[55000, 0.005], [250000, 0.01], [400000, 0.015], [2000000, 0.02], [Infinity, 0.025]];
  let tax = 0;
  let previous = 0;
  for (const [cap, rate] of bands) {
    const slice = Math.min(value, cap) - previous;
    if (slice > 0) tax += slice * rate;
    if (value <= cap) break;
    previous = cap;
  }
  return tax;
}

export function monthlyHousingCost({ price, down, mode = 'percent', rate, years, taxAnnual = 0, condoFee = 0 }) {
  const principal = mortgagePrincipal(price, down, mode);
  const premium = cmhcPremium(price, down, mode);
  if (principal == null || premium == null) return null;
  const insured = principal + premium;
  const payment = canadianMonthlyPayment(insured, rate, years);
  if (payment == null) return null;
  const tax = Number(taxAnnual);
  const fee = Number(condoFee);
  const monthlyTax = Number.isFinite(tax) && tax > 0 ? tax / 12 : 0;
  const monthlyFee = Number.isFinite(fee) && fee > 0 ? fee : 0;
  return {
    principal,
    premium,
    insured,
    principalAndInterest: payment,
    monthlyTax,
    monthlyFee,
    total: payment + monthlyTax + monthlyFee,
    landTransferTax: ontarioLandTransferTax(price),
  };
}
