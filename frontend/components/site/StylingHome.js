'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { OrderingProvider, useOrdering } from './Ordering';
import { ItemModal } from './StoreCatalog';
import ContactForm from './ContactForm';
import FittingRoom from './Fitting';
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
      <OrderingProvider slug={t.slug} menuSlug="products" menu={site.menu} features={site.features || {}} ordering={site.ordering} locations={site.locations || []} styling>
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
  // The showcase is the first category: the same model wearing each look, on a transparent background.
  const showcase = looks.filter((l) => l.category === looks[0]?.category).slice(0, 6);
  const story = useRef(null);

  return (
    <>
      <header className="vl-nav">
        <Link href={`/${t.slug}`} className="vl-logo">{t.name}</Link>
        <nav aria-label="Main">
          <a href="#wardrobe">The wardrobe</a>
          <a href="#fitting">Fitting room</a>
          <a href="#approach">Our approach</a>
          <Link href={shop}>Services &amp; shop</Link>
        </nav>
        <div className="vl-nav-right">
          {o.cartOn && <button type="button" className="vl-bag" onClick={o.openCart} aria-label={`Bag, ${o.count} items`}>Bag{o.count > 0 && <b>{o.count}</b>}</button>}
          <a className="vl-btn" href="#consult">Book a consultation <span aria-hidden="true">→</span></a>
        </div>
      </header>

      <main>
        {showcase.length > 0 && <Story t={t} looks={showcase} onShop={setOpen} apiRef={story} />}
        {showcase.length > 0 && <Wardrobe looks={showcase} onShop={setOpen} onTry={(i) => story.current?.(i)} shop={shop} />}

        <FittingRoom menu={site.menu} slug={t.slug} />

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

// One pinned screen driven by scroll, measured in viewport heights:
// 0-1 the model leaps out of the hero and lands on white, 1-1.8 title, 1.8-2.6 the wardrobe corridor
// rushes in, then each further STEP screens she changes into the next look.
const START = 2.6;
const STEP = 0.7;
const ease = (n) => n * n * (3 - 2 * n);

function Story({ t, looks, onShop, apiRef }) {
  const ref = useRef(null);
  const [s, setS] = useState(0);
  const [{ active, prev }, setLook] = useState({ active: 0, prev: -1 });
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const max = (el.offsetHeight - window.innerHeight) / window.innerHeight;
      setS(Math.min(max, Math.max(0, -el.getBoundingClientRect().top / window.innerHeight)));
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, []);

  const next = Math.min(looks.length - 1, Math.max(0, Math.floor((s - START) / STEP)));
  useEffect(() => { setLook((c) => (c.active === next ? c : { active: next, prev: c.active })); }, [next]);

  // Scrolling is the single source of truth, so picking a look just scrolls to its stretch.
  const go = (i) => {
    const top = ref.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (START + STEP * (i + 0.5)) * window.innerHeight, behavior: 'smooth' });
  };
  apiRef.current = go;

  const jump = clamp(s);
  const up = jump < 0.45 ? ease(jump / 0.45) : 1 - ease((jump - 0.45) / 0.55);
  const speed = Math.sin(Math.PI * clamp(jump < 0.45 ? jump / 0.45 : (jump - 0.45) / 0.55));
  const title = clamp((s - 0.85) / 0.25) * (1 - clamp((s - 1.7) / 0.25));
  const rack = ease(clamp((s - 1.8) / 0.8));
  const ready = s > START - 0.15;
  const look = looks[active];

  return (
    <section className="vl-story" id="process" ref={ref} style={{ height: `${(START + STEP * looks.length + 1) * 100}vh` }}>
      <div className="vl-stage">
        <div className="vl-front" style={{ opacity: 1 - clamp(s / 0.5) }} aria-hidden="true" />
        <div className="vl-rack" style={{ opacity: clamp(rack * 1.6), transform: `scale(${0.35 + rack * 0.65})` }} aria-hidden="true">
          <div className="l" /><div className="r" /><div className="floor" />
        </div>

        <div className="vl-hero-copy" style={{ opacity: 1 - clamp(s / 0.3), transform: `translateY(${-s * 30}vh)`, visibility: s > 0.3 ? 'hidden' : 'visible' }}>
          <span className="vl-eye">Styling, reimagined</span>
          <h1>{t.hero?.title || 'Your style.'}<em>{t.hero?.subtitle || 'Thoughtfully curated.'}</em></h1>
          <p>{t.branding?.tagline}</p>
          <button type="button" className="vl-btn" onClick={() => go(0)}>Discover the edit <span aria-hidden="true">→</span></button>
        </div>
        <div className="vl-title" style={{ opacity: title, transform: `translateY(${(1 - title) * 30}px)` }}>
          <span className="vl-eye">The {looks.length} looks</span>
          <h2>The styling <em>process.</em></h2>
        </div>

        <div className="vl-model" style={{ '--side': 1 - ease(clamp(s / 0.9)), transform: `translate(-50%, ${-up * 75}vh) rotate(${up * -5}deg)`, filter: `blur(${(speed * 3).toFixed(1)}px)` }}>
          {looks.map((l, i) => <img key={l.id} src={l.image} alt={i === active ? `${l.name} on our model` : ''} className={i === active ? 'on' : i === prev ? 'off' : ''} />)}
        </div>

        <div className={`vl-pick ${ready ? 'show' : ''}`}>
          <span className="vl-eye">Try on a look</span>
          <div className="vl-pick-list">
            {looks.map((l, i) => (
              <button type="button" key={l.id} className={i === active ? 'on' : ''} onClick={() => go(i)} aria-pressed={i === active}>
                <img src={l.image} alt="" /><span>{l.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className={`vl-detail ${ready ? 'show' : ''}`} aria-live="polite">
          <span className="vl-eye">Selected look</span>
          <h3>{look.name}</h3>
          <p>{look.description}</p>
          <strong>{money(look.salePrice ?? look.price)}</strong>
          <button type="button" className="vl-btn" onClick={() => onShop(look)}>Shop this look <span aria-hidden="true">→</span></button>
        </div>
        <div className="vl-hint">Scroll to restyle</div>
      </div>
    </section>
  );
}

// Vertical scroll slides the looks sideways while the section is pinned.
function Wardrobe({ looks, onShop, onTry, shop }) {
  const ref = useRef(null);
  const row = useRef(null);
  useEffect(() => {
    const on = () => {
      const el = ref.current;
      const r = row.current;
      if (!el || !r) return;
      const over = Math.max(0, r.scrollWidth - r.parentElement.clientWidth);
      el.style.height = `${window.innerHeight + over}px`;
      const p = clamp(-el.getBoundingClientRect().top / Math.max(1, over));
      r.style.transform = `translateX(${-p * over}px)`;
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [looks.length]);
  return (
    <section className="vl-wardrobe" id="wardrobe" ref={ref}>
      <div className="vl-ward-pin">
        <div className="vl-ward-head">
          <div><span className="vl-eye">The wardrobe</span><h2>Every look, <em>ready to wear.</em></h2></div>
          <Link className="vl-link" href={shop}>See the full shop →</Link>
        </div>
        <div className="vl-window">
          <div className="vl-row" ref={row}>
            {looks.map((l, i) => (
              <article className="vl-card" key={l.id}>
                <button type="button" className="ph" onClick={() => onTry(i)} aria-label={`Try on ${l.name}`}><img src={l.image} alt={l.name} /><span>Try it on</span></button>
                <span className="nm">{l.name}</span>
                <button type="button" className="pr" onClick={() => onShop(l)}>{money(l.salePrice ?? l.price)} · Add to bag</button>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
