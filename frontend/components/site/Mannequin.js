'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import SafeImage from './SafeImage';
import { figure, outfitOf, outfitKey } from '@/lib/figure';
import './fitting.css';

// The model: one figure, many outfits. When the outfit changes the new clothes are revealed from the shoulders down
// by a light line while the old ones are wiped away below it, so it reads as "she changes into the look".
export function Mannequin({ outfit, label = 'Our model', className = '' }) {
  const uid = `m${useId().replace(/[^a-z0-9]/gi, '')}`;
  const key = outfitKey(outfit);
  const [st, setSt] = useState({ cur: outfit, prev: null, p: 1 });
  const last = useRef(key);

  useEffect(() => {
    if (last.current === key) return undefined;
    last.current = key;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setSt({ cur: outfit, prev: null, p: 1 }); return undefined; }
    let raf = 0;
    let t0 = null;
    setSt((s) => ({ cur: outfit, prev: s.cur, p: 0 }));
    const step = (t) => {
      if (t0 === null) t0 = t;
      const p = Math.min(1, (t - t0) / 850);
      setSt((s) => (p >= 1 ? { cur: s.cur, prev: null, p: 1 } : { ...s, p }));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const curKey = outfitKey(st.cur);
  const prevKey = st.prev ? outfitKey(st.prev) : '';
  const cur = useMemo(() => figure(st.cur, `${uid}c`), [curKey, uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const prev = useMemo(() => (st.prev ? figure(st.prev, `${uid}p`) : null), [prevKey, uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const y = st.p * 840;

  return (
    <svg className={`fr-model ${className}`} viewBox="0 0 400 800" preserveAspectRatio="xMidYMax meet" role="img" aria-label={label}>
      <defs dangerouslySetInnerHTML={{ __html: cur.defs + (prev ? prev.defs : '') }} />
      <defs>
        <clipPath id={`${uid}n`}><rect x="0" y="0" width="400" height={y} /></clipPath>
        <clipPath id={`${uid}o`}><rect x="0" y={y} width="400" height={840 - y} /></clipPath>
        <linearGradient id={`${uid}s`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="200" cy="786" rx="110" ry="9" fill="#000" opacity=".13" />
      <g dangerouslySetInnerHTML={{ __html: cur.back }} />
      {prev && <g clipPath={`url(#${uid}o)`} dangerouslySetInnerHTML={{ __html: prev.wear }} />}
      <g clipPath={prev ? `url(#${uid}n)` : undefined} dangerouslySetInnerHTML={{ __html: cur.wear }} />
      {prev && <rect x="40" y={y - 2} width="320" height="4" fill={`url(#${uid}s)`} />}
      <g dangerouslySetInnerHTML={{ __html: cur.face }} />
    </svg>
  );
}

/** Product picture for a styling store: the model wearing the product, or its own photo when no clothes can be read. */
export function ItemFigure({ item, className = '' }) {
  const outfit = outfitOf(item);
  return (
    <div className={`fr-model-wrap ${className}`}>
      {outfit ? <Mannequin outfit={outfit} label={`Our model wearing ${item.name}`} /> : <SafeImage src={item.image} alt={item.name} loading="eager" />}
    </div>
  );
}
