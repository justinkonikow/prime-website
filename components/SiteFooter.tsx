import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <strong>PRIME Real Estate Brokerage</strong>
          <p><a href="tel:+15194739992">519 473 9992</a><br /><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
          <p className="fine">An inquiry on this website asks for a conversation. <a href="https://infoguide.reco.on.ca/">Read the RECO Information Guide</a>.</p>
        </div>
        <div>
          <strong>Explore</strong>
          <p><Link href="/listings">Listings</Link><br /><Link href="/communities">Communities</Link><br /><Link href="/sold">Member sold search</Link><br /><Link href="/blog">Articles</Link></p>
        </div>
        <div>
          <strong>Areas</strong>
          <p>
            <Link href="/areas/byron/">Byron</Link><br />
            <Link href="/areas/lake-huron-waterfront/">Lake Huron shore</Link><br />
            <Link href="/areas/huron-county-farms/">Huron County farms</Link><br />
            <Link href="/areas/grand-bend-homes/">Grand Bend</Link><br />
            <Link href="/areas/bayfield-homes/">Bayfield</Link><br />
            <Link href="/areas/south-huron-farms/">Exeter and South Huron farms</Link><br />
            <Link href="/areas/london-commercial/">London commercial</Link><br />
            <Link href="/areas/goderich-waterfront/">Goderich waterfront</Link>
          </p>
        </div>
        <div>
          <strong>Brokerage</strong>
          <p><Link href="/agents">Team</Link><br /><Link href="/about">About</Link><br /><Link href="/join">Join PRIME</Link><br /><Link href="/privacy">Privacy notice</Link></p>
        </div>
      </div>
      <p className="fine wrap">Where listing information is shown, it is courtesy of the listing brokerage and is deemed reliable but not guaranteed. Public pages do not publish the sold feed. Member sold search is a separate signed-in service.</p>
      <div className="footer-base">
        <span>primebrokerage.ca</span>
        <span>© {new Date().getFullYear()} PRIME Real Estate Brokerage</span>
      </div>
    </footer>
  );
}
