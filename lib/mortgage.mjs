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
