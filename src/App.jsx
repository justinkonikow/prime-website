import {submitInquiry} from './inquiry-request.mjs';
import {requestConsumer as api} from './consumer-request.mjs';
import COMMUNITIES from '../lib/communities.json';
import MemberWorkspace from './MemberWorkspace.jsx';
import PortalSoldSearch from './PortalSoldSearch.jsx';
import {confirmPortalSignOut} from './portal-signout.mjs';
import { pageMetadata, countyGuideMarkup } from '../lib/page-metadata.mjs';
import { normalizeSearchPage, MAX_SEARCH_PAGE } from "../lib/search-params.mjs";
import { COUNTY_SCOPES } from "../lib/geography.mjs";
const PATHS = {
  home: "/",
  listings: "/listings",
  developments: "/new-development",
  atlas: "/communities",
  brief: "/market-insights",
  playbook: "/sellers",
  vow: "/account",
  member: "/member-workspace",
  agents: "/our-team",
  about: "/join-prime",
  valuation: "/home-valuation",
  magazine: "/prime-life",
  contact: "/contact-us",
  blog: "/blog",
  privacy: "/prime-privacy-policy",
};
function routeUrl(route, id, params, anchor) {
  let p =
    route === "agent"
      ? "/agents/" + encodeURIComponent(id)
      : route === "detail"
        ? "/listing/" + encodeURIComponent(id)
        : route === "atlas-c"
          ? "/communities/" + encodeURIComponent(id)
          : PATHS[route] || "/";
  const q = new URLSearchParams(
    Object.entries(params || {}).filter(
      ([, v]) => v !== null && v !== undefined && v !== "",
    ),
  );
  return p + (q.size ? "?" + q : "") + (anchor ? "#" + anchor : "");
}
function readRoute() {
  let p;
  try { p = decodeURIComponent(location.pathname).replace(/\/$/, "") || "/"; }
  catch { return { route: "not-found", id: undefined, params: {} }; }
  const legacy = {
    "/what-is-my-home-worth": "valuation",
    "/find-my-dream-home": "listings",
    "/help-me-relocate": "contact",
    "/all-residential": "listings",
    "/idx-map-search": "vow",
    "/commercial/commercial-lease": "listings",
    "/financing": "contact",
    "/connect-with-us-to-find-the-right-agent": "agents",
    "/schedule-your-investment-strategy-appointment": "contact",
    "/residential": "listings",
    "/commercial": "listings",
    "/farms": "listings",
    "/land": "listings",
    "/investing": "listings",
    "/find-an-agent": "agents",
    "/our-agents": "agents",
    "/buyers": "listings",
    "/sellers": "playbook",
    "/contact-us": "contact",
  };
  const route =
    Object.entries(PATHS).find(([, value]) => value === p)?.[0] ||
    legacy[p] ||
    (SITE_ROUTES.agents.includes(p)
      ? "agent"
      : SITE_ROUTES.articles.includes(p)
        ? "blog"
        : p.startsWith("/listing/")
          ? "detail"
          : SITE_ROUTES.communities.includes(p)
            ? "atlas-c"
            : "not-found");
  let params = Object.fromEntries(new URLSearchParams(location.search));
  if (p === "/residential" || p === "/all-residential") params.asset = "residential";
  if (p === "/commercial" || p === "/commercial/commercial-lease")
    params.asset = "commercial";
  if (p === "/commercial/commercial-lease") params.transaction = "lease";
  if (p === "/farms" || p === "/land") params.asset = "farm";
  params.contactTopic = ({"/help-me-relocate": "relocation", "/financing": "financing", "/schedule-your-investment-strategy-appointment": "investment"})[p] || "";
  return { route, id: p.split("/")[2], params };
}
function usePublicSearch(params) {
  const [result, setResult] = React.useState({
    listings: [],
    loading: true,
    error: null,
    count: null,
  });
  const key = JSON.stringify(params);
  React.useEffect(() => {
    const controller = new AbortController();
    setResult((v) => ({ ...v, loading: true, error: null }));
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          "/api/listings?" + new URLSearchParams(params),
          { signal: controller.signal },
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        const listings = data.value.map(mapIdx);
        window.__primeAmpreCache = {
          ...window.__primeAmpreCache,
          ...Object.fromEntries(listings.map((l) => [l.id, l])),
        };
        setResult({ ...data, listings, loading: false, error: null });
        fetchIdxPhotos(
          listings.map((l) => l.listingKey),
          1,
        )
          .then((photos) => {
            if (controller.signal.aborted) return;
            const hydrated = listings.map((l) => ({
              ...l,
              img: photos[l.listingKey]?.[0]?.url || l.img,
            }));
            window.__primeAmpreCache = {
              ...window.__primeAmpreCache,
              ...Object.fromEntries(hydrated.map((l) => [l.id, l])),
            };
            setResult((v) => ({ ...v, listings: hydrated }));
          })
          .catch(() => {});
      } catch (e) {
        if (e.name !== "AbortError")
          setResult({
            listings: [],
            loading: false,
            error: e.message,
            count: null,
          });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key]);
  return result;
}
function ProductionListings({ go, params = {} }) {
  const [filters, setFilters] = React.useState({
    ...params,
    page: normalizeSearchPage(params.page),
  });
  const [more, setMore] = React.useState(false);
  const result = usePublicSearch(filters);
  const update = (key, value) =>
    setFilters((v) => ({ ...v, [key]: value, page: 1 }));
  React.useEffect(() => {
    const href = routeUrl("listings", null, filters);
    history.replaceState(null, "", href);
  }, [JSON.stringify(filters)]);
  return (
    <>
      <ProtoNav route="listings" go={go} />
      <MLSDisclosureBanner />
      <main className="page">
        <div className="eyebrow">Live property search</div>
        <h1>Find your place in Southwestern Ontario.</h1>
        <p>
          Search available listings by address, city or postal code.
        </p>
        <div className="search-line">
          <label className="grow">
            Search properties
            <input
              aria-label="Search listings"
              value={filters.q || ""}
              onChange={(e) => update("q", e.target.value)}
              placeholder="Address, city or postal code"
            />
          </label>
          <label>
            Sort results
            <select aria-label="Sort results" value={filters.sort || "updated"} onChange={(e) => update("sort", e.target.value)}>
              <option value="updated">Recently updated</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </label>
          <button onClick={() => setMore((v) => !v)}>
            {more ? "Hide filters" : "More filters"}
          </button>
          <button className="secondary" onClick={() => setFilters({ page: 1 })}>
            Clear filters
          </button>
        </div>
        <div className="chips">
          {[
            ["All", "All properties"],
            ["residential", "Residential"],
            ["commercial", "Commercial"],
            ["farm", "Farm & land"],
            ["recreational", "Recreational"],
          ].map(([key, label]) => (
            <button
              className={(filters.asset || "All") === key ? "" : "secondary"}
              aria-pressed={(filters.asset || "All") === key}
              key={key}
              onClick={() => update("asset", key)}
            >
              {label}
            </button>
          ))}
        </div>
        {more && (
          <div className="filter-grid">
            {[
              ["minPrice", "Minimum price"],
              ["maxPrice", "Maximum price"],
              ["beds", "Minimum bedrooms"],
              ["baths", "Minimum bathrooms"],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type="number"
                  min="0"
                  aria-label={label}
                  value={filters[key] || ""}
                  onChange={(e) => update(key, e.target.value)}
                />
              </label>
            ))}
            <label>
              City / municipality / county
              <select
                aria-label="City / municipality / county"
                value={filters.city || "All"}
                onChange={(e) => update("city", e.target.value)}
              >
                {Array.from(new Set([
                  "All",
                  "London",
                  "Grand Bend",
                  "Bayfield",
                  "Exeter",
                  "Ilderton",
                  "Lucan",
                  "Ailsa Craig",
                  "Sarnia",
                  "St. Thomas",
                  "Chatham-Kent",
                  "Woodstock",
                  "Tillsonburg",
                  ...Object.keys(COUNTY_SCOPES),
                  ...(filters.city ? [filters.city] : []),
                ])).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Sale or lease
              <select
                aria-label="Sale or lease"
                value={filters.transaction || "sale"}
                onChange={(e) => update("transaction", e.target.value)}
              >
                <option value="sale">For sale</option>
                <option value="lease">For lease</option>
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={
                  filters.primeOnly === true || filters.primeOnly === "true"
                }
                onChange={(e) => update("primeOnly", e.target.checked)}
              />
              PRIME listings only
            </label>
          </div>
        )}
        <section className="notice search-assistance" aria-labelledby="search-help-title">
          <div>
            <div className="eyebrow">A search with a next step</div>
            <h2 id="search-help-title">Let PRIME help narrow your search.</h2>
            <p>Share your criteria and ask our team about suitable properties. Your current filters will be included in your request.</p>
          </div>
          <button onClick={() => window.openContactModal({
            subject: "Help finding a property",
            intent: filters.transaction === "lease" ? "rent" : "buy",
            asset: ["residential", "commercial", "farm", "land", "recreational"].includes(filters.asset) ? filters.asset : "residential",
            city: filters.city && filters.city !== "All" ? filters.city : "",
            message: "Please help me find a property. My current search criteria:\n" + [
              ["Location / MLS / address", filters.q], ["Area", filters.city],
              ["Category", filters.asset], ["Sale or lease", filters.transaction || "sale"],
              ["Minimum price", filters.minPrice], ["Maximum price", filters.maxPrice],
              ["Minimum bedrooms", filters.beds], ["Minimum bathrooms", filters.baths],
              ["PRIME listings only", filters.primeOnly === true || filters.primeOnly === "true" ? "Yes" : ""],
            ].filter(([, value]) => value && value !== "All").map(([label, value]) => label + ": " + String(value).slice(0, 160)).join("\n"),
          })}>Help me find a property</button>
        </section>
        {result.loading ? (
          <p role="status">Loading listings…</p>
        ) : result.error ? (
          <div role="alert" className="notice">
            {result.error}{" "}
            <button
              onClick={() => setFilters((v) => ({ ...v, retry: Date.now() }))}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <p role="status">
              {result.count !== null
                ? `${result.count.toLocaleString()} provider matches · `
                : ""}
              {result.listings.length} active properties on page {filters.page}.
              {result.municipality &&
                ` Searching ${result.municipality}, including surrounding communities.`}
            </p>
            <p>Each search displays up to 100 listings. Narrow your location, price or property filters to find more matches.</p>
            {!result.listings.length ? (
              <div className="notice">
                <h2>{result.count === 0 ? "No matching properties." : "No matching properties on this page."}</h2>
                <p>{result.count === 0 ? "Try another location or broaden your filters." : "Some provider matches may no longer be available for display. Try another page or narrow your search."}</p>
                <button onClick={() => setFilters({ page: 1 })}>
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="listing-grid">
                  {result.listings.map((l) => (
                    <a
                      href={routeUrl("detail", l.id)}
                      className="property-card"
                      key={l.id}
                      onClick={(e) => {
                        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        go("detail", l.id);
                      }}
                    >
                      <ListingPhoto
                        src={l.img}
                        alt={l.addr}
                        style={{
                          width: "100%",
                          height: 230,
                          objectFit: "cover",
                        }}
                      />
                      <div className="card-body">
                        <strong className="price">
                          {l.price == null ? "Price not provided" : new Intl.NumberFormat("en-CA", {
                            style: "currency",
                            currency: "CAD",
                            maximumFractionDigits: 0,
                          }).format(l.price)}
                        </strong>
                        <h2>{l.addr}</h2>
                        <p>{l.city}</p>
                        <p>
                          {l.beds ?? "—"} bedrooms · {l.baths ?? "—"} bathrooms
                          {l.sqft
                            ? ` · ${l.sqft.toLocaleString()} sq. ft.`
                            : ""}
                        </p>
                        <small>
                          MLS® {l.mlsNumber} · Listing courtesy of{" "}
                          {l.listOfficeName || "the listing brokerage"}
                        </small>
                      </div>
                    </a>
                  ))}
                </div>
              </>
            )}
                <div className="pagination">
                  <button
                    disabled={Number(filters.page) <= 1}
                    onClick={() => {
                      setFilters((v) => ({ ...v, page: Number(v.page) - 1 }));
                      window.scrollTo(0, 0);
                    }}
                  >
                    Previous page
                  </button>
                  <span>Page {filters.page}</span>
                  <button
                    disabled={
                      Number(filters.page) >= MAX_SEARCH_PAGE || (result.count !== null
                        ? Number(filters.page) * 24 >= result.count
                        : result.listings.length < 24)
                    }
                    onClick={() => {
                      setFilters((v) => ({ ...v, page: Number(v.page) + 1 }));
                      window.scrollTo(0, 0);
                    }}
                  >
                    Next page
                  </button>
                </div>
          </>
        )}
        <div className="notice">
          <h2>Need alerts or a saved search?</h2>
          <p>
            Choose your criteria and sign up for property updates in PRIME’s existing portal.
            Alert setup takes place there.
          </p>
          <a
            className="button"
            href="https://primebrokerage.idxbroker.com/idx/search/emailupdatesignup"
          >
            Ask PRIME to watch a search
          </a>
        </div>
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function ProductionDetail({ id, go }) {
  const [state, setState] = React.useState({
    listing: null,
    loading: true,
    error: null,
  });
  const [attempt, retry] = React.useReducer(value => value + 1, 0);
  React.useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState({listing: null, loading: true, error: null});
    const timer = setTimeout(() => {
      if (!active) return;
      active = false;
      controller.abort();
      setState({listing: null, loading: false, error: 'Property details took too long to load. Please try again.'});
    }, 30000);
    async function load() {
      try {
        const res = await fetch("/api/listing/" + encodeURIComponent(id), {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        let l = mapIdx(data.value);
        const photos = await fetchIdxPhotos([l.listingKey], 30, {signal: controller.signal}).catch(
          () => ({}),
        );
        l = {
          ...l,
          img: photos[l.listingKey]?.[0]?.url,
          gallery: photos[l.listingKey] || [],
        };
        if (active)
          setState({ listing: l, loading: false, error: null });
      } catch (e) {
        if (active)
          setState({ listing: null, loading: false, error: e.message || "Property details are unavailable." });
      } finally { clearTimeout(timer); }
    }
    load();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [id, attempt]);
  const l = state.listing;
  return (
    <>
      <ProtoNav route="listings" go={go} />
      <MLSDisclosureBanner />
      <main className="page">
        {state.loading ? (
          <p role="status">Loading property details…</p>
        ) : state.error ? (
          <div role="alert" className="notice">
            <h1>Property unavailable</h1>
            <p>{state.error}</p>
            <button onClick={retry}>Retry property details</button>
            <button onClick={() => go("listings")}>
              Browse active listings
            </button>
          </div>
        ) : (
          <>
            <div className="eyebrow">MLS® {l.mlsNumber}</div>
            <h1>{l.addr}</h1>
            <p>{l.city}</p>
            <div className="chips" aria-label="Property inquiries">
              <button onClick={() => window.openContactModal({ kind: "showing", listing: l })}>Request a showing</button>
              <button className="secondary" onClick={() => window.openContactModal({ kind: "info", listing: l })}>Ask about this property</button>
            </div>
            <PhotoGallery listing={l} />
            <div className="detail-columns">
              <section>
                <h2 className="price">
                  {l.price == null ? "Price not provided" : new Intl.NumberFormat("en-CA", {
                    style: "currency",
                    currency: "CAD",
                    maximumFractionDigits: 0,
                  }).format(l.price)}
                  {l.raw.TransactionType === "For Lease" ? " / lease" : ""}
                </h2>
                <div className="facts">
                  {[
                    ["Bedrooms", l.beds ?? "Not provided"],
                    ["Bathrooms", l.baths ?? "Not provided"],
                    ["Property type", l.propertyType],
                    ["Square feet", l.sqft || "Not provided"],
                    ["Year built", l.yearBuilt || "Not provided"],
                    ["Lot", l.lot || "Not provided"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <small>{label}</small>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                {l.raw.PublicRemarks && (
                  <p className="remarks">{l.raw.PublicRemarks}</p>
                )}
                <p>
                  Listing courtesy of {l.listOfficeName}.{" "}
                  {l.listAgentName && `Listing agent: ${l.listAgentName}.`}
                </p>
                {l.price > 0 && l.raw.TransactionType !== "For Lease" && (
                  <MortgageCalculator listing={l} />
                )}{" "}
                <div className="notice">
                  <h2>Property location</h2>
                  {l.lat && l.lng ? (
                    <a
                      href={
                        "https://www.google.com/maps/search/?api=1&query=" +
                        encodeURIComponent(l.lat + "," + l.lng)
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      View supplied location on Google Maps
                    </a>
                  ) : (
                    <>
                      <p>
                        The feed does not supply confirmed map coordinates for
                        this property.
                      </p>
                      <a
                        href={
                          "https://www.google.com/maps/search/?api=1&query=" +
                          encodeURIComponent(l.addr + ", " + l.city)
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        Search this address on Google Maps
                      </a>
                    </>
                  )}
                </div>
              </section>
              <aside className="notice">
                <h2>Talk to a PRIME agent</h2>
                <p>Ask about this property or arrange a showing.</p>
                <button
                  onClick={() =>
                    window.openContactModal({ kind: "showing", listing: l })
                  }
                >
                  Request a showing
                </button>
                <button
                  className="secondary"
                  onClick={() =>
                    window.openContactModal({ kind: "info", listing: l })
                  }
                >
                  Ask a question
                </button>
                <a href="tel:+15194739992">519 473 9992</a>
                <a href="mailto:info@primebrokerage.ca">
                  info@primebrokerage.ca
                </a>
                <button className="secondary" onClick={() => window.print()}>
                  Print property details
                </button>
                <button
                  className="secondary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(location.href);
                      window.toast("Property link copied.");
                    } catch {
                      window.toast(
                        "Copy the property address from your browser.",
                      );
                    }
                  }}
                >
                  Copy property link
                </button>
              </aside>
            </div>
          </>
        )}
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function PhotoGallery({ listing: l }) {
  const [selected, setSelected] = React.useState(0);
  const photos = l.gallery?.length
    ? l.gallery
    : l.img
      ? [{ url: l.img, alt: l.addr }]
      : [];
  return (
    <section className="gallery" aria-label="Property photos">
      <ListingPhoto
        src={photos[selected]?.url}
        alt={photos[selected]?.alt || l.addr}
        style={{
          width: "100%",
          height: "min(60vw,560px)",
          minHeight: 240,
          objectFit: "cover",
        }}
        label="Property photo unavailable"
      />
      {photos.length > 1 && (
        <div className="gallery-controls">
          <button
            aria-label="Previous photo"
            onClick={() =>
              setSelected((v) => (v - 1 + photos.length) % photos.length)
            }
          >
            ←
          </button>
          <span role="status">
            Photo {selected + 1} of {photos.length}
          </span>
          <button
            aria-label="Next photo"
            onClick={() => setSelected((v) => (v + 1) % photos.length)}
          >
            →
          </button>
        </div>
      )}
    </section>
  );
}
function MortgageCalculator({ listing: l }) {
  const [rate, setRate] = React.useState(5);
  const [down, setDown] = React.useState(20);
  const [years, setYears] = React.useState(25);
  const principal = l.price * (1 - down / 100);
  const monthlyRate = Math.pow(1 + rate / 200, 1 / 6) - 1;
  const n = years * 12;
  const payment =
    monthlyRate === 0
      ? principal / n
      : (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -n));
  return (
    <section className="notice">
      <h2>Explore your monthly payment</h2>
      <p>
        Illustrative mortgage estimate. Enter your lender’s rate. Mortgage
        insurance, fees, and other ownership costs are excluded.
      </p>
      <div className="filter-grid">
        <label>
          Interest rate (%)
          <input
            type="number"
            aria-label="Interest rate (%)"
            min="0"
            max="30"
            step="0.1"
            value={rate}
            onChange={(e) =>
              setRate(Math.min(30, Math.max(0, +e.target.value)))
            }
          />
        </label>
        <label>
          Down payment (%)
          <input
            type="number"
            aria-label="Down payment (%)"
            min="0"
            max="100"
            value={down}
            onChange={(e) =>
              setDown(Math.min(100, Math.max(0, +e.target.value)))
            }
          />
        </label>
        <label>
          Amortization (years)
          <select
            aria-label="Amortization (years)"
            value={years}
            onChange={(e) => setYears(+e.target.value)}
          >
            {[10, 15, 20, 25, 30].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="price" role="status">
        {l.price == null ? "Price not provided" : new Intl.NumberFormat("en-CA", {
          style: "currency",
          currency: "CAD",
          maximumFractionDigits: 0,
        }).format(payment)}{" "}
        / month
      </p>
      {l.taxAnnual > 0 && (
        <p>
          Reported property tax: ${l.taxAnnual.toLocaleString()} per year,
          additional.
        </p>
      )}
    </section>
  );
}
function SellerPage({ go }) {
  return (
    <>
      <ProtoNav route="playbook" go={go} />
      <main className="page">
        <div className="eyebrow">Sell with PRIME</div>
        <h1>Start with a clear plan for your property.</h1>
        <p>
          Get a valuation, a marketing strategy, and guidance from a local PRIME
          agent.
        </p>
        <div className="filter-grid">
          {[
            [
              "01",
              "Understand the market",
              "Your agent reviews comparable properties and your home’s condition.",
            ],
            [
              "02",
              "Build the presentation",
              "Prepare photography, video, positioning, and a launch plan suited to your property.",
            ],
            [
              "03",
              "Manage the sale",
              "Get guidance through showings, negotiations, and closing.",
            ],
          ].map(([number, title, body]) => (
            <section className="notice" key={number}>
              <div className="eyebrow">{number}</div>
              <h2>{title}</h2>
              <p>{body}</p>
            </section>
          ))}
        </div>
        <button onClick={() => go("valuation")}>
          Request a home valuation
        </button>
        <button
          className="secondary"
          onClick={() =>
            window.openContactModal({
              kind: "seller",
              subject: "Selling my property",
            })
          }
        >
          Talk to a selling agent
        </button>
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function ValuationRequest({ go }) {
  const [address, setAddress] = React.useState("");
  return (
    <>
      <ProtoNav route="valuation" go={go} />
      <main className="page narrow">
        <div className="eyebrow">Home valuation</div>
        <h1>What could your property sell for?</h1>
        <p>
          A PRIME agent will review your property and local comparables. Your
          address alone cannot produce a reliable appraisal.
        </p>
        <label>
          Property address
          <input
            aria-label="Property address"
            autoComplete="street-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street address, city and postal code"
          />
        </label>
        <button
          disabled={address.trim().length < 5}
          onClick={() =>
            window.openContactModal({
              kind: "walkthrough",
              subject: "Valuation request: " + address,
              propertyAddress: address,
            })
          }
        >
          Request my valuation
        </button>
        <p>
          Prefer to speak directly?{" "}
          <a href="tel:+15194739992">Call 519 473 9992.</a>
        </p>
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function AccountPortal({ go }) {
  const [status, setStatus] = React.useState(null);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [signOutPending,setSignOutPending] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [accountMode,setAccountMode] = React.useState("signin");
  const [showPassword,setShowPassword] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");
  const [login, setLogin] = React.useState({email:"",password:""});
  const [termsReview, setTermsReview] = React.useState(null);
  const [token, setToken] = React.useState(() => {
    const value = new URLSearchParams(location.hash.slice(1)).get("verify");
    return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
  });
  const [form, setForm] = React.useState({name:"",email:"",termsAccepted:false,privacyAccepted:false,bonaFideInterest:false,relationshipAcknowledged:false,portalServiceAcknowledged:false,termsReceipt:""});
  const statusRequestVersion = React.useRef(0);
  async function refresh() {
    const version = ++statusRequestVersion.current;
    try {
      const next = await api("status");
      if (version === statusRequestVersion.current) setStatus(next);
    } catch (error) {
      if (version === statusRequestVersion.current) throw error;
    }
  }
  React.useEffect(() => {
    const receiveLink = () => {
      if (!location.hash.startsWith("#verify=")) return;
      const value = new URLSearchParams(location.hash.slice(1)).get("verify");
      if (value && /^[A-Za-z0-9_-]{43}$/.test(value)) setToken(value);
      else { setToken(null); setError("This verification link is invalid. Request a new email link."); }
      history.replaceState(history.state,"",location.pathname + location.search);
    };
    receiveLink();
    window.addEventListener("hashchange",receiveLink);
    refresh().catch(() => setError("The portal is unavailable. Please retry or contact PRIME."));
    return () => { statusRequestVersion.current++; window.removeEventListener("hashchange",receiveLink); };
  }, []);
  async function act(callback) {
    setBusy(true); setError("");
    try { await callback(); } catch(e) { setError(e.message || "Please retry."); }
    finally { setLogin(v=>({...v,password:""}));setNewPassword("");setBusy(false); }
  }
  async function logout() {
    statusRequestVersion.current++;
    await act(async () => {
      try {
        await confirmPortalSignOut(()=>api('logout',{}),()=>setSignOutPending(true),()=>{
          setStatus(v=>v?{...v,signedIn:false,soldAccess:false}:v);
          setSent(false);setLogin(v=>({...v,password:''}));setSignOutPending(false);
        });
      } catch {
        throw Error('Property information is hidden, but server sign-out could not be confirmed. Retry sign-out before leaving this device.');
      }
    });
  }
  const documents = status?.documents;
  const registrationReady = status?.enabled && documents?.termsUrl && documents?.privacyUrl;
  return <>
    <ProtoNav route="vow" go={go} />
    <main className="page narrow portal-page">
      <div className="eyebrow">Your property search</div>
      <h1>PRIME property portal.</h1>
      <p>Access your account and property information as it becomes available through PRIME.</p>
      <p className="agent-entry">PRIME agent? <a href="/member-workspace">Open agent sold search</a></p>
      {error && <p role="alert" className="notice">{error}</p>}
      {signOutPending && <section className="notice"><p>Property information is hidden while sign-out is confirmed.</p><button disabled={busy} onClick={logout}>{busy?'Signing out…':'Retry sign-out'}</button></section>}
      {!status && !error && <p role="status">Checking portal availability…</p>}
      {!status && error && <button disabled={busy} onClick={()=>act(refresh)}>{busy ? "Connecting…" : "Retry portal connection"}</button>}
      {status && !status.enabled && <section className="notice"><h2>The client portal is being prepared.</h2><p>Client registration and client sold search are not available in this preview yet. Approved PRIME agents can use the separate agent sold search above.</p></section>}
      {status?.enabled && token && !signOutPending && <section className="notice">
        <h2>Verify your email and set your password</h2><p>Your email address is your username. Choose a password with 8–128 characters. Passwords must be renewed within 90 days; renewing here signs out existing sessions. Opening an email preview does not verify your account.</p>
        <form onSubmit={event=>{event.preventDefault();act(async () => { const result=await api("verify",{token,password:newPassword}); if(result.verified!==true) throw Error("Verification could not be confirmed."); setToken(null);setNewPassword("");await refresh(); });}}>
          <label>New password<input name="new-password" type={showPassword?"text":"password"} autoComplete="new-password" required minLength={8} maxLength={128} value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label>
          <button type="button" className="secondary" aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword?"Hide password":"Show password"}</button>
          <button disabled={busy}>{busy ? "Confirming…" : "Verify email and save password"}</button>
        </form>
        <button className="secondary" disabled={busy} onClick={()=>{setToken(null);setAccountMode("recover");}}>Request a new verification link</button>
      </section>}
      {status?.signedIn && !signOutPending && <section className="notice"><h2>You’re signed in.</h2>
        <p>{status.soldAccess ? "Search reported sales using your account’s permitted access below." : "Your email is verified. Sold search remains unavailable until account access and the portal release are confirmed."}</p>
        <button disabled={busy} onClick={logout}>Sign out</button>
      </section>}
      {status?.signedIn && status.soldAccess && !signOutPending && <PortalSoldSearch onSessionExpired={refresh}/>}
      {registrationReady && !status.signedIn && !token && !signOutPending && <section>
        <nav className="account-choices" aria-label="Account options">{[["signin","Sign in"],["create","Create account"],["recover","Forgot password?"]].map(([mode,label])=><button type="button" key={mode} disabled={busy} aria-pressed={accountMode===mode} onClick={()=>{setAccountMode(mode);setError("");setSent(false);setShowPassword(false);setLogin(v=>({...v,password:""}));setNewPassword("");}}>{label}</button>)}</nav>
        {accountMode==="signin" && <><h2>Welcome back</h2>
        <form onSubmit={event=>{event.preventDefault();act(async()=>{await api("login",login);setLogin({...login,password:""});await refresh();});}}>
          <fieldset disabled={busy}><legend>Existing account</legend>
            <label>Sign-in email<input name="username" type="email" autoComplete="username" required maxLength={254} value={login.email} onChange={e=>setLogin({...login,email:e.target.value})}/></label>
            <label>Password<input name="password" type={showPassword?"text":"password"} autoComplete="current-password" required minLength={8} maxLength={128} value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/></label>
            <button type="button" className="secondary" aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword?"Hide password":"Show password"}</button>
            <button>{busy ? "Signing in…" : "Sign in with password"}</button>
          </fieldset>
        </form>
        </>}
        {accountMode!=="signin" && <><h2>{accountMode==="recover"?"Reset your password":"Create your account"}</h2>
        <p>{accountMode==="recover"?"Use your existing account email. Review the required notices below, then request a secure reset link. Your current password stays in place until you set a new one.":"Enter your name and email, review the required notices, then check your inbox to finish setting up your account."}</p>
        {sent && <p role="status" className="notice">Check your inbox for your requested verification link. If you requested one recently, use the most recent email. The link expires after 30 minutes.</p>}
        <form onSubmit={event => {event.preventDefault();act(async () => { const result=await api("register",form); if(result.accepted!==true) throw Error("Your request could not be confirmed."); setSent(true);setTermsReview(null);setForm({...form,termsAccepted:false,termsReceipt:"",relationshipAcknowledged:false,portalServiceAcknowledged:false}); });}}>
          <fieldset disabled={busy}>
            <legend>Account details</legend>
            <label>Your name<input name="name" autoComplete="name" required maxLength={160} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
            <button className="secondary" type="button" onClick={()=>act(async()=>{
              const review=await api("terms",{});
              if(typeof review.text!=="string" || !review.text.trim() || !/^[A-Za-z0-9_-]{43}$/.test(review.receipt||"")) throw Error("The portal terms could not be loaded. Please retry.");
              setTermsReview(review);setForm({...form,termsReceipt:review.receipt,termsAccepted:false});
            })}>Open portal terms</button>
            {termsReview && <section className="notice" aria-labelledby="portal-terms-heading"><h3 id="portal-terms-heading">Portal terms — {termsReview.termsVersion}</h3><div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{termsReview.text}</div></section>}
            <label className="portal-check"><input type="checkbox" required checked={form.bonaFideInterest} onChange={e=>setForm({...form,bonaFideInterest:e.target.checked})}/>I have a bona fide interest in buying, selling or leasing property.</label>
            <label className="portal-check"><input type="checkbox" required disabled={!termsReview} checked={form.termsAccepted} onChange={e=>setForm({...form,termsAccepted:e.target.checked})}/>I have opened, read and accept the portal terms shown above.</label>
            <label className="portal-check"><input type="checkbox" required checked={form.relationshipAcknowledged} onChange={e=>setForm({...form,relationshipAcknowledged:e.target.checked})}/>I acknowledge entering a lawful broker-consumer relationship with PRIME for this portal. This does not create a representation agreement.</label>
            <label className="portal-check"><input type="checkbox" required checked={form.privacyAccepted} onChange={e=>setForm({...form,privacyAccepted:e.target.checked})}/>I have read and acknowledge the <a href={documents.privacyUrl} target="_blank" rel="noopener noreferrer">privacy notice</a>.</label>
            {documents.serviceIntakeRequired && <label className="portal-check"><input type="checkbox" required checked={form.portalServiceAcknowledged} onChange={e=>setForm({...form,portalServiceAcknowledged:e.target.checked})}/>I acknowledge that PRIME uses my verified name and email in Follow Up Boss and its inbox to manage my requested portal account and service. This does not request agent follow-up or subscribe me to marketing.</label>}
            <p>This requests account access only and does not subscribe you to marketing. Please do not provide financial documents or identity numbers.</p>
            <button type="submit">{busy ? "Requesting link…" : accountMode==="recover"?"Email my password reset link":"Email my setup link"}</button>
          </fieldset>
        </form></>}
      </section>}
      {status?.enabled && !status.signedIn && !token && !registrationReady && <p className="notice">Account registration is awaiting the portal documents. Contact PRIME for assistance.</p>}
      <section className="portal-existing"><h2>Existing listing portal</h2>
        <p>Continue browsing and setting up property alerts through PRIME’s existing service.</p>
        <a className="button" href="https://primebrokerage.idxbroker.com/idx/search/emailupdatesignup">Ask PRIME to watch a search</a>
        <a className="button secondary" href="https://primebrokerage.idxbroker.com/idx/search/advanced">Browse property portal</a>
        <button className="secondary" onClick={()=>window.openContactModal({kind:"contact",subject:"Portal and property history assistance"})}>Ask an agent for help</button>
      </section>
    </main><ProtoFooter go={go}/>
  </>;
}
function InsightsPage({ go }) {
  return (
    <>
      <ProtoNav route="brief" go={go} />
      <main className="page">
        <div className="eyebrow">Market insights</div>
        <h1>A local perspective on your next move.</h1>
        <p>
          Read PRIME’s published articles or request a market update for your
          neighbourhood.
        </p>
        <button onClick={() => go("blog")}>Read the PRIME blog</button>
        <button
          className="secondary"
          onClick={() =>
            window.openContactModal({
              kind: "contact",
              subject: "Request a neighbourhood market update",
            })
          }
        >
          Request a market update
        </button>
        <div className="notice">
          <h2>Want to know what is happening on your block?</h2>
          <p>
            We can help you interpret asking prices, recent activity, and
            comparable properties.
          </p>
          <a href="tel:+15194739992">Call 519 473 9992</a>
        </div>
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function NewHomesPage({ go }) {
  const [criteria, setCriteria] = React.useState({ area: '', homeType: '', timing: '' });
  const discussProject = (name, city, homeType) => window.openContactModal({
    kind: 'contact', subject: name + ' inquiry', intent: 'buy', asset: 'residential', city,
    message: 'I would like information about ' + name + '.\nHome type: ' + homeType + '\nPlease help me confirm current options, inclusions and timing.',
  });
  const request = () => window.openContactModal({
    kind: 'contact', subject: 'New home and development inquiry', intent: 'buy', asset: criteria.homeType === 'Building lot' ? 'land' : 'residential', city: criteria.area.trim(),
    message: 'I would like help researching a new home or development.\n' + [
      ['Preferred area', criteria.area.trim()], ['Home type', criteria.homeType], ['Moving timeframe', criteria.timing],
    ].filter(([, value]) => value).map(([label, value]) => label + ': ' + value).join('\n'),
  });
  return <>
    <ProtoNav route="developments" go={go} />
    <main className="page">
      <div className="eyebrow">New homes & developments</div>
      <h1>A new home starts with the right questions.</h1>
      <p>Explore your options in Southwestern Ontario. Tell PRIME where you want to live, the home you have in mind and when you hope to move.</p>
      <nav className="chips" aria-label="Featured developments"><a className="button secondary" href="#crown-sunningdale">Crown Homes · Sunningdale</a><a className="button secondary" href="#landings-port-stanley">Landings · Port Stanley</a></nav>
      <section className="notice" id="crown-sunningdale" aria-labelledby="crown-title">
        <div className="eyebrow">North London · Crown Homes</div>
        <h2 id="crown-title">A home shaped around you at Sunningdale Court.</h2>
        <p>Explore custom-home options with Crown Homes in north London. Sunningdale Court sits south of Sunningdale Road, between Medway Valley and Wonderland Road. Start with the way you want to live, then compare the home design and setting that fit your plans.</p>
        <h3>Make the right comparison</h3>
        <p>Bring your preferred layout, budget and moving timeframe. Ask about current lots, design options, included finishes and the proposed construction schedule for the specific home you are considering.</p>
        <p>Sunningdale Court and Sunningdale Crossing are separate communities. Let us know which one interests you so your questions reach the right project.</p>
        <div className="chips"><button onClick={() => discussProject('Crown Homes at Sunningdale Court', 'London', 'Custom home')}>Ask PRIME about Crown Homes</button><a href="https://crownhomesoflondon.com/sunningdale-court/" target="_blank" rel="noopener noreferrer">Explore Crown’s community information</a></div>
      </section>
      <section className="notice" id="landings-port-stanley" aria-labelledby="landings-title">
        <div className="eyebrow">Port Stanley · Domus Developments</div>
        <h2 id="landings-title">Your next chapter at Landings Port Stanley.</h2>
        <p>The Landings Condos is a Domus Developments community in Port Stanley. Its bungalow townhome designs put everyday living on the main floor, with basement space offering flexibility. Compare the layout, garage and storage with the way you want to use your home.</p>
        <h3>Know what comes with the home</h3>
        <p>Ask for the current plans, included features, condominium fees and maintenance responsibilities for the home you are considering. If you also have a property to sell, we can discuss how the two moves fit together.</p>
        <div className="chips"><button onClick={() => discussProject('Landings Port Stanley', 'Port Stanley', 'Bungalow townhome')}>Ask PRIME about Landings</button><a href="https://www.portlandings.ca/" target="_blank" rel="noopener noreferrer">Explore the Landings community</a></div>
      </section>
      <p>Prices, available homes and completion dates can change. Contact PRIME for the current details of a specific home or lot before making plans.</p>
      <section className="notice" aria-labelledby="new-home-search-title">
        <h2 id="new-home-search-title">Plan your new-home search.</h2>
        <p>Share a few preferences, then add your contact details. PRIME will follow up about your request.</p>
        <div className="filter-grid">
          <label>Preferred area<input maxLength={120} value={criteria.area} placeholder="City, community or development" onChange={e => setCriteria(v => ({...v, area: e.target.value}))} /></label>
          <label>Home type<select value={criteria.homeType} onChange={e => setCriteria(v => ({...v, homeType: e.target.value}))}><option value="">Open to options</option><option>Detached home</option><option>Townhome</option><option>Condominium</option><option>Building lot</option></select></label>
          <label>Moving timeframe<select value={criteria.timing} onChange={e => setCriteria(v => ({...v, timing: e.target.value}))}><option value="">Still exploring</option><option>Within 6 months</option><option>6–12 months</option><option>More than a year</option></select></label>
        </div>
        <button onClick={request}>Discuss my new-home search</button>
        <p>Prefer to talk? <a href="tel:+15194739992">519 473 9992</a> · <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
      </section>
      <section aria-labelledby="new-home-questions"><h2 id="new-home-questions">What to ask before choosing a development</h2>
        <div className="listing-grid">
          {[
            ['The community', 'Which location, services and travel routes fit your daily life? What is proposed nearby, and what still needs to be confirmed?'],
            ['The home and lot', 'Which plans and lots are currently offered? Ask for the dimensions, included features and documents for the specific home you are considering.'],
            ['The total cost', 'What is included in the quoted price? Ask about upgrades, deposits and other charges, and review the written terms with your own advisers.'],
            ['The timing', 'What completion or occupancy date is proposed? Ask which dates are confirmed and how a change would affect your move.'],
          ].map(([title, text]) => <article className="notice" key={title}><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>
      <section className="notice"><h2>Keep your options open.</h2><p>Compare available listings and communities while you research new construction. A listing search is not a complete inventory of every builder or development.</p><div className="chips"><a className="button" href="/listings" onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); go('listings'); } }}>Browse available properties</a><a className="button secondary" href="/communities" onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); go('atlas'); } }}>Explore communities</a></div></section>
      <p>Ask PRIME to confirm the current offering and its role for any particular project. An inquiry does not reserve a property or create a representation agreement.</p>
    </main><ProtoFooter go={go}/>
  </>;
}
const CONTACT_TOPICS = {
  relocation: {
    title: "Plan your move with PRIME.",
    description: "Tell us where you are moving from, which communities you are considering and your timing. We can discuss your property search and next steps.",
    subject: "Relocation assistance", intent: "general", button: "Discuss my relocation",
  },
  financing: {
    title: "Talk through your property plans.",
    description: "Contact PRIME about the property side of your plans. For mortgage terms, qualification or approval, speak directly with your lender or mortgage professional. Please do not send financial documents through this form.",
    subject: "Property planning and financing questions", intent: "general", button: "Ask about my property plans",
  },
  investment: {
    title: "Discuss your investment property goals.",
    description: "Tell us the property type, area and timing you have in mind. This is a request for a conversation; PRIME will follow up to arrange a suitable time.",
    subject: "Investment property appointment request", intent: "invest", button: "Request a conversation",
  },
};
function ContactPage({ go, params = {} }) {
  const topic = CONTACT_TOPICS[params.contactTopic];
  return (
    <>
      <ProtoNav route="contact" go={go} />
      <main className="page narrow">
        <h1>{topic?.title || "Talk to PRIME."}</h1>
        <p>{topic?.description || "Tell us where you’re looking, what you’re selling, or which property caught your eye."}</p>
        <button onClick={() => window.openContactModal({ kind: "contact", ...(topic ? {subject: topic.subject, intent: topic.intent} : {}) })}>
          {topic?.button || "Send an inquiry"}
        </button>
        <p>
          <a href="tel:+15194739992">519 473 9992</a>
        </p>
        <p>
          <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a>
        </p>
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function usePublicHomeFeed() {
  const [retryKey, setRetryKey] = React.useState(0);
  const r = usePublicSearch({ page: 1, retry: retryKey });
  return { ...r, retry: () => setRetryKey(v => v + 1), source: r.loading ? "pending" : r.error ? "error" : "live" };
}

function CommunityDirectory({ go }) {
  return (
    <>
      <ProtoNav route="atlas" go={go} />
      <main className="page">
        <div className="eyebrow">Local experts, broad reach</div>
        <h1>Explore Southwestern Ontario.</h1>
        <p>
          Browse homes and connect with a local agent. Some communities appear
          under their wider municipality in the listing feed.
        </p>
        <div className="listing-grid">
          {COMMUNITIES.map(([id, name]) => (
            <a
              key={id}
              className="notice"
              href={routeUrl("atlas-c", id)}
              onClick={(e) => {
                e.preventDefault();
                go("atlas-c", id);
              }}
            >
              <h2>{name}</h2>
              <p>Explore properties →</p>
            </a>
          ))}
        </div>
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function CommunityPage({ go, id }) {
  const item = COMMUNITIES.find((c) => c[0] === id);
  if (!item) return <CommunityDirectory go={go} />;
  return (
    <>
      <ProtoNav route="atlas" go={go} />
      <main className="page">
        <div className="eyebrow">Your next neighbourhood</div>
        <h1>{item[1]}</h1>
        <p>
          Explore current listings and ask a local PRIME agent about this
          community.
        </p>
        <a
          className="button"
          href={routeUrl("listings", null, { city: item[2] })}
          onClick={(e) => {
            e.preventDefault();
            go("listings", null, { city: item[2] });
          }}
        >
          Browse {item[1]} listings
        </a>
        <button
          className="secondary"
          onClick={() =>
            window.openContactModal({ subject: "Information about " + item[1], city: item[1] })
          }
        >
          Talk to a local agent
        </button>
        <section className="notice" aria-labelledby="community-help-title">
          <h2 id="community-help-title">Planning your next move in {item[1]}?</h2>
          <p>Tell us what you’re looking for, or request a valuation for a property you’re considering selling.</p>
          <button onClick={() => window.openContactModal({
            subject: "Help finding a property in " + item[1],
            city: item[1], intent: "buy",
            message: "I’m looking for a property in " + item[1] + ". Please help me narrow my search.",
          })}>Help me buy in {item[1]}</button>
          <button className="secondary" onClick={() => go("valuation")}>Request a home valuation</button>
        </section>
        {countyGuideMarkup(id) && <div dangerouslySetInnerHTML={{ __html: countyGuideMarkup(id) }} />}
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
// Public documents only; retries are explicit and pending reads are cancelled on navigation.
function usePublicDocument(url, validate) {
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setError(false); setData(null);
    const timer = setTimeout(() => controller.abort(), 15000);
    (async () => {
      try {
        const response = await fetch(url, {signal: controller.signal});
        if (!response.ok) throw new Error('Document unavailable');
        const value = await response.json();
        if (!validate(value)) throw new Error('Document incomplete');
        if (active) setData(value);
      } catch { if (active) setError(true); }
      finally { clearTimeout(timer); }
    })();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [url, validate, attempt]);
  return {data, error, retry: () => setAttempt(value => value + 1)};
}
const validArticles = value => Array.isArray(value) && value.every(post =>
  post && ['slug','title','date','content'].every(key => typeof post[key] === 'string' && post[key].trim()));
const validPrivacy = value => value && typeof value.content === 'string' && value.content.trim().length > 0;
function BlogPage({ go }) {
  const {data: posts, error, retry} = usePublicDocument('/blog.json', validArticles);
  const slug = location.pathname.split("/")[2];
  const post = posts?.find((p) => p.slug === slug);
  return (
    <>
      <ProtoNav route="brief" go={go} />
      <main className="page narrow">
        <div className="eyebrow">PRIME perspectives</div>
        <h1>{post ? post.title : "The PRIME blog"}</h1>
        {post ? (
          <>
            <p className="article-date">{post.archive === false ? "Published " : "From the PRIME archive · Published "}{post.date.slice(0, 10)}</p>
            <article className="blog-article" dangerouslySetInnerHTML={{ __html: post.content }} />
            <section className="notice">
              <h2>Planning your next move?</h2>
              <p>Discuss your property questions and current plans with PRIME.</p>
              <button onClick={() => window.openContactModal({subject: "Property questions after reading: " + post.title, intent: ["buy", "sell", "rent", "invest"].includes(post.intent) ? post.intent : "general"})}>Discuss my next move</button>
            </section>
          </>
        ) : posts ? (
          posts.map((p) => (
            <article className="blog-card" key={p.slug}>
              <h2>
                <a href={"/blog/" + p.slug}>{p.title}</a>
              </h2>
              <small>Published {p.date.slice(0, 10)}</small>
              <p>
                <a href={"/blog/" + p.slug}>Read article →</a>
              </p>
            </article>
          ))
        ) : (
          <div><p role={error ? "alert" : "status"}>
            {error ? "Articles are temporarily unavailable. Please try again." : "Loading articles…"}
          </p>{error && <button onClick={retry}>Retry articles</button>}</div>
        )}
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function PrivacyPage({ go }) {
  const {data: d, error, retry} = usePublicDocument('/privacy.json', validPrivacy);
  return (
    <>
      <ProtoNav go={go} />
      <main className="page narrow">
        <h1>Privacy Policy</h1>
        {d ? (
          <article
            className="blog-article"
            dangerouslySetInnerHTML={{ __html: d.content }}
          />
        ) : (
          <div><p role={error ? "alert" : "status"}>{error ? "Privacy policy is temporarily unavailable. Please try again or contact PRIME for assistance." : "Loading…"}</p>{error && <button onClick={retry}>Retry privacy policy</button>}</div>
        )}
      </main>
      <ProtoFooter go={go} />
    </>
  );
}
function App() {
  const [current, setCurrent] = React.useState(readRoute);
  const go = (route, id, params, anchor) => {
    const url = routeUrl(route, id, params, anchor);
    history.pushState(null, "", url);
    setCurrent(readRoute());
    window.scrollTo(0, 0);
    if (anchor)
      setTimeout(() => document.getElementById(anchor)?.scrollIntoView(), 100);
  };
  React.useEffect(() => {
    const onPop = () => {
      setCurrent(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  React.useEffect(() => {
    const metadata = pageMetadata(location.pathname);
    document.title = metadata?.title || "PRIME Real Estate";
    let description = document.head.querySelector('meta[name="description"]');
    if (!description) { description = document.createElement("meta"); description.name = "description"; document.head.appendChild(description); }
    description.content = metadata?.description || "Contact PRIME Real Estate about your property search.";
    const canonical = document.head.querySelector('link[rel="canonical"]');
    if (canonical) canonical.remove();
    if (metadata) { const link = document.createElement("link"); link.rel = "canonical"; link.href = "https://www.primebrokerage.ca" + metadata.path; document.head.appendChild(link); }
  }, [current.route, current.id]);
  const { route, id, params } = current;
  return (
    <div className="prime-app-shell">
      <a href="#main" className="prime-skip-link">
        Skip to content
      </a>
      {route === "home" && <HomeConsumer go={go} />}{" "}
      {route === "listings" && (
        <ProductionListings
          key={location.pathname + location.search}
          go={go}
          params={params}
        />
      )}{" "}
      {route === "detail" && <ProductionDetail id={id} go={go} />}{" "}
      {(route === "agents" || route === "agent") && (
        <AgentsPage key={id || "roster"} agentSlug={id} go={go} />
      )}{" "}
      {route === "about" && <AboutPage go={go} />}{" "}
      {route === "atlas" && <CommunityDirectory go={go} />}{" "}
      {route === "atlas-c" && <CommunityPage id={id} go={go} />}{" "}
      {route === "playbook" && <SellerPage go={go} />}{" "}
      {route === "valuation" && <ValuationRequest go={go} />}{" "}
      {route === "member" && <><ProtoNav route="member" go={go}/><MemberWorkspace/><ProtoFooter go={go} memberWorkspace/></>}
      {route === "vow" && <AccountPortal go={go} />}{" "}
      {route === "brief" && <InsightsPage go={go} />}{" "}
      {route === "developments" && <NewHomesPage go={go} />}
      {route === "contact" && <ContactPage go={go} params={params} />}{" "}
      {route === "magazine" && <BlogPage go={go} />}{" "}
      {route === "blog" && <BlogPage go={go} />}{" "}
      {route === "privacy" && <PrivacyPage go={go} />}{" "}
      {route === "not-found" && (
        <>
          <ProtoNav go={go} />
          <main className="page">
            <h1>Page not found</h1>
            <p>This address is no longer available.</p>
            <button onClick={() => go("home")}>Return home</button>
          </main>
          <ProtoFooter go={go} />
        </>
      )}
      <ProtoMobileBar go={go} />
      <ContactModal />
      <PrimeToast />
    </div>
  );
}
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
