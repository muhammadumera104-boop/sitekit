'use client';

import { useState } from 'react';

// Keep storefront cards composed when a remote demo image is unavailable.
export default function SafeImage({ src, alt = '', className = '', loading = 'lazy', onClick }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className={`ph ${className}`.trim()} role="img" aria-label={alt || 'Image unavailable'} onClick={onClick}>🍽️</div>;
  }
  return <img src={src} alt={alt} className={className} loading={loading} onError={() => setFailed(true)} onClick={onClick} />;
}
