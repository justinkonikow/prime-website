import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <strong>PRIME Real Estate Brokerage</strong>
          <p>More than a brokerage, a real estate platform.</p>
          <p>302-200 Villagewalk Boulevard, London, ON N5X 0A6</p>
          <p><a href="tel:+15194739992">519 473 9992</a><br /><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
          <p className="fine">An inquiry on this website asks for a conversation. <a href="https://infoguide.reco.on.ca/">Read the RECO Information Guide</a>.</p>
        </div>
        <div>
          <strong>Explore</strong>
          <p><Link href="/listings">Listings</Link><br /><Link href="/communities">Communities</Link><br /><Link href="/sold">Member sold search</Link><br /><Link href="/blog">Articles</Link></p>
        </div>
        <div>
          <strong>Popular areas</strong>
          <p>More areas are listed under <Link href="/communities">communities</Link>.</p>
          <p>
            <Link href="/london/byron/">Byron</Link><br />
            <Link href="/waterfront/">Waterfront</Link><br />
            <Link href="/grand-bend/residential/">Grand Bend</Link><br />
            <Link href="/bayfield/residential/">Bayfield</Link><br />
            <Link href="/london/commercial/">London commercial</Link><br />
            <Link href="/goderich/waterfront/">Goderich waterfront</Link>
          </p>
        </div>
        <div>
          <strong>Brokerage</strong>
          <p><Link href="/our-team/">Team</Link><br /><Link href="/about">About</Link><br /><Link href="/join">Join PRIME</Link><br /><Link href="/privacy">Privacy notice (draft)</Link><br /><Link href="/vow-terms/">Terms of use (draft)</Link></p>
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
