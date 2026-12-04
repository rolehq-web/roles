/* Lets code outside React components (stores, services) change the page.
   The Providers component registers Next's router.push here on start. */
let pushFn: (path: string) => void = (p) => {
  if (typeof window !== 'undefined') window.location.assign(p);
};

export function registerNavigator(fn: (path: string) => void) {
  pushFn = fn;
}

export function navigate(path: string) {
  pushFn(path);
}
