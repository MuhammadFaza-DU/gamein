export type CoverVariant = 'bars' | 'orbit' | 'signal';

/** Varian cover prosedural deterministik dari slug (fallback tanpa thumbnail). */
export function variantFor(slug: string): CoverVariant {
  let hash = 0;
  for (let index = 0; index < slug.length; index += 1) {
    hash = (hash * 31 + slug.charCodeAt(index)) >>> 0;
  }
  const variants: CoverVariant[] = ['bars', 'orbit', 'signal'];
  return variants[hash % variants.length];
}
