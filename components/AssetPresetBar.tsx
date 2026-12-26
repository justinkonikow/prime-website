import Link from 'next/link';

export function AssetPresetBar({
  label,
  links,
}: {
  label: string;
  links: { href: string; label: string }[];
}) {
  return (
    <nav className="asset-preset-bar" aria-label={label}>
      {links.map(link => (
        <Link key={link.href + link.label} href={link.href}>{link.label}</Link>
      ))}
    </nav>
  );
}
