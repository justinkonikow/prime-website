import Image from 'next/image';
import { pageMeta } from '../../components/seo';
import { MarketReportForm } from '../../components/MarketReportForm';

export const metadata = pageMeta(
  'Buy, Sell or Wait? The Free Ontario Real Estate Report | PRIME Real Estate Brokerage',
  'A free 1-page report on Ontario real estate, with the Canada-wide picture, in plain words.',
  '/market-report/',
);

const TICKS = [
  'Where rates stand and when they could change',
  'The latest sales and prices for Canada and Ontario',
  'One simple next step for buying, selling or investing',
];

const INSIDE = [
  ['01', 'Canada', 'Where rates stand and what homes are doing across the country.'],
  ['02', 'Ontario', 'How many homes sold, what they sold for, and how many are for sale.'],
  ['03', 'Southwestern Ontario', 'A closer look at local markets in the southwest.'],
  ['04', 'Farms, land and investment', 'The latest on farmland values and rentals.'],
  ['05', 'Your next step', 'One simple step each for buying, selling and investing.'],
];

const FAQS = [
  ['Is it really free?', 'Yes. There is nothing to buy and we don\'t ask for payment.'],
  ['Why ask what I\'m watching?', 'So we can send you news that fits. Everyone gets the big picture. Then you get extra parts on the topics you pick.'],
  ['What else will I get?', 'You will join PRIME Insiders, our email newsletter. Each month it brings a market update, plus listings, events and real estate news. You may also get a couple of short emails in your first week.'],
  ['Will someone call me?', 'No. Signing up won\'t get you a sales call, and we don\'t ask for your phone number. If you want to talk, just reply to any email.'],
  ['Does it tell me what my property is worth?', 'No. The report covers the wider market. Your property can look different. Reply and ask us if you want that answer.'],
  ['Can I leave at any time?', 'Yes. Every email has an unsubscribe link.'],
];

export default function MarketReportPage() {
  return (
    <main className="market-report">
      <section className="mr-hero">
        <div className="mr-wrap mr-hero-grid">
          <div className="mr-hero-copy">
            <p className="mr-eyebrow">Free 1-page report</p>
            <h1><span className="mr-h1-line">Buy, Sell</span> <span>or Wait?</span></h1>
            <p className="mr-name">The Free Ontario Real Estate Report</p>
            <p className="mr-lede">
              <span className="mr-lede-phone">See where the market stands, in plain words.</span>
              <span className="mr-lede-full">See where the market stands in plain words. You get the big picture for Canada and Ontario, plus news on what you care about.</span>
            </p>
            <ul className="mr-ticks">
              {TICKS.map(item => <li key={item}>{item}</li>)}
            </ul>
            <figure className="mr-hero-cover">
              <Image src="/market-report/report-cover.png" width={1200} height={1500} alt="Cover of Buy, Sell or Wait? The Free Ontario Real Estate Report" sizes="(max-width: 640px) 80px, (max-width: 1100px) 280px, 320px" />
            </figure>
          </div>
          <MarketReportForm />
        </div>
      </section>

      <section className="mr-stats">
        <div className="mr-wrap mr-stat-grid">
          <div><b>$780,063</b><span>Average Ontario home price, down 4.5% in a year</span><small>Source: OREA, Nov 2026</small></div>
          <div><b>11,194</b><span>Ontario homes sold, down 7.7% in a year</span><small>Source: OREA, Nov 2026</small></div>
          <div><b>$662,124</b><span>Average home price in Canada, down 2.8% in a year</span><small>Source: CREA, Nov 2026</small></div>
          <div><b>2.75%</b><span>Bank of Canada rate. Next decision Jan 27, 2027</span><small>Source: Bank of Canada, Dec 2026</small></div>
        </div>
      </section>

      <section className="mr-block">
        <div className="mr-wrap mr-inside">
          <Image src="/market-report/report-cover.png" width={1200} height={1500} alt="Cover of Buy, Sell or Wait? The Free Ontario Real Estate Report" sizes="(max-width: 900px) 360px, 380px" />
          <div>
            <p className="mr-eyebrow">What's inside</p>
            <h2>The big picture. <span>On one page.</span></h2>
            <ul className="mr-items">
              {INSIDE.map(([num, title, copy]) => (
                <li key={num}><i>{num}</i><div><h3>{title}</h3><p>{copy}</p></div></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mr-block mr-pale">
        <div className="mr-wrap">
          <p className="mr-eyebrow">How it works</p>
          <h2>News that fits your plans</h2>
          <p className="mr-lead">PRIME Real Estate Brokerage works across Ontario with homes, luxury, farms and land, commercial and investment property.</p>
          <div className="mr-cols">
            <div><i>1</i><h3>Make two picks</h3><p>Tell us where you are looking and what you are watching. Then add your name and email.</p></div>
            <div><i>2</i><h3>Download the report</h3><p>Your report is ready on the next page. We also email you a copy.</p></div>
            <div><i>3</i><h3>Stay in the loop</h3><p>Each month, PRIME Insiders brings the big picture plus extra parts on the topics you picked.</p></div>
          </div>
        </div>
      </section>

      <section className="mr-block">
        <div className="mr-wrap">
          <p className="mr-eyebrow">Questions</p>
          <h2>Straight answers</h2>
          <div className="mr-faq">
            {FAQS.map(([question, answer]) => (
              <div key={question}><h3>{question}</h3><p>{answer}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="mr-close">
        <div className="mr-wrap">
          <p className="mr-eyebrow">The Free Ontario Real Estate Report</p>
          <h2>Know where things stand before you decide.</h2>
          <p>One page. A few minutes. Free.</p>
          <a className="btn btn--primary" href="#get">Get the free report</a>
          <p className="mr-disc">Market data from OREA and CREA (Nov 2026) and the Bank of Canada (Dec 2026). General information only, not financial or mortgage advice. Not intended to solicit buyers or sellers currently under contract with another brokerage.</p>
        </div>
      </section>
    </main>
  );
}
