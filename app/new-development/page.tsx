import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { AssetPresetBar } from '../../components/AssetPresetBar';
import { AssetHubSearch } from '../../components/AssetHubSearch';
import { AreaBoard } from '../../components/AreaBoard';
import { projectCatalog } from '../../lib/wave4.mjs';

export const metadata = pageMeta(
  TITLES.newDevelopment,
  'Custom new builds, subdivisions, and condo developments with PRIME, including Crown Homes in London and Landings in Port Stanley.',
  '/new-development',
);

export default function NewHomesPage() {
  const projects = projectCatalog().filter((project): project is NonNullable<typeof project> => Boolean(project));
  return (
    <PlatformLanding
      image="/images/areas/area-london.jpg"
      imageAlt="Downtown London streetscape photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Custom builds, subdivisions, and condo developments."
      lede="More than an agent or a traditional brokerage. Buy a new build, or bring a subdivision or condo development to market, with specialists for custom homes and new communities."
      actions={[
        { href: '#vip-access', label: 'Request VIP project access' },
        { href: '#project-cards', label: 'See current projects', secondary: true },
      ]}
      valueHref="/home-valuation/?type=residential&area=London"
      path="/new-development/"
      crumb="New development"
      heroClassName="is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search new homes and projects"
          lede="Start with a city or project, then open the map or request VIP access for current plans and pricing."
          mapHref="/listings/?view=map&city=London"
          hidden={{ city: 'London', transaction: 'sale' }}
          placeholder="Search a project, city, or MLS..."
        />
      )}
      proof="VIP access to current floor plans, pricing, and availability, directly from our team."
      points={[
        { title: 'Custom new builds', body: 'Start with how you want to live. Compare design, setting, and timing with a specialist before you commit to a home.' },
        { title: 'Subdivisions', body: 'New communities are explained as places to buy into, or to sell within, with the current details checked before you make plans.' },
        { title: 'Condo developments', body: 'Townhomes and condos are compared on layout, storage, and everyday use, for buyers and for owners preparing to sell.' },
      ]}
    >
      <AssetPresetBar
        label="New development searches"
        links={[
          { href: '#vip-access', label: 'VIP project access' },
          { href: '/new-development/sunningdale-court/', label: 'Sunningdale Court' },
          { href: '/new-development/landings-port-stanley/', label: 'Landings Port Stanley' },
        ]}
      />
      <section className="project-card-grid" id="project-cards" aria-labelledby="project-cards-heading">
        <h2 id="project-cards-heading">Current projects</h2>
        <div>
          {projects.map(project => (
            <article key={project.slug} className="project-card">
              {project.slug === 'sunningdale-court' ? <span id="crown-sunningdale" hidden /> : null}
              {project.slug === 'landings-port-stanley' ? <span id="landings-port-stanley" hidden /> : null}
              <img src={project.image} alt={project.alt} />
              <p className="status-chip">{project.status}</p>
              <h3><Link href={'/new-development/' + project.slug + '/'}>{project.name}</Link></h3>
              <p>{project.place} · {project.builder}</p>
              <p>{project.summary}</p>
              <p><Link className="button" href={'/new-development/' + project.slug + '/'}>Open project</Link></p>
            </article>
          ))}
        </div>
      </section>
      <AreaBoard board={{ city: 'London', type: 'residential' }} />
      <section className="platform-project" id="vip-access">
        <div className="eyebrow">VIP project access</div>
        <h2>Request VIP project access.</h2>
        <p>Register below for current floor plans, pricing, and availability directly from our team.</p>
        <SpecialistInquiry sourcePage="/new-development/" assetClass="new_development" area="London" heading="Request VIP project access" showAgreement submitLabel="Request VIP project access" />
      </section>
      <p className="fine-print">Prices, available homes, and completion dates can change. Contact PRIME for the current details of a specific home or lot before making plans.</p>
    </PlatformLanding>
  );
}
