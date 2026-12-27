import gsap from 'gsap';

/**
 * How each line of type moves. Every scene borrows its movement from what is on the desk:
 * the name parts like a doorway, "build" is assembled from two halves, "express" swings like
 * a string, "capture" is pulled into focus, and the closing line slides out from behind an edge.
 */
export function words(tl: gsap.core.Timeline) {
  const $ = (s: string) => gsap.utils.toArray<HTMLElement>(s);
  const vis = (s: string, a: number, b: number) => { tl.set(s, { opacity: 1, pointerEvents: 'auto' }, a); tl.set(s, { opacity: 0, pointerEvents: 'none' }, b); };
  // Entering: the letters spread and pass on either side of the camera.
  const spread = (sel: string, dir: number) => $(sel).forEach((l, i, all) => {
    const c = i - (all.length - 1) / 2;
    tl.to(l, { x: () => c * innerWidth * 0.115 + dir * innerWidth * 0.02, y: () => dir * innerHeight * (0.1 + Math.abs(c) * 0.012), duration: 10.5, ease: 'power2.in' }, 1.5);
  });
  spread('.enter .row:not(.two) .l', -1); spread('.enter .two .l', 1);
  tl.to('.enter h1', { scale: 1.9, duration: 10.5, ease: 'power2.in' }, 1.5).to('.enter h1', { opacity: 0, duration: 3.4, ease: 'none' }, 8.2);
  tl.to('.tagline', { clipPath: 'inset(-20% 0 -30% 100%)', duration: 4, ease: 'power1.in' }, 3).to('.cue', { yPercent: 160, opacity: 0, duration: 2 }, 0.8);
  tl.set('.enter', { opacity: 0 }, 12.2);
  // Engineering: two halves close along a seam, and open again on the way out.
  // Hidden with opacity rather than visibility, so the links stay within reach of the keyboard.
  gsap.set('.build, .express, .capture, .me, .finish', { opacity: 0, pointerEvents: 'none' });
  vis('.build', 17, 37.4);
  tl.fromTo('.build .top', { xPercent: -34, clipPath: 'inset(-20% 100% 48% 0)' }, { xPercent: 0, clipPath: 'inset(-20% -5% 47% -5%)', duration: 4.4, ease: 'power3.out', immediateRender: true }, 17);
  tl.fromTo('.build .bot', { xPercent: 34, clipPath: 'inset(52% 0 -30% 100%)' }, { xPercent: 0, clipPath: 'inset(52% -5% -30% -5%)', duration: 4.4, ease: 'power3.out', immediateRender: true }, 17);
  tl.fromTo('.build p', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 2.6, ease: 'power2.out', immediateRender: true }, 20);
  tl.fromTo('.build .on', { clipPath: 'inset(-10px 100% -10px -30px)' }, { clipPath: 'inset(-10px -10px -10px -30px)', duration: 2.2, ease: 'power2.out', immediateRender: true }, 21.6);
  tl.to('.build .top', { xPercent: 26, clipPath: 'inset(-20% 0 48% 100%)', duration: 3, ease: 'power2.in' }, 34).to('.build .bot', { xPercent: -26, clipPath: 'inset(52% 100% -30% 0)', duration: 3, ease: 'power2.in' }, 34);
  tl.to('.build p, .build .on', { clipPath: 'inset(-10px -10px 110% -30px)', duration: 2.2, ease: 'power1.in' }, 34.4);
  // Music: a wave runs through the letters, each one rising and thickening in turn.
  vis('.express', 43.5, 60);
  $('.express .l').forEach((l, i) => {
    const s = 43.5 + i * 0.42;
    tl.fromTo(l, { yPercent: 130, rotate: 9, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 3, ease: 'back.out(1.6)', immediateRender: true }, s);
    for (let k = 0; k < 3; k++) tl.to(l, { yPercent: -13, duration: 0.8, ease: 'sine.out' }, s + 4.2 + k * 2.6).to(l, { yPercent: 0, duration: 1.3, ease: 'sine.inOut' }, s + 5 + k * 2.6);
    tl.to(l, { yPercent: i % 2 ? -120 : 120, opacity: 0, duration: 2, ease: 'power2.in' }, 56.4 + i * 0.12);
  });
  tl.fromTo('.express p', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 2.6, ease: 'power2.out', immediateRender: true }, 47.4).to('.express p', { y: -40, opacity: 0, duration: 2 }, 56.6);
  tl.fromTo('.express .on', { x: -70, opacity: 0 }, { x: 0, opacity: 1, duration: 2.4, ease: 'power2.out', immediateRender: true }, 48.6).to('.express .on', { x: 50, opacity: 0, duration: 2 }, 56.8);
  // Photography: racked into focus, then left behind as the lens takes over.
  vis('.capture', 62.5, 72.4);
  tl.fromTo('.capture h2', { filter: 'blur(28px)', opacity: 0, scale: 1.16 }, { filter: 'blur(0px)', opacity: 1, scale: 1, duration: 3, ease: 'power2.out', immediateRender: true }, 62.5);
  tl.fromTo('.capture p, .capture .on', { filter: 'blur(12px)', opacity: 0 }, { filter: 'blur(0px)', opacity: 1, duration: 2, stagger: 0.7, ease: 'power2.out', immediateRender: true }, 64.2);
  tl.to('.capture h2, .capture p, .capture .on', { filter: 'blur(22px)', opacity: 0, scale: 1.1, duration: 2.3, ease: 'power2.in' }, 69.8);
  // The introduction: uncovered from the side of the portrait, and covered again as the camera goes back in.
  vis('.me', 75, 84);
  tl.fromTo('.me h2', { clipPath: 'inset(-20% -5% -25% 100%)', x: 90 }, { clipPath: 'inset(-20% -5% -25% -5%)', x: 0, duration: 2.2, ease: 'power3.out', immediateRender: true }, 75.4);
  tl.fromTo('.me p', { clipPath: 'inset(0 0 100% 0)', y: 24 }, { clipPath: 'inset(0 0 -10% 0)', y: 0, duration: 1.6, ease: 'power2.out', immediateRender: true }, 76.5);
  tl.to('.me h2', { clipPath: 'inset(-20% 100% -25% -5%)', x: -60, duration: 1.7, ease: 'power2.in' }, 82).to('.me p', { opacity: 0, duration: 1.2 }, 82);
  // Pulling back.
  tl.set('.finish', { opacity: 1, pointerEvents: 'auto' }, 89.5);
  tl.fromTo('.finish .line > span', { yPercent: 112 }, { yPercent: 0, duration: 3.4, stagger: 1.3, ease: 'power3.out', immediateRender: true }, 90);
  tl.fromTo('.finish .foot > *', { clipPath: 'inset(0 0 100% 0)', y: 26 }, { clipPath: 'inset(-10px -10px -10px -10px)', y: 0, duration: 2.6, stagger: 0.9, ease: 'power2.out', immediateRender: true }, 94);
}
