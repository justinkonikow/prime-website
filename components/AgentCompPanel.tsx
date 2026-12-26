import Link from 'next/link';
import { agentCompResult, appendAgentLog } from '../lib/agent-comp.mjs';
import { VowError } from '../lib/vow-client.mjs';
import { formatCad } from '../lib/sold-search.mjs';
import { NoBulkCopy } from './NoBulkCopy';

type Query = Record<string, string | undefined>;
type Agent = { email: string; admin?: boolean; licensed?: boolean; purpose?: string; board?: string; acknowledged?: boolean };

type CompRow = {
  id: string;
  address: string | null;
  city: string | null;
  propertyType: string | null;
  beds: number | null;
  baths: number | null;
  soldDate: string | null;
  soldPrice: number | null;
  listOfficeName: string | null;
};

export function AgentCompResults({
  city,
  focus,
  result,
}: {
  city: string;
  focus: CompRow | null | undefined;
  result: { listings: Array<CompRow | null | undefined>; displayableCount: number; inquiryCap?: number } | null;
}) {
  return (
    <>
      {focus ? (
        <article className="agent-comp-detail" data-listing-card="true">
          <h3>{focus.address || 'Address withheld'}</h3>
          <p>{[focus.city, focus.propertyType, focus.soldDate, formatCad(focus.soldPrice)].filter(Boolean).join(' · ')}</p>
          <p>Listing brokerage: {focus.listOfficeName}</p>
        </article>
      ) : null}
      {result ? (
        <NoBulkCopy>
          <p>These results stay on this screen. Download, export, and bulk copy are not available.</p>
          <table className="agent-comp-table">
            <thead>
              <tr>
                <th>Address</th>
                <th>City</th>
                <th>Type</th>
                <th>Beds</th>
                <th>Baths</th>
                <th>Sold</th>
                <th>Price</th>
                <th>Brokerage</th>
              </tr>
            </thead>
            <tbody>
              {result.listings.filter((row): row is CompRow => Boolean(row && row.id)).map(row => (
                <tr key={row.id} data-listing-card="true">
                  <td><Link href={'/sold/?city=' + encodeURIComponent(city) + '&focus=' + encodeURIComponent(row.id)}>{row.address || 'Address withheld'}</Link></td>
                  <td>{row.city}</td>
                  <td>{row.propertyType}</td>
                  <td>{row.beds ?? ''}</td>
                  <td>{row.baths ?? ''}</td>
                  <td>{row.soldDate}</td>
                  <td>{formatCad(row.soldPrice)}</td>
                  <td>{row.listOfficeName}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p data-listing-count="true">{result.displayableCount} residential {result.displayableCount === 1 ? 'sale' : 'sales'} in this search. One search returns at most {result.inquiryCap}.</p>
        </NoBulkCopy>
      ) : null}
    </>
  );
}

export async function AgentCompPanel({ agent, query }: { agent: Agent | null; query: Query }) {
  if (!agent) {
    return (
      <section className="agent-comp" aria-labelledby="agent-comp-heading">
        <h2 id="agent-comp-heading">PRIME Agent Sold Search</h2>
        <p>Enter your @primebrokerage.ca email and we&apos;ll send a one-time sign-in link. Check your inbox or spam folder; the link stays active for 30 minutes.</p>
        {query.agent === 'sent' ? <p role="status">If that work email is on the licensed list, a one-time sign-in link is on its way. Check your inbox or spam folder. The link stays active for 30 minutes.</p> : null}
        {query.agentError ? <p role="alert">{query.agentError}</p> : null}
        <form action="/api/agent-comp/link" method="post" className="agent-comp-signin">
          <label>Work email <input name="email" type="email" autoComplete="username" required maxLength={120} /></label>
          <button type="submit">Email me a sign-in link</button>
        </form>
      </section>
    );
  }

  if (agent.acknowledged !== true) {
    return (
      <section className="agent-comp" aria-labelledby="agent-comp-heading">
        <h2 id="agent-comp-heading">Licensed agent sold comps</h2>
        <p>Signed in as {agent.email}. Accept this before any sold search.</p>
        <form action="/api/agent-comp/acknowledge" method="post" className="agent-comp-signin">
          <label className="check"><input name="ack" type="checkbox" value="yes" required /><span>I am a licensed PRIME broker or salesperson. I will use this residential sold search only to provide residential brokerage services to a consumer. I will not export, download, copy in bulk, share this information, or put it into an AI system. This sign-in is not a consumer account.</span></label>
          <button type="submit">Accept and continue</button>
        </form>
      </section>
    );
  }

  const city = String(query.city || '').trim();
  let result = null;
  let message = '';
  if (city) {
    try {
      const found = await agentCompResult(query, agent);
      result = found.result;
      await appendAgentLog({ who: agent.email, action: 'search', query, env: process.env });
      if (query.focus && result.displayable.some(row => row && row.id === query.focus)) {
        await appendAgentLog({ who: agent.email, action: 'view', query, viewId: query.focus, env: process.env });
      }
    } catch (error) {
      message = error instanceof VowError ? error.message : 'Sold search is unavailable.';
    }
  }
  const focus = result && query.focus ? result.displayable.find(row => row && row.id === query.focus) : null;

  return (
    <section className="agent-comp" aria-labelledby="agent-comp-heading">
      <h2 id="agent-comp-heading">Licensed agent sold comps</h2>
      <p>Signed in as {agent.email}. Residential sales only, on the TRREB VOW. {result ? result.disclaimer : 'TRREB VOW. Signed-in use only. Listing information is courtesy of the listing brokerage and is deemed reliable but not guaranteed.'}</p>
      <form action="/api/agent-comp/logout" method="post"><button type="submit">Sign out of agent comps</button></form>
      {agent.admin ? <p><Link href="/sold/agents/">Add or remove a licensed agent</Link></p> : null}
      <form className="agent-comp-form" method="get">
        <label>Area <input name="city" defaultValue={city} maxLength={100} required /></label>
        <label>Type
          <select name="propertyType" defaultValue={query.propertyType || ''}>
            <option value="">Residential</option>
            <option value="Residential">Residential</option>
            <option value="Residential Freehold">Residential Freehold</option>
            <option value="Residential Condo &amp; Other">Residential Condo &amp; Other</option>
          </select>
        </label>
        <label>Min beds <input name="minBeds" inputMode="numeric" defaultValue={query.minBeds || ''} /></label>
        <label>Min baths <input name="minBaths" inputMode="numeric" defaultValue={query.minBaths || ''} /></label>
        <label>Max baths <input name="maxBaths" inputMode="numeric" defaultValue={query.maxBaths || ''} /></label>
        <label>Sold dates
          <select name="preset" defaultValue={query.preset || '90'}>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 365 days</option>
            <option value="custom">Custom range</option>
          </select>
        </label>
        <label>From <input name="soldFrom" type="date" defaultValue={query.soldFrom || ''} /></label>
        <label>To <input name="soldTo" type="date" defaultValue={query.soldTo || ''} /></label>
        <label>Min price <input name="minPrice" inputMode="numeric" defaultValue={query.minPrice || ''} /></label>
        <label>Max price <input name="maxPrice" inputMode="numeric" defaultValue={query.maxPrice || ''} /></label>
        <button type="submit">Search residential sales</button>
      </form>
      {message ? <p role="alert">{message}</p> : null}
      <AgentCompResults city={city} focus={focus} result={result} />
    </section>
  );
}
