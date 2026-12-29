/** Where the first sentence waits on its way from the website to the assistant. It stays in this tab. */
export const ASKED = 'gr8r.asked';
export const asked = () => { try { return sessionStorage.getItem(ASKED) ?? ''; } catch { return ''; } };
export const answered = () => { try { sessionStorage.removeItem(ASKED); } catch { /* Nothing was kept. */ } };
