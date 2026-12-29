'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useOrdering } from './Ordering';
import { ItemModal } from './StoreCatalog';
import SafeImage from './SafeImage';
import { Mannequin } from './Mannequin';
import { outfitOf, outfitToQuery, pieces } from '@/lib/figure';
import { money } from '@/lib/util';

const sizeGroup = (item) => {
  const g = item?.optionGroups || [];
  return g.length === 1 && !g[0].multiple ? g[0] : null;
};

// Fitting room: pick any product and the same model changes into it. Works for every product of a styling store,
// because the clothes are read from the product's description (or its /look picture).
export default function FittingRoom({ menu, slug, title = 'Tap a look.', accent = 'She changes.' }) {
  const o = useOrdering();
  const items = useMemo(() => menu.flatMap((c) => c.items.filter((i) => i.isAvailable !== false).map((i) => ({ ...i, category: c.name, cid: c.id, outfit: outfitOf(i) }))), [menu]);
  const [cat, setCat] = useState('all');
  const [sel, setSel] = useState(items[0]?.id || null);
  const [size, setSize] = useState({});
  const [added, setAdded] = useState(false);
  const [more, setMore] = useState(null);
  const stage = useRef(null);
  const shown = items.filter((i) => cat === 'all' || i.cid === cat);
  const item = items.find((i) => i.id === sel) || items[0];
  if (!item) return null;

  const group = sizeGroup(item);
  const chosen = group ? (size[item.id] || (group.required && group.options[0]?.id)) : null;
  const price = (item.salePrice ?? item.price) + (group && chosen ? group.options.find((x) => x.id === chosen)?.price || 0 : 0);
  const inBag = o.count || 0;

  const pick = (i) => {
    setSel(i.id);
    setAdded(false);
    if (window.innerWidth < 900) stage.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const add = () => {
    if (!group && item.optionGroups?.length) return setMore(item);
    o.add(item.id, 1, '', group && chosen ? [{ groupId: group.id, optionId: chosen }] : []);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };
  const worn = pieces(item.outfit);

  return (
    <section className="fr" id="fitting">
      <div className="fr-stage" ref={stage}>
        <div className="fr-model-wrap">
          {item.outfit ? <Mannequin outfit={item.outfit} label={`Our model wearing ${item.name}`} /> : <SafeImage src={item.image} alt={item.name} />}
        </div>
        <p className="fr-worn" aria-live="polite">
          <span>She is wearing</span>
          {worn.map((w) => <b key={w.label}><i style={{ background: `#${w.c}` }} />{w.label}</b>)}
        </p>
      </div>

      <div className="fr-side">
        <span className="fr-eye">The fitting room</span>
        <h2>{title} <em>{accent}</em></h2>
        <div className="fr-cats" role="tablist" aria-label="Categories">
          <button type="button" role="tab" aria-selected={cat === 'all'} className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>All <small>{items.length}</small></button>
          {menu.filter((c) => c.items.length).map((c) => <button type="button" role="tab" aria-selected={cat === c.id} key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>{c.name}</button>)}
        </div>
        <div className="fr-grid">
          {shown.map((i) => (
            <button type="button" key={i.id} className={`fr-card ${i.id === item.id ? 'on' : ''}`} onClick={() => pick(i)} aria-pressed={i.id === item.id} aria-label={`Try on ${i.name}`}>
              <span className="th">{i.outfit ? <img src={`/look?${outfitToQuery(i.outfit)}`} alt="" loading="lazy" /> : <SafeImage src={i.image} alt="" />}</span>
              <span className="nm">{i.name}</span>
              <span className="pr">{money(i.salePrice ?? i.price)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="fr-bar" role="region" aria-label="Selected look">
        <div className="fr-info">
          <span className="fr-eye">{item.category}</span>
          <b>{item.name}</b>
          <span className="fr-price">{money(price)}</span>
        </div>
        {group && (
          <div className="fr-sizes" role="radiogroup" aria-label={group.name}>
            {group.options.map((opt) => (
              <button type="button" role="radio" aria-checked={chosen === opt.id} key={opt.id} className={chosen === opt.id ? 'on' : ''} onClick={() => setSize((s) => ({ ...s, [item.id]: opt.id }))}>{opt.name}</button>
            ))}
          </div>
        )}
        <div className="fr-act">
          {o.cartOn
            ? <button type="button" className="fr-add" onClick={add}>{added ? 'Added to bag ✓' : (!group && item.optionGroups?.length ? 'Choose options' : 'Add to bag')}</button>
            : <Link className="fr-add" href={`/${slug}/contact`}>Ask the stylist</Link>}
          {o.cartOn && <button type="button" className="fr-bag" onClick={o.openCart} aria-label={`Open bag, ${inBag} items`}>Bag{inBag > 0 && <b>{inBag}</b>}</button>}
        </div>
      </div>
      {more && <ItemModal item={more} onClose={() => setMore(null)} />}
    </section>
  );
}
