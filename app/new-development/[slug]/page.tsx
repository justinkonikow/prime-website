import { notFound } from 'next/navigation';
import { pageMeta } from '../../../components/seo';
import { ProjectDetail } from '../../../components/ProjectDetail';
import { projectPages } from '../../../lib/seo-catalog.mjs';
import { projectBySlug } from '../../../lib/wave4.mjs';

export const dynamicParams = false;

export function generateStaticParams() {
  return projectPages().map(page => ({ slug: page.segments[1] }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projectBySlug(slug);
  if (!project) return {};
  return pageMeta(project.name + ' | PRIME Real Estate', project.summary, '/new-development/' + slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projectBySlug(slug);
  if (!project) notFound();
  return <ProjectDetail project={project} />;
}
