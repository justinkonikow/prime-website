export function TopBarSearch() {
  return (
    <form className="topbar-search" action="/listings/" method="get">
      <label className="sr-only" htmlFor="topbar-search">Ask PRIME to search for you</label>
      <input id="topbar-search" name="q" placeholder="Ask PRIME to search for you" maxLength={80} />
      <button type="submit">Search</button>
      <a className="topbar-phone" href="tel:+15194739992">519 473 9992</a>
    </form>
  );
}
