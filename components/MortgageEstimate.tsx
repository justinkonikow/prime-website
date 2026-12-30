'use client';

import { useMemo, useState } from 'react';
import { minimumDownPercent, monthlyHousingCost, ontarioLandTransferTax } from '../lib/mortgage.mjs';

function money(value: number) {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function MortgageEstimate({
  price,
  taxAnnual = 0,
  condoFee = 0,
}: {
  price: number;
  taxAnnual?: number | null;
  condoFee?: number | null;
}) {
  const [down, setDown] = useState('20');
  const [mode, setMode] = useState<'percent' | 'amount'>('percent');
  const [rate, setRate] = useState('4.75');
  const [years, setYears] = useState('25');
  const estimate = useMemo(() => monthlyHousingCost({
    price,
    down,
    mode,
    rate,
    years,
    taxAnnual: taxAnnual || 0,
    condoFee: condoFee || 0,
  }), [price, down, mode, rate, years, taxAnnual, condoFee]);
  const minimum = minimumDownPercent(price);
  const landTransferTax = ontarioLandTransferTax(price);

  return (
    <section className="mortgage-estimate" id="mortgage" aria-labelledby="mortgage-estimate-heading" data-mortgage="true">
      <h2 id="mortgage-estimate-heading">Mortgage</h2>
      <p>Asking price {money(price)}</p>
      <div className="mortgage-presets" role="group" aria-label="Down payment presets">
        {['5', '10', '20'].map(value => (
          <button type="button" key={value} aria-pressed={mode === 'percent' && down === value} onClick={() => { setMode('percent'); setDown(value); }}>{value}% down</button>
        ))}
      </div>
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
      {estimate ? (
        <dl className="mortgage-breakdown">
          <div><dt>Principal and interest</dt><dd>{money(Math.round(estimate.principalAndInterest))}</dd></div>
          <div><dt>Property tax</dt><dd>{money(Math.round(estimate.monthlyTax))}</dd></div>
          <div><dt>Condo fee</dt><dd>{money(Math.round(estimate.monthlyFee))}</dd></div>
          <div><dt>CMHC insurance</dt><dd>{estimate.premium ? money(Math.round(estimate.premium)) + ' added to the mortgage' : 'Not required at this down payment'}</dd></div>
          <div><dt>Ontario land transfer tax</dt><dd>{estimate.landTransferTax == null ? 'Not available' : money(Math.round(estimate.landTransferTax))}</dd></div>
        </dl>
      ) : (
        <p role="status">
          {minimum == null
            ? 'Enter a down payment that meets the Canadian minimum, plus a rate and amortization, to see an estimate.'
            : 'This price needs at least ' + minimum.toFixed(1) + '% down. Ontario land transfer tax is ' + (landTransferTax == null ? 'not available' : money(Math.round(landTransferTax))) + '.'}
        </p>
      )}
      <p className="mortgage-payment">{estimate == null ? 'Estimate unavailable.' : money(Math.round(estimate.total)) + ' per month'}</p>
      <p>Estimate only, not mortgage advice. Monthly total includes principal and interest, property tax, and condo fees. CMHC mortgage default insurance is added to the mortgage when the down payment is under 20%.</p>
    </section>
  );
}
