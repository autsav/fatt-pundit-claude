/** animejs on demand: it is 40 KB the first paint never needs, so pages fetch it after the hero is up (or at first use). */
let lib: Promise<typeof import('animejs')> | undefined;
// A failed load is forgotten, so the next call retries.
export const anime = () => (lib ??= import('animejs').catch((e) => { lib = undefined; throw e; }));
