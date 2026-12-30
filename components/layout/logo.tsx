/** The name of the product, the studio behind it, and the sign: a white L on one square. */
export const NAME = 'Letterplate', MAKER = 'Gr8r Studio', MAKER_URL = 'https://gr8rstudio.com';
/** The sign on a square of 32. It has two parts and no detail, so it reads the same at 16 px and on a wall. */
export const PLATE = 'M0 0h32v32H0z', LETTER = 'M8 7h6v12h10v6H8z';
export const Logo = ({ size = 26 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0"><path fill="#FE370B" d={PLATE} /><path fill="#fff" d={LETTER} /></svg>;
/** Who makes it. One line, the same words everywhere. */
export const Credit = ({ className = '' }: { className?: string }) => <a href={MAKER_URL} target="_blank" rel="noopener" className={`inline-flex min-h-8 items-center gap-1.5 text-muted hover:text-ink ${className}`}>Powered by <span className="font-medium text-ink">{MAKER}</span></a>;
