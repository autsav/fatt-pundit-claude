import { getImage } from 'astro:assets';
import heroVideo from '@/data/hero-video.json';
import { dish } from './site-data';

/**
 * The homepage's short silent films: web cuts in public/video/home (made by scripts/encode-clips.sh), each with its
 * opening frame as the poster. A film is named from dishes.json through its dishId (hero-video.json for the second
 * clip set; EXTRA for the rest), so a plate caption can never drift from the menu.
 */
const posters = import.meta.glob<ImageMetadata>('../assets/images/home/films/*.jpg', { eager: true, import: 'default' });
const EXTRA: Record<string, { dishId?: string; label?: string }> = {
  '01-momo': { dishId: 'momo-chicken' },
  '03-noodles': { dishId: 'vegetable-hakka-noodles' },
  '07-guava-sour': { dishId: 'guava-chilli-sour' },
  'cg-booths-glow': { label: 'The booths, Covent Garden' },
};

export type Film = { id: string; name: string; src: string; poster: string };

export async function film(id: string): Promise<Film> {
  const art = posters[`../assets/images/home/films/${id}.jpg`];
  const meta: { dishId?: string; label?: string } | undefined = heroVideo.clips.find((c) => c.id === id) ?? EXTRA[id];
  if (!art || !meta) throw new Error(`home film ${id}: needs a poster in src/assets/images/home/films and an entry in hero-video.json or EXTRA`);
  const label = meta.label ?? id;
  const name = meta.dishId ? (await dish(meta.dishId)).name : label[0].toUpperCase() + label.slice(1);
  const poster = await getImage({ src: art, width: 1280, format: 'webp', quality: 70 });
  return { id, name, src: `/video/home/${id}.mp4`, poster: poster.src };
}
