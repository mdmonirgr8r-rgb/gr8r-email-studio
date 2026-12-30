/** The name of the product, the studio behind it, and the sign: an envelope in the plate of a letter slot. */
export const NAME = 'Letterplate', MAKER = 'Gr8r Studio', MAKER_URL = 'https://gr8rstudio.com';
export const Logo = ({ size = 26 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0"><path fill="#FE370B" d="M0 0h32v32H0z" /><path fill="#fff" d="M7.700 5.500h16.600L16 12.800zM6.500 8 16 16.300 25.500 8v10.200h-19zM4 21.200h24v5.300H4z" /></svg>;
/** Who makes it. One line, the same words everywhere. */
export const Credit = ({ className = '' }: { className?: string }) => <a href={MAKER_URL} target="_blank" rel="noopener" className={`inline-flex min-h-8 items-center gap-1.5 text-muted hover:text-ink ${className}`}>Powered by <span className="font-medium text-ink">{MAKER}</span></a>;
