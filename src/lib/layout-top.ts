/** Document-space top from the offsetTop/offsetParent chain: ignores transforms (unlike getBoundingClientRect). */
export function layoutTop(el: { offsetTop: number; offsetParent: Element | null }): number {
  let y = 0;
  let n: { offsetTop: number; offsetParent: Element | null } | null = el;
  while (n) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; }
  return y;
}
