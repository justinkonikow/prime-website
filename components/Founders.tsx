import { agentBySlug } from '../lib/roster.mjs';

export function Founders() {
  const founders = agentBySlug('justin-konikow');
  if (!founders) return null;
  return (
    <section className="founders" aria-labelledby="founders-heading">
      <h2 id="founders-heading">Founders</h2>
      <img src={founders.photo} alt={founders.name} />
      <p>{founders.name}</p>
      <p>{founders.title}</p>
    </section>
  );
}
