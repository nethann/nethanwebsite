import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { anchors } from './Enclosure';
import { film } from './film';

/** Thin leader lines from the notes in the page to the parts they describe. */
export function Ties() {
  const { size } = useThree();
  const kit = useMemo(() => {
    const svg = document.getElementById('ties')!; svg.replaceChildren();
    return [...document.querySelectorAll<HTMLElement>('[data-note]')].map((el) => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.append(l); return { el, l, id: el.dataset.note! }; });
  }, []);
  useEffect(() => () => kit.forEach((k) => k.l.remove()), [kit]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const on = film.notes;
    let below = -1e3;
    kit.forEach((k, i) => {
      const o = THREE.MathUtils.clamp(on * 2.2 - i * 0.3, 0, 1), a = anchors[k.id];
      k.el.style.clipPath = `inset(0 0 0 ${(1 - o) * 100}%)`; k.el.style.visibility = o > 0.01 ? 'inherit' : 'hidden';
      if (!a || o < 0.01) { k.l.setAttribute('d', ''); return; }
      a.getWorldPosition(v).project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width, y = (0.5 - v.y * 0.5) * size.height;
      // Each note sits level with its part, unless the one above needs the room.
      const r = k.el.offsetHeight / 2, right = k.el.offsetLeft;
      const ny = Math.max(y, below + r); below = ny + r + 10;
      k.el.style.transform = `translateY(${ny - r}px)`;
      k.l.setAttribute('d', `M${x} ${y}L${x + (right - 34 - x) * o} ${y}L${x + (right - 12 - x) * o} ${y + (ny - y) * o}`);
    });
  });
  return null;
}
