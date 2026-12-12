/**
 * Blog posts: one JSON file per post in src/data/posts/<slug>.json. Adding a post = adding a file.
 * Read with fs (not import.meta.glob) so Node scripts such as the feed generator can use it too.
 *
 * A post: { slug, title, description, h1, lede, published: 'YYYY-MM-DD', modified?, category?,
 *           readMinutes?, body: '<h2>..</h2><p>..</p>' (HTML), faq?: [{q,a}], related?: [{href,label}],
 *           sources?: [{label,url}] }
 * A post whose `published` date is in the future stays hidden until that date's build.
 * Written by the daily content agent: see ~/ai-brain/content/README.md.
 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'src/data/posts');
// Dates are the author's local date; allow for zones up to UTC+14 so a post dated today is not hidden by a UTC build.
const today = new Date(Date.now() + 14 * 3600e3).toISOString().slice(0, 10);

export const POSTS = (fs.existsSync(DIR) ? fs.readdirSync(DIR) : [])
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')))
  .filter((p) => p.slug && p.published && p.published <= today)
  .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));

export function readMinutes(post) {
  if (post.readMinutes) return post.readMinutes;
  const words = String(post.body || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.round(words / 230));
}

export function formatDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Post HTML ready to render: every table sits in its own horizontal scroll box, so a wide table
 * never widens the page on a phone, plus a few table styles every site's prose can share. */
export function postHtml(html) {
  const css = '<style>.post-table{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:1rem 0 1.5rem;max-width:100%}.post-table table{border-collapse:collapse;width:100%;min-width:480px;font-size:.95em}.post-table th,.post-table td{padding:.55rem .6rem;border-bottom:1px solid rgba(127,127,127,.28);text-align:left;vertical-align:top}.post-table th{font-weight:700}</style>';
  return css + String(html || '').replace(/<table/g, '<div class="post-table"><table').replace(/<\/table>/g, '</table></div>');
}
