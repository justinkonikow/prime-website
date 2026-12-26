export function SellerMediaShowcase() {
  return (
    <>
      <section className="seller-proof-strip" aria-label="Why sellers choose PRIME">
        <article>
          <strong>Pricing from the property</strong>
          <p>A local specialist reviews the home, the comparable sales, and what is competing with it now.</p>
        </article>
        <article>
          <strong>In-house media</strong>
          <p>Photography, aerials, and film are produced for the property, then used in the launch.</p>
        </article>
        <article>
          <strong>One specialist through closing</strong>
          <p>Showings, offers, and closing stay with the person who priced and presented the home.</p>
        </article>
      </section>
      <section className="seller-media-showcase" aria-labelledby="seller-media-heading">
        <div className="eyebrow">PRIME Media and Marketing</div>
        <h2 id="seller-media-heading">A launch built to be seen.</h2>
        <p>Sellers hire PRIME for the presentation as well as the negotiation. The media plan is fitted to the home, the land, or the building, then carried into the places buyers actually look.</p>
        <div className="seller-media-grid">
          <article>
            <img src="/images/areas/sellers-hero.jpg" alt="Architectural home photographed by PRIME Media" />
            <h3>Cinematic film</h3>
            <p>In-house film shows how the home lives, from the approach through the rooms a buyer will remember.</p>
          </article>
          <article>
            <img src="/images/homepage/asset-farms.jpg" alt="Aerial view of rural acreage photographed by PRIME Media" />
            <h3>Aerial photography</h3>
            <p>Aerials place the property in its setting, whether that is a city lot, a shoreline, or acreage.</p>
          </article>
          <article>
            <img src="/images/homepage/asset-luxury.jpg" alt="Estate home at twilight photographed by PRIME Media" />
            <h3>Targeted digital reach</h3>
            <p>The launch is aimed at the buyers for that asset class, with the photography and the story kept consistent.</p>
          </article>
        </div>
        <ol className="seller-process-grid">
          <li>
            <span>1</span>
            <h3>Valuation</h3>
            <p>Start with the property and a pricing conversation with a local specialist.</p>
          </li>
          <li>
            <span>2</span>
            <h3>Prepare and present</h3>
            <p>Photography, aerials, and film are made for the home before it is offered.</p>
          </li>
          <li>
            <span>3</span>
            <h3>Launch and show</h3>
            <p>The listing goes to market with a plan for the buyers who fit the property.</p>
          </li>
          <li>
            <span>4</span>
            <h3>Offers and closing</h3>
            <p>The same specialist stays with the negotiation through closing.</p>
          </li>
        </ol>
      </section>
    </>
  );
}
