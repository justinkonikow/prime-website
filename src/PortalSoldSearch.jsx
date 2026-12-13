import React from 'react';
import {requestSoldSearch} from './sold-search-request.mjs';
import {watchSoldResultLifetime} from './sold-result-lifetime.mjs';

const money = value => typeof value === 'number' && Number.isFinite(value) && value > 0
  ? new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0}).format(value) : 'Not reported';
const reported = value => value === null || value === undefined || value === '' ? 'Not reported' : value;

export default function PortalSoldSearch({ onSessionExpired, memberCase = null }) {
  const [city,setCity] = React.useState(memberCase?.cities?.[0] || '');
  const [query,setQuery] = React.useState(null);
  const [filters,setFilters] = React.useState({soldFrom:'',soldTo:'',propertyType:'',minSoldPrice:'',maxSoldPrice:'',minBeds:'',maxBeds:''});
  const [result,setResult] = React.useState(null);
  const [error,setError] = React.useState('');
  const [retry,setRetry] = React.useState(null);
  const [loading,setLoading] = React.useState(false);
  const [selected,setSelected] = React.useState(null);
  const [view,setView] = React.useState('table');
  const detail = React.useRef(null);
  const lastButton = React.useRef(null);
  const requestId = React.useRef(0);
  React.useEffect(() => {
    if (selected) detail.current?.focus();
    else lastButton.current?.focus();
  },[selected]);
  React.useEffect(() => () => {requestId.current++;},[]);
  React.useEffect(() => {
    if (!result) return;
    return watchSoldResultLifetime(() => {
      setResult(null);setSelected(null);
      setError('These results have expired. Search again for current reported information.');
    });
  },[result]);
  async function search(event,page=1,searchCity=city,searchFilters=filters) {
    event?.preventDefault();
    if(event?.currentTarget) {
      const submitted=new FormData(event.currentTarget);
      searchCity=String(submitted.get('soldCity')||'');
      searchFilters={soldFrom:String(submitted.get('soldFrom')||''),soldTo:String(submitted.get('soldTo')||''),propertyType:String(submitted.get('soldPropertyType')||''),...Object.fromEntries(['minSoldPrice','maxSoldPrice','minBeds','maxBeds'].map(key=>[key,String(submitted.get(key)||'')]))};
      setFilters(searchFilters);
    }
    const value = searchCity.trim();
    if (!value) return;
    const current=++requestId.current;
    setLoading(true);setError('');setRetry(null);setResult(null);setSelected(null);
    let mayRetry=true;
    try {
      const params=new URLSearchParams({city:value,page:String(page),limit:'24'});
      for (const [key,value] of Object.entries(searchFilters)) if (value) params.set(key,value);
      if (memberCase) params.set('caseId',memberCase.caseId);
      const {response,data}=await requestSoldSearch((memberCase?'/api/member/sold?':'/api/portal/sold?')+params);
      if (current!==requestId.current) return;
      if (!response.ok) {
        mayRetry=response.status>=500;
        // A removed/expired Member case must refresh the assignment list too.
        if (response.status===401 || (memberCase && response.status===403)) await onSessionExpired();
        throw Error(data.error || 'Sold search is unavailable. Please retry.');
      }
      if (!Array.isArray(data.listings) || data.listings.some(item=>!item || typeof item.id!=='string'))
        throw Error('Sold search returned an invalid response. Please retry.');
      setQuery({city:value,page,filters:{...searchFilters}});setResult(data);
    } catch(e) {if(current===requestId.current){
      setError(e.message || 'Sold search is unavailable. Please retry.');
      if(mayRetry)setRetry({city:value,page,filters:{...searchFilters}});
    }}
    finally {if(current===requestId.current)setLoading(false);}
  }
  function chooseRecentDays(days) {
    const end=new Date();
    const start=new Date(end.getFullYear(),end.getMonth(),end.getDate());
    start.setDate(start.getDate()-(days-1));
    const date=value=>`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
    setFilters(current=>({...current,soldFrom:date(start),soldTo:date(end)}));
  }
  return <section className="portal-sold" aria-labelledby="sold-search-title">
    <h2 id="sold-search-title">Find reported sales</h2>
    

    <form onSubmit={search}><fieldset className="sold-quick-dates"><legend>Choose a sold-date range</legend><div>{[30,90,365].map(days=><button key={days} type="button" className="secondary" disabled={loading} onClick={()=>chooseRecentDays(days)}>Last {days===365?'year':days+' days'}</button>)}</div></fieldset><label>City or municipality{memberCase ? <select name="soldCity" required aria-describedby="sold-municipality-help" value={city} onChange={e=>setCity(e.target.value)}>{memberCase.cities.map(value=><option key={value}>{value}</option>)}</select> : <input name="soldCity" required maxLength={100} aria-describedby="sold-municipality-help" placeholder="For example, London or South Huron" value={city} onChange={e=>setCity(e.target.value)}/>}</label><div className="filter-grid"><label>Sold from (optional)<input name="soldFrom" type="date" min="2003-01-01" value={filters.soldFrom} onInput={e=>{const value=e.currentTarget.value;setFilters(v=>({...v,soldFrom:value}));}} onChange={e=>setFilters(v=>({...v,soldFrom:e.target.value}))}/></label><label>Sold through (optional)<input name="soldTo" type="date" min={filters.soldFrom||'2003-01-01'} value={filters.soldTo} onInput={e=>{const value=e.currentTarget.value;setFilters(v=>({...v,soldTo:value}));}} onChange={e=>setFilters(v=>({...v,soldTo:e.target.value}))}/></label><label>Property category<select name="soldPropertyType" value={filters.propertyType} onChange={e=>setFilters(v=>({...v,propertyType:e.target.value}))}><option value="">All permitted categories</option><option value="Residential Freehold">Residential freehold</option><option value="Residential Condo & Other">Residential condo & other</option></select></label>{[['minSoldPrice','Minimum sold price',1,1000000000],['maxSoldPrice','Maximum sold price',1,1000000000],['minBeds','Minimum bedrooms',0,20],['maxBeds','Maximum bedrooms',0,20]].map(([key,label,min,max])=><label key={key}>{label}<input name={key} type="number" inputMode="numeric" min={min} max={max} step="1" placeholder="Any" value={filters[key]} onChange={e=>setFilters(v=>({...v,[key]:e.target.value}))}/></label>)}</div><button disabled={loading}>{loading?'Searching…':'Search sold properties'}</button><button type="button" className="secondary" disabled={loading} onClick={()=>setFilters({soldFrom:'',soldTo:'',propertyType:'',minSoldPrice:'',maxSoldPrice:'',minBeds:'',maxBeds:''})}>Clear filters</button></form>
    <p id="sold-municipality-help">The feed may use a municipality rather than a community name. Grand Bend and Exeter searches stay within their exact communities. Use sold dates and property category to narrow a large result set; each inquiry remains limited to 100 listings. The current feed provides a rolling two-year sold-history window. Older archive history is not enabled. Coverage varies by market; choosing an earlier date does not add older records.</p>
    <p className="notice">{memberCase ? 'For your assigned residential consumer-service case only. No general, commercial, AI or redistribution use. Information is deemed reliable but is not guaranteed accurate by PROPTX. Each search displays at most 100 reported listings.' : <>For consumers with a bona fide interest in buying, selling or leasing real estate. No commercial or other use is permitted. Information is deemed reliable but is not guaranteed accurate by PROPTX. Each search displays at most 100 reported listings.</>}</p>
    <p className="sold-data-note">© PropTx. All rights reserved.</p>
    <p className="sold-data-note">Coverage varies. Missing sold prices are shown as not reported.</p>
    {error && <p role="alert" className="notice">{error}</p>}
    {error && retry && !loading && <button type="button" className="secondary" onClick={()=>search(null,retry.page,retry.city,retry.filters)}>Retry search on page {retry.page}</button>}
    {loading && <p role="status">Looking for reported sales…</p>}
    {result && <>
      <p className="notice">These results expire after 15 minutes. Search again to check for source changes.</p>
      <p>Applied filters: {query.filters.soldFrom || 'earliest available'} through {query.filters.soldTo || 'latest available'} · {query.filters.propertyType || 'all permitted categories'} · Sold price: {query.filters.minSoldPrice?money(Number(query.filters.minSoldPrice)):'any minimum'} to {query.filters.maxSoldPrice?money(Number(query.filters.maxSoldPrice)):'any maximum'} · Bedrooms: {query.filters.minBeds!==''?query.filters.minBeds:'any minimum'} to {query.filters.maxBeds!==''?query.filters.maxBeds:'any maximum'}.</p>
      <div className="sold-results-heading">
        <h3>Reported sales in {query.city}</h3>
        {Number.isSafeInteger(result.matchingCount) && result.matchingCount>=0 && <p className="sold-matching-count"><strong>{result.matchingCount.toLocaleString('en-CA')} feed matches</strong> for these filters. Up to 100 listings can be displayed per inquiry. Some records may be withheld by display checks; this is not a count of every sale in the market.</p>}
        <p role="status">{result.listings.length ? `Showing records ${(query.page-1)*24+1}–${(query.page-1)*24+result.listings.length} · Page ${query.page}` : `No displayable sold records were returned for ${query.city}. This does not establish that no sales occurred.`}</p>
        <p>{result.hasNext ? 'More matches are available. Use Next page to continue.' : query.page*24>=100 ? 'You have reached the 100-listing display limit for this inquiry. This is not a count of all local sales.' : 'No further page was returned by the connected feed.'} The number shown is this page’s records, not the total number of sales in the market.</p>
      </div>
      {!result.listings.length&&<p>Try a wider sold-date range or clear the category filter, then search again. Your approved search area stays the same.</p>}
      {[0,1].map(position=><React.Fragment key={position}>
        {position===1 && result.listings.length>0 && <>
          <div className="sold-view-controls" role="group" aria-label="Results layout">
            <button type="button" className="secondary" aria-pressed={view==='table'} onClick={()=>setView('table')}>Comparison table</button>
            <button type="button" className="secondary" aria-pressed={view==='cards'} onClick={()=>setView('cards')}>Property cards</button>
          </div>
          {view==='table' ? <div className="sold-table-scroll" role="region" aria-label="Sale comparison table, scroll horizontally for all columns" tabIndex={0}>
            <table className="sold-comparison-table"><caption>Reported sales · newest first · this page only</caption><thead><tr>{['Property / listing brokerage','Sold price','Sold date','Beds','Baths','Days on market','Details'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>{result.listings.map(item=><tr key={item.id}>
                <th scope="row">{item.address || 'Address unavailable for display'}<span>{item.city || query.city}</span><span>Listing brokerage: {reported(item.listOfficeName)}</span></th>
                <td>{money(item.soldPrice)}</td><td>{reported(item.soldDate)}</td><td>{reported(item.beds)}</td><td>{reported(item.baths)}</td><td>{reported(item.daysOnMarket)}</td>
                <td><button type="button" className="secondary" onClick={event=>{lastButton.current=event.currentTarget;setSelected(item);}}>View details<span className="sr-only"> for {item.address || item.id}</span></button></td>
              </tr>)}</tbody>
            </table>
          </div> : <div className="portal-sold-grid">{result.listings.map(item=><article key={item.id} className="portal-sold-card">
            <h3>{item.address || 'Address unavailable for display'}</h3><p>{item.city || query.city}</p>
            <p><strong>Sold price: {money(item.soldPrice)}</strong></p><p>Sold date: {reported(item.soldDate)}</p>
            <p>{reported(item.beds)} beds · {reported(item.baths)} baths · {reported(item.daysOnMarket)} days on market</p>
            <p>Listing brokerage: {reported(item.listOfficeName)}</p>
            <button type="button" className="secondary" onClick={event=>{lastButton.current=event.currentTarget;setSelected(item);}}>View sale details<span className="sr-only"> for {item.address || item.id}</span></button>
          </article>)}</div>}
        </>}
        <nav className="sold-pagination" aria-label={position===0?'Sold results pages, top':'Sold results pages, bottom'}>
          <button type="button" className="secondary" disabled={loading||query.page===1} onClick={()=>search(null,query.page-1,query.city,query.filters)}>Previous page</button>
          <span>Page {query.page} · up to 24 records per page</span>
          <button type="button" disabled={loading||result.hasNext!==true} onClick={()=>search(null,query.page+1,query.city,query.filters)}>Next page →</button>
        </nav>
      </React.Fragment>)}
    </>}
    {selected && <section className="notice portal-sale-detail" aria-labelledby="sale-detail-title" tabIndex={-1} ref={detail}>
      <h3 id="sale-detail-title">Sale details: {selected.address || 'Address unavailable for display'}</h3>
      <dl>{[
        ['Sold price',money(selected.soldPrice)],['Reported list price',money(selected.listPrice)],['Sold date',reported(selected.soldDate)],
        ['Days on market',reported(selected.daysOnMarket)],['Bedrooms',reported(selected.beds)],['Bathrooms',reported(selected.baths)],
        ['Sold-to-list ratio',selected.soldToListPercent===null || selected.soldToListPercent===undefined?'Not reported':selected.soldToListPercent+'%'],
        ['Property category',reported(selected.propertyType)],['Listing brokerage',reported(selected.listOfficeName)],['Listing agent',reported(selected.listAgentName)],['Listing reference',selected.id],
      ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <p>Historical listing information is supplied by the listing brokerage. Ask PRIME to help interpret the reported data. No price history or valuation is inferred from a missing field.</p>
      <button className="secondary" onClick={()=>setSelected(null)}>Back to sold results</button>
    </section>}
  </section>;
}
