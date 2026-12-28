const calm = matchMedia('(prefers-reduced-motion: reduce)');
const GLIDE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const SETTLE = 'cubic-bezier(0.2, 0.75, 0.25, 1)';

export const reducedMotion = (): boolean => calm.matches;
export const scrollMotion = (): ScrollBehavior => (calm.matches ? 'instant' : 'smooth');

const running = (element: Element, id: string) =>
  element.getAnimations().filter((animation) => animation.id === id);

const onScreen = (box: DOMRect) => box.width > 0 && box.bottom > 0 && box.top < innerHeight;

/**
 * Jalankan perubahan daftar, lalu geser elemen yang bertahan dari posisi lamanya
 * dan munculkan yang baru. Perubahan berikutnya melanjutkan dari posisi yang terlihat.
 */
export function reflow(
  items: () => HTMLElement[],
  key: (element: HTMLElement) => string,
  change: () => void,
): void {
  if (calm.matches || document.hidden || document.querySelector('dialog[open]')) {
    change();
    return;
  }
  const before = new Map(items().map((element) => [key(element), element.getBoundingClientRect()]));
  change();
  const next = items();
  next.forEach((element) => running(element, 'geser').forEach((animation) => animation.cancel()));
  const boxes = next.map((element) => element.getBoundingClientRect());
  let fresh = 0;
  next.forEach((element, i) => {
    const box = boxes[i];
    const old = before.get(key(element));
    if (!onScreen(box) && !(old && onScreen(old))) return;
    if (old && old.width > 0 && Math.abs(old.top - box.top) < innerHeight) {
      const x = old.left - box.left;
      const y = old.top - box.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
      element.animate({ transform: [`translate(${x}px, ${y}px)`, 'none'] }, { id: 'geser', duration: 460, easing: GLIDE });
      return;
    }
    if (box.width === 0) return;
    element.animate(
      { opacity: [0, 1], transform: ['translateY(20px) scale(0.97)', 'none'] },
      { id: 'geser', duration: 420, delay: Math.min(fresh++ * 28, 220), easing: SETTLE, fill: 'backwards' },
    );
  });
}

/** Jalankan perubahan isi, lalu ubah tinggi kotaknya dari tinggi yang terlihat. */
export function stretch(box: HTMLElement, change: () => void, duration = 280): void {
  if (calm.matches) {
    change();
    return;
  }
  const from = box.getBoundingClientRect().height;
  running(box, 'tinggi').forEach((animation) => animation.cancel());
  change();
  const to = box.getBoundingClientRect().height;
  if (Math.abs(from - to) < 1) return;
  box.animate(
    { height: [`${from}px`, `${to}px`], overflow: ['hidden', 'hidden'] },
    { id: 'tinggi', duration, easing: GLIDE },
  );
}

/** Pecah susunan halaman menjadi bagian yang muncul sendiri: judul, paragraf, dan tiap kartu. */
function pieces(element: Element): HTMLElement[] {
  if (!(element instanceof HTMLElement) || element.matches('dialog, script, [hidden]')) return [];
  const boxed = element.matches('[class*="bg-surface"]');
  if (!boxed && (element.matches('section, ul, .grid') || element.querySelector(':scope > .grid, :scope > ul'))) {
    return Array.from(element.children).flatMap(pieces);
  }
  return [element];
}

/**
 * Bagian di bawah layar muncul sekali saat digulir ke arahnya. Isi yang sudah
 * terlihat atau sudah dilewati tidak pernah disembunyikan.
 */
export function revealOnScroll(page: HTMLElement): void {
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (calm.matches || visit?.type === 'back_forward' || location.hash || !('IntersectionObserver' in window)) return;

  const show = (element: HTMLElement) => element.removeAttribute('data-muncul');
  const observer = new IntersectionObserver((entries) => {
    let order = 0;
    for (const entry of entries) {
      const element = entry.target as HTMLElement;
      const passed = entry.boundingClientRect.bottom <= 0;
      if (!entry.isIntersecting && !passed) continue;
      observer.unobserve(element);
      if (passed) {
        show(element);
        continue;
      }
      element.style.setProperty('--tunda', `${Math.min(order++ * 60, 300)}ms`);
      element.dataset.muncul = 'masuk';
      window.setTimeout(() => {
        show(element);
        element.style.removeProperty('--tunda');
      }, 1200);
    }
  });

  const waiting = Array.from(page.children)
    .flatMap(pieces)
    .filter((element) => element.getBoundingClientRect().top >= innerHeight);
  waiting.forEach((element) => {
    element.dataset.muncul = 'tunggu';
    observer.observe(element);
  });
  page.addEventListener('focusin', (event) => {
    const element = (event.target as HTMLElement).closest<HTMLElement>('[data-muncul]');
    if (element) show(element);
  });
  addEventListener('beforeprint', () => waiting.forEach(show));
}
