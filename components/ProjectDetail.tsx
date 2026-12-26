import Link from 'next/link';
import { SpecialistInquiry } from './SpecialistInquiry';
import { Wave4Hero } from './Wave4Hero';

export function ProjectDetail({
  project,
}: {
  project: {
    slug: string;
    name: string;
    place: string;
    builder: string;
    status: string;
    image: string;
    alt: string;
    summary: string;
  };
}) {
  return (
    <main className="project-detail">
      <Wave4Hero
        image={project.image}
        imageAlt={project.alt}
        kicker={project.place + ' · ' + project.builder}
        title={project.name}
        lede={project.summary}
        primaryHref="#vip-access"
        primaryLabel="Register for VIP access"
        secondaryHref="/new-development/"
        secondaryLabel="See current projects"
      />
      <div className="page">
        <nav className="wave4-breadcrumb" aria-label="Breadcrumb">
          <Link href="/new-development/">New development</Link>
          <span aria-hidden="true"> / </span>
          <span>{project.name}</span>
        </nav>
        <p className="status-chip">{project.status}</p>
        <section className="project-gallery" aria-labelledby="project-gallery-heading">
          <h2 id="project-gallery-heading">Gallery</h2>
          <div className="project-gallery-grid">
            <img src={project.image} alt={project.alt} />
            <img src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />
            <img src="/images/areas/area-grand-bend.jpg" alt="Grand Bend pier at sunset photographed by PRIME Media" />
          </div>
        </section>
        <section className="project-plans">
          <h2>Floor plans and incentives</h2>
          <p>Floor plans, current incentives, and available homes change. Register for VIP access and a PRIME specialist will send the current package for {project.name}.</p>
          <ul>
            <li>Ask for the current floor plans and lot or suite list.</li>
            <li>Confirm deposits, occupancy timing, and what is included.</li>
            <li>Compare this project with nearby resale homes before you decide.</li>
          </ul>
        </section>
        <section className="project-vip" id="vip-access">
          <SpecialistInquiry
            sourcePage={'/new-development/' + project.slug + '/'}
            assetClass="new_development"
            area={project.place}
            heading="Register for VIP access"
            showAgreement
            submitLabel="Register for VIP access"
          />
        </section>
      </div>
    </main>
  );
}
