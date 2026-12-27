/** Site-relative address of a file in public/. Safe to import while the HTML is being written. */
export const asset = (path: string) => (typeof document === 'undefined' ? '/' : document.documentElement.dataset.root || './') + path;
