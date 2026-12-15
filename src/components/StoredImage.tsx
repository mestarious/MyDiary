import React, { useEffect, useState } from 'react';
import { getImageBlob, isImageRef } from '../utils/imageStorage';

/** Shows a photo from an entry: an IndexedDB ref or an older inline data URL. */
export const StoredImage: React.FC<{ src: string; className?: string; style?: React.CSSProperties }> = ({ src, className, style }) => {
  const [url, setUrl] = useState<string | null>(isImageRef(src) ? null : src);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!isImageRef(src)) { setUrl(src); return; }
    let live = true, made: string | null = null;
    setUrl(null); setMissing(false);
    getImageBlob(src).then(b => {
      if (!live) return;
      if (!b) { setMissing(true); return; }
      made = URL.createObjectURL(b); setUrl(made);
    }).catch(() => { if (live) setMissing(true); });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [src]);

  if (missing) return <div className={className} style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, opacity: 0.5 }}>Photo unavailable</div>;
  if (!url) return <div className={className} style={{ ...style, opacity: 0.3, background: 'rgba(127,127,127,0.2)', minHeight: 80 }} />;
  return <img src={url} alt="" decoding="async" className={className} style={style} />;
};
