const ART_BASE = (import.meta.env.VITE_ART_BASE_URL || '/art').replace(/\/+$/, '');

/** Build the public URL for an art asset (swap to a CDN/R2 origin via VITE_ART_BASE_URL). */
export function artUrl(file: string): string {
  return `${ART_BASE}/${file.replace(/^\/+/, '')}`;
}

/** Build the WebP sibling URL for a PNG/JPG art asset. */
export function artWebpUrl(file: string): string {
  return artUrl(file.replace(/\.(png|jpg|jpeg)$/i, '.webp'));
}
