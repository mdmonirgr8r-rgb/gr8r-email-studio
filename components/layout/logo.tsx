/** The name of the product, the studio behind it, and the sign: a letter in the corner of its plate. The plate is an L in the color of the words around it. */
export const NAME = 'Letterplate', MAKER = 'Gr8r Studio', MAKER_URL = 'https://gr8rstudio.com';
/** Both parts on a square of 32. The gaps are as wide as each other, so the sign stays clear at 16 px. */
export const PLATE = 'M2 2h5v23h23v5H2z', LETTER = 'M12.400 2h15.200L20 9.600zM10 3.840l10 10 10-10V22H10z';
export const Logo = ({ size = 26 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0"><path fill="currentColor" d={PLATE} /><path fill="#FE370B" d={LETTER} /></svg>;
/** Who makes it. One line, the same words everywhere. */
export const Credit = ({ className = '' }: { className?: string }) => <a href={MAKER_URL} target="_blank" rel="noopener" className={`inline-flex min-h-8 items-center gap-1.5 text-muted hover:text-ink ${className}`}>Powered by <span className="font-medium text-ink">{MAKER}</span></a>;
