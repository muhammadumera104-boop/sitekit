'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { OrderingProvider, useOrdering } from './Ordering';
import { ItemModal } from './StoreCatalog';
import ContactForm from './ContactForm';
import { money } from '@/lib/util';
import './styling.css';

// Home page for "styling studio" stores (businessType = 'styling'): a scroll-driven showcase where the
// model steps out of the page, walks into a wardrobe corridor and changes looks. The looks are the
// store's own products, so prices, photos and the bag all come from the dashboard.
const big = (url, w, h) => String(url || '').replace(/w=\d+&h=\d+/, `w=${w}&h=${h}`);
const clamp = (n) => Math.min(1, Math.max(0, n));

export default function StylingHome({ site }) {
  const t = site.tenant;
  return (
    <div className="site t-store vl" style={{ '--primary': t.theme?.primary, '--secondary': t.theme?.secondary, '--fh': t.theme?.fontHeading, '--fb': t.theme?.fontBody, '--r': t.theme?.radius, '--on-primary': '#fff' }}>
      <OrderingProvider slug={t.slug} menuSlug="products" menu={site.menu} features={site.features || {}} ordering={site.ordering} locations={site.locations || []}>
        <Page site={site} />
      </OrderingProvider>
    </div>
  );
}

function Page({ site }) {
  const t = site.tenant;
  const o = useOrdering();
  const looks = site.menu.flatMap((c) => c.items.map((i) => ({ ...i, category: c.name }))).filter((i) => i.image);
  const [open, setOpen] = useState(null);
  const shop = `/${t.slug}/products`;
  const heroImg = t.hero?.image || looks[0]?.image;

  return (
    <>
      <header className="vl-nav">
        <Link href={`/${t.slug}`} className="vl-logo">{t.name}</Link>
        <nav aria-label="Main">
          <a href="#wardrobe">The wardrobe</a>
          <a href="#approach">Our approach</a>
          <Link href={shop}>Services &amp; shop</Link>
        </nav>
        <div className="vl-nav-right">
          {o.cartOn && <button type="button" className="vl-bag" onClick={o.openCart} aria-label={`Bag, ${o.count} items`}>Bag{o.count > 0 && <b>{o.count}</b>}</button>}
          <a className="vl-btn" href="#consult">Book a consultation <span aria-hidden="true">→</span></a>
        </div>
      </header>

      <main>
        <section className="vl-hero">
          <div className="vl-hero-copy">
            <span className="vl-eye">Styling, reimagined</span>
            <h1>{t.hero?.title || 'Your style.'}<em>{t.hero?.subtitle || 'Thoughtfully curated.'}</em></h1>
            <p>{t.branding?.tagline}</p>
            <a className="vl-btn" href="#process">Discover the edit <span aria-hidden="true">→</span></a>
          </div>
          {heroImg && <img className="vl-hero-model" src={big(heroImg, 900, 1200)} alt={`A ${t.name} look`} />}
        </section>

        {looks.length > 0 && <Process looks={looks.filter((l) => l.category === looks[0].category).slice(0, 5)} onShop={setOpen} />}
        {looks.length > 0 && <Wardrobe looks={looks} onShop={setOpen} shop={shop} />}

        <section className="vl-approach" id="approach">
          <span className="vl-eye">Our approach</span>
          <h2>Three steps to a wardrobe <em>that feels like you.</em></h2>
          <ol>
            <li><b>01</b><h3>Tell us about you</h3><p>Your days, your plans, the pieces you already love and your budget.</p></li>
            <li><b>02</b><h3>We curate your edit</h3><p>A stylist puts complete looks together, ready to try on and mix.</p></li>
            <li><b>03</b><h3>Wear it with confidence</h3><p>Order the looks you like. They arrive at your door, with easy returns.</p></li>
          </ol>
        </section>

        <section className="vl-consult" id="consult">
          <div>
            <span className="vl-eye">Consultation</span>
            <h2>Meet your stylist</h2>
            <p>{t.about}</p>
            {t.contact?.email && <p><a href={`mailto:${t.contact.email}`}>{t.contact.email}</a></p>}
          </div>
          <div className="box"><ContactForm slug={t.slug} /></div>
        </section>
      </main>

      <footer className="vl-foot">
        <span className="vl-logo">{t.name}</span>
        <nav aria-label="Footer">
          <Link href={shop}>Shop</Link>
          {o.cartOn && <Link href={`/${t.slug}/track`}>Track order</Link>}
          <Link href={`/${t.slug}/login`}>Staff login</Link>
        </nav>
        <small>© {new Date().getFullYear()} {t.name}. Powered by SiteForge</small>
      </footer>
      {open && <ItemModal item={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Process({ looks, onShop }) {
  const ref = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setP(clamp(-r.top / Math.max(1, r.height - window.innerHeight)));
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, []);

  const rack = clamp((p - 0.12) / 0.18); // corridor fades in
  const active = Math.min(looks.length - 1, Math.floor(clamp((p - 0.36) / 0.64) * looks.length));
  const look = looks[active];
  // Clicking a card scrolls to that look, so the scroll position stays the single source of truth.
  const go = (i) => {
    const el = ref.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const at = 0.36 + 0.64 * ((i + 0.5) / looks.length);
    window.scrollTo({ top: top + at * (el.offsetHeight - window.innerHeight), behavior: 'smooth' });
  };

  return (
    <section className="vl-process" id="process" ref={ref} style={{ height: `${260 + looks.length * 55}vh` }}>
      <div className="vl-stage">
        <div className="vl-rack" style={{ opacity: rack }} aria-hidden="true">
          <div className="l" /><div className="r" /><div className="floor" />
        </div>
        <div className="vl-title" style={{ opacity: 1 - rack }}>
          <span className="vl-eye">The {looks.length} looks</span>
          <h2>The styling <em>process.</em></h2>
        </div>

        <div className="vl-model" style={{ transform: `translateX(-50%) scale(${0.9 + rack * 0.1})` }}>
          {looks.map((l, i) => <img key={l.id} src={big(l.image, 800, 1200)} alt={i === active ? l.name : ''} className={i === active ? 'on' : ''} />)}
        </div>

        <div className={`vl-pick ${rack > 0.8 ? 'show' : ''}`}>
          <span className="vl-eye">Choose your look</span>
          <div className="vl-pick-list">
            {looks.map((l, i) => (
              <button type="button" key={l.id} className={i === active ? 'on' : ''} onClick={() => go(i)} aria-pressed={i === active}>
                <img src={l.image} alt="" /><span>{l.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className={`vl-detail ${rack > 0.8 ? 'show' : ''}`} aria-live="polite">
          <span className="vl-eye">Selected look</span>
          <h3>{look.name}</h3>
          <p>{look.description}</p>
          <strong>{money(look.salePrice ?? look.price)}</strong>
          <button type="button" className="vl-btn" onClick={() => onShop(look)}>Shop this look <span aria-hidden="true">→</span></button>
        </div>
        <div className="vl-hint" style={{ opacity: p < 0.95 ? 1 : 0 }}>Scroll to restyle</div>
      </div>
    </section>
  );
}

function Wardrobe({ looks, onShop, shop }) {
  const row = useRef(null);
  const move = (d) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.7, behavior: 'smooth' });
  return (
    <section className="vl-wardrobe" id="wardrobe">
      <div className="vl-ward-head">
        <div><span className="vl-eye">The wardrobe</span><h2>Every look, <em>ready to wear.</em></h2></div>
        <div className="vl-arrows">
          <span>{looks.length} looks</span>
          <button type="button" onClick={() => move(-1)} aria-label="Previous looks">←</button>
          <button type="button" onClick={() => move(1)} aria-label="More looks">→</button>
        </div>
      </div>
      <div className="vl-row" ref={row}>
        {looks.map((l) => (
          <button type="button" className="vl-card" key={l.id} onClick={() => onShop(l)}>
            <span className="ph"><img src={l.image} alt={l.name} loading="lazy" /></span>
            <span className="nm">{l.name}</span>
            <span className="pr">{l.category} · {money(l.salePrice ?? l.price)}</span>
          </button>
        ))}
      </div>
      <Link className="vl-link" href={shop}>See the full shop →</Link>
    </section>
  );
}
