// The Pass: course order, plate numbering and the lead-plate rule.
// Design: tasks/2026-12-03-plates-pass-design.md.
export interface Course { id: 'momos' | 'small-plates' | 'wok' | 'grill' | 'curry' | 'sweet'; label: string; plates: string[] }

export const COURSES: readonly Course[] = [
  { id: 'momos', label: 'Momos', plates: ['momo-kid-goat'] },
  { id: 'small-plates', label: 'Small plates', plates: ['popcorn-cauliflower', 'hakka-chilly-paneer-lettuce-cups', 'lollypop-chicken', 'rabbit-wontons'] },
  { id: 'wok', label: 'Wok', plates: ['bombay-chilly-prawns', 'crunchy-pepper-crab', 'shredded-chilly-venison'] },
  { id: 'grill', label: 'Grill', plates: ['ribeye-dry-red-chilly', 'lamb-chops-black-bean-dust'] },
  { id: 'curry', label: 'Curry', plates: ['malabar-monkfish-curry'] },
  { id: 'sweet', label: 'Sweet', plates: ['lady-kenny'] },
];

/** Lead plate of a course: first signature plate at least 760 wide, else the widest; ties go to the first. */
export function pickLead(plates: { id: string; sig: boolean; w: number }[]): string {
  const sig = plates.find((p) => p.sig && p.w >= 760);
  if (sig) return sig.id;
  return plates.reduce((a, b) => (b.w > a.w ? b : a)).id;
}

export function numberPlates(): { id: string; no: string; course: Course['id'] }[] {
  return COURSES.flatMap((c) => c.plates.map((id) => ({ id, course: c.id })))
    .map((p, i) => ({ id: p.id, no: String(i + 1).padStart(2, '0'), course: p.course }));
}
