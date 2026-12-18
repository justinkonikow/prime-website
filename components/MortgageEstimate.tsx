'use client';

import { useMemo, useState } from 'react';
import { canadianMonthlyPayment, mortgagePrincipal } from '../lib/mortgage.mjs';

function money(value: number) {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function MortgageEstimate({ price }: { price: number }) {
  const [down, setDown] = useState('20');
  const [mode, setMode] = useState<'percent' | 'amount'>('percent');
  const [rate, setRate] = useState('4.75');
  const [years, setYears] = useState('25');
  const payment = useMemo(() => {
    const principal = mortgagePrincipal(price, down, mode);
    if (principal == null) return null;
    return canadianMonthlyPayment(principal, rate, years);
  }, [price, down, mode, rate, years]);

  return (
    <section className="mortgage-estimate" aria-labelledby="mortgage-estimate-heading">
      <h2 id="mortgage-estimate-heading">Monthly payment estimate</h2>
      <p>Asking price {money(price)}</p>
      <label>Down payment
        <span className="mortgage-down">
          <input aria-label="Down payment" inputMode="decimal" value={down} onChange={event => setDown(event.target.value)} />
          <select aria-label="Down payment unit" value={mode} onChange={event => setMode(event.target.value === 'amount' ? 'amount' : 'percent')}>
            <option value="percent">%</option>
            <option value="amount">$</option>
          </select>
        </span>
      </label>
      <label>Interest rate (%)
        <input aria-label="Interest rate" inputMode="decimal" value={rate} onChange={event => setRate(event.target.value)} />
      </label>
      <label>Amortization
        <select aria-label="Amortization" value={years} onChange={event => setYears(event.target.value)}>
          <option value="25">25 years</option>
          <option value="30">30 years</option>
        </select>
      </label>
      <p className="mortgage-payment">{payment == null ? 'Enter a down payment, rate, and amortization to see an estimate.' : money(payment) + ' per month'}</p>
      <p>Estimate only, not mortgage advice. Taxes, condo fees, and mortgage insurance are not included.</p>
    </section>
  );
}
