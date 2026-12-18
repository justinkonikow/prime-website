import Link from 'next/link';

export default function NotFound() {
  return (
    <main>
      <header className="page-hero">
        <div className="wrap">
          <p className="eyebrow">404</p>
          <h1>That page is not on this site.</h1>
          <hr className="rule" />
          <p className="lede">Try the <Link href="/">home page</Link>, the <Link href="/our-team/">team</Link>, or <Link href="/contact">contact</Link>.</p>
        </div>
      </header>
    </main>
  );
}
