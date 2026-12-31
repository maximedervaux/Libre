// The scroll turns the pages of the book. The page is complete without this file.

const DESKTOP = '(min-width: 60rem)';
// Too low for a page of the book, as with a strong zoom: the chapters stay one under the other.
const LIVE = '(prefers-reduced-motion: no-preference) and (min-height: 30rem)';

const STAGES = ['#cec8ee', '#f4df9c', '#c6d7b6', '#f6c6a2'];
const FLIP = 1;
const REST = 0.9;

/** Puts the chapters on the pages. Returns how to put everything back. */
function bind(tome, desktop) {
  const book = tome.querySelector('.book');
  const deck = tome.querySelector('.deck');
  const last = tome.querySelector('.last');
  const chapters = [...tome.querySelectorAll('.chapter')];
  const arts = chapters.map((chapter) => chapter.querySelector('.art'));
  const label = book.getAttribute('aria-label');

  const leaves = chapters.slice(1).map(() => {
    const leaf = document.createElement('div');
    leaf.className = 'leaf';
    for (const name of ['verso', 'recto']) {
      const side = document.createElement('div');
      side.className = `side ${name}`;
      leaf.append(side);
    }
    return leaf;
  });
  // In reading order: the cover comes first.
  deck.querySelector('.cover').after(...leaves);
  const all = [deck.querySelector('.cover'), ...leaves];

  chapters.forEach((chapter, i) => {
    const page = leaves[i]?.querySelector('.recto') ?? last;
    page.append(chapter);
    const left = all[i].querySelector('.verso');
    left.classList.add(`tint-${i + 1}`);
    if (desktop) left.append(arts[i]);
  });
  deck.append(last);
  // It now holds text: no longer a picture.
  book.removeAttribute('role');
  book.removeAttribute('aria-label');
  tome.classList.add('live');

  return {
    leaves: all,
    chapters,
    unbind() {
      tome.classList.remove('live');
      chapters.forEach((chapter, i) => {
        chapter.append(arts[i]);
        tome.append(chapter);
      });
      for (const leaf of leaves) leaf.remove();
      all[0].querySelector('.verso').classList.remove('tint-1');
      deck.prepend(last);
      book.setAttribute('role', 'img');
      book.setAttribute('aria-label', label);
    },
  };
}

/** What moves on a picture once its page is open. */
function playArt(tl, chapter, at) {
  if (chapter === 0) {
    tl.fromTo('.beam', { top: '3%' }, { top: '95%', duration: 0.6 }, at);
    tl.fromTo('.beam', { opacity: 1 }, { opacity: 0, duration: 0.15 }, at + 0.55);
    tl.fromTo('.found', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.6)' }, at + 0.4);
  }
  if (chapter === 3) {
    tl.fromTo('.ribbons i', { yPercent: -100 }, { yPercent: 0, duration: 0.45, stagger: 0.07, ease: 'back.out(1.3)' }, at);
    tl.fromTo('.edges i', { xPercent: -120 }, { xPercent: 0, duration: 0.4, stagger: 0.1, ease: 'power3.out' }, at + 0.1);
  }
}

function story(tome, { leaves, chapters }, desktop) {
  const count = leaves.length;
  const book = tome.querySelector('.book');
  const text = tome.querySelector('.hero-text');
  const width = () => book.offsetWidth;
  /** Where the buttons end: on a phone, the closed book takes the room left under them. */
  const textEnd = () => text.offsetTop + text.offsetHeight;
  // Closed: beside the title on a computer, under it on a phone.
  const closed = desktop
    ? { x: () => innerWidth * 0.25 - width() / 2, y: 0, scale: 0.86, rotationX: -13 }
    : { x: 0, y: () => textEnd() / 2, scale: () => Math.min(0.62, (0.7 * (innerHeight - textEnd())) / book.offsetHeight), rotationX: -13 };

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: tome, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
  });
  tl.fromTo('.hero-text', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -80, duration: 0.5 }, 0);
  tl.fromTo('.place', closed, { x: 0, y: 0, scale: 1, rotationX: 0, duration: 1.1, ease: 'power2.inOut' }, 0);
  tl.fromTo('.book', { rotationY: 26 }, { rotationY: 0, duration: 1.1, ease: 'power2.inOut' }, 0);
  tl.fromTo('.shadow, .ribbon', { opacity: 1 }, { opacity: 0, duration: 0.5 }, 0.4);

  tl.fromTo('.sky', { opacity: 1 }, { opacity: 0, duration: 0.8 }, 0.6);

  let at = 0.6;
  leaves.forEach((leaf, i) => {
    const [verso, recto] = [leaf.querySelector('.verso'), leaf.querySelector('.recto')];
    const half = FLIP / 2;
    // Only the page being uncovered: the edge of the next ones would show under it.
    tl.fromTo(chapters[i], { opacity: 0 }, { opacity: 1, duration: 0.001 }, at);
    // The pile of the left is in the opposite order. The pixel between two leaves keeps them apart.
    tl.fromTo(leaf, { rotationY: 0, x: 0, z: count - i }, { rotationY: -180, x: 2, z: i + 1, duration: FLIP, ease: 'sine.inOut' }, at);
    // The same order without the depth, for a browser that would sort the leaves badly.
    tl.fromTo(leaf, { zIndex: count - i }, { zIndex: i + 1, duration: 0.001 }, at + half);
    tl.fromTo(leaf, { '--shade': 0 }, { '--shade': 0.28, duration: half }, at);
    tl.to(leaf, { '--shade': 0, duration: half }, at + half);
    tl.fromTo(recto, { opacity: 1 }, { opacity: 0, duration: 0.001 }, at + half);
    tl.fromTo(verso, { opacity: 0 }, { opacity: 1, duration: 0.001 }, at + half);
    tl.to('.hero', { backgroundColor: STAGES[i], duration: FLIP }, at);
    playArt(tl, i, at + (desktop ? half + 0.2 : half));
    at += FLIP + REST;
  });
  tl.to({}, { duration: 0.01 }, at);
}

/** The first seconds, and the book that follows the mouse. */
function welcome(desktop) {
  if (scrollY < 50) {
    gsap.from('.spin', { rotationY: -200, scale: 0.5, opacity: 0, duration: 1.6, ease: 'power3.out' });
    gsap.from('.hero-text > *', { y: 60, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out' });
  }
  if (!desktop || !matchMedia('(hover: hover)').matches) return undefined;
  const tilt = { duration: 0.9, ease: 'power3.out' };
  const x = gsap.quickTo('.book-tilt', 'rotationY', tilt);
  const y = gsap.quickTo('.book-tilt', 'rotationX', tilt);
  const follow = (event) => {
    x((event.clientX / innerWidth - 0.5) * 14);
    y((0.5 - event.clientY / innerHeight) * 8);
  };
  addEventListener('pointermove', follow, { passive: true });
  return () => removeEventListener('pointermove', follow);
}

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add({ live: LIVE, desktop: DESKTOP }, (context) => {
    const { live, desktop } = context.conditions;
    if (!live) return undefined;
    const tome = document.querySelector('.tome');
    const bound = bind(tome, desktop);
    story(tome, bound, desktop);
    const leave = welcome(desktop);
    gsap.from('.shelf span', {
      yPercent: 110, rotation: 5, stagger: 0.06, duration: 0.9, ease: 'back.out(1.2)',
      scrollTrigger: { trigger: '.shelf', start: 'top 85%' },
    });
    return () => {
      leave?.();
      bound.unbind();
    };
  });
}
