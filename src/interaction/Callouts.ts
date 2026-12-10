// Llamadas numeradas manuscritas con líneas guía hacia cada pieza (RF-25).
// Son botones del DOM: enfocables con Tab y con nombre accesible (RNF-06).
import * as THREE from 'three';
import type { SceneBase } from '../scenes/SceneBase';

const SVGNS = 'http://www.w3.org/2000/svg';
/** Distancia mínima entre los centros de dos llamadas (cada una es un blanco táctil de 36 px). */
const MIN_GAP = 42;

export class Callouts {
  readonly el: HTMLDivElement;
  private svg: SVGSVGElement;
  private labels = new Map<string, { btn: HTMLButtonElement; line: SVGLineElement; extra: HTMLSpanElement }>();
  private linkLine: SVGLineElement;
  private linkNote: HTMLDivElement;
  private link: { from: string; to: string } | null = null;
  private scene: SceneBase | null = null;
  /** Solo se muestran las llamadas de las piezas que pasan el filtro (explorador: un sistema). */
  filter: ((id: string) => boolean) | null = null;
  private v = new THREE.Vector3();
  private c = new THREE.Vector3();
  /** Posiciones de las llamadas visibles en este cuadro (reutilizadas, sin asignar por cuadro). */
  private placed: { l: { btn: HTMLButtonElement; line: SVGLineElement }; ax: number; ay: number; x: number; y: number }[] = [];

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'callouts';
    this.svg = document.createElementNS(SVGNS, 'svg');
    this.svg.setAttribute('class', 'callout-lines');
    this.svg.setAttribute('aria-hidden', 'true');
    this.linkLine = document.createElementNS(SVGNS, 'line');
    this.linkLine.setAttribute('class', 'equiv-line');
    this.svg.appendChild(this.linkLine);
    this.linkNote = document.createElement('div');
    this.linkNote.className = 'equiv-note hand';
    this.el.append(this.svg, this.linkNote);
    parent.appendChild(this.el);
  }

  set(scene: SceneBase, numberOf: (id: string) => number, onClick: (id: string) => void, onHover: (id: string | null) => void): void {
    this.clear();
    this.scene = scene;
    for (const p of scene.parts.values()) {
      const btn = document.createElement('button');
      btn.className = 'callout hand';
      btn.type = 'button';
      const num = document.createElement('span');
      num.className = 'num';
      const extra = document.createElement('span');
      extra.className = 'extra';
      btn.append(num, extra);
      btn.addEventListener('click', () => onClick(p.id));
      btn.addEventListener('pointerenter', () => onHover(p.id));
      btn.addEventListener('pointerleave', () => onHover(null));
      btn.addEventListener('focus', () => onHover(p.id));
      btn.addEventListener('blur', () => onHover(null));
      const line = document.createElementNS(SVGNS, 'line');
      line.setAttribute('class', 'guide');
      this.svg.appendChild(line);
      this.el.appendChild(btn);
      this.labels.set(p.id, { btn, line, extra });
    }
    this.renumber(numberOf);
  }

  renumber(numberOf: (id: string) => number): void {
    if (!this.scene) return;
    for (const [id, l] of this.labels) {
      const n = numberOf(id);
      const name = this.scene.parts.get(id)!.def.name;
      (l.btn.firstChild as HTMLSpanElement).textContent = String(n);
      const extra = this.scene.calloutExtra(id);
      l.extra.textContent = extra ?? '';
      l.btn.setAttribute('aria-label', `${n}. ${name}${extra ? `: ${extra}` : ''}`);
    }
  }

  setHighlight(id: string | null): void {
    for (const [pid, l] of this.labels) l.btn.classList.toggle('on', pid === id);
  }

  setLink(from: string | null, to?: string, note?: string): void {
    this.link = from && to ? { from, to } : null;
    this.linkLine.style.display = this.link ? 'inline' : 'none';
    this.linkNote.style.display = this.link ? 'block' : 'none';
    this.linkNote.textContent = note ?? '';
  }

  update(camera: THREE.Camera, w: number, h: number): void {
    const s = this.scene;
    if (!s) return;
    s.root.getWorldPosition(this.c);
    this.c.y += 0.2 * s.root.scale.y;
    this.c.project(camera);
    const cx = (this.c.x * 0.5 + 0.5) * w;
    const cy = (-this.c.y * 0.5 + 0.5) * h;
    const visible = s.root.scale.y > s.fitScale * 0.95 && Math.abs(s.root.rotation.x) < 0.15;
    const placed = this.placed;
    let n = 0;
    for (const [id, l] of this.labels) {
      const show = visible && s.isPresent(id) && s.calloutShown(id) && (!this.filter || this.filter(id));
      l.btn.style.display = show ? '' : 'none';
      l.line.style.display = show ? '' : 'none';
      if (!show) continue;
      s.anchorWorld(id, this.v).project(camera);
      const ax = (this.v.x * 0.5 + 0.5) * w;
      const ay = (-this.v.y * 0.5 + 0.5) * h;
      const fixed = s.calloutDir(id);
      let dx = fixed ? fixed.x : ax - cx;
      let dy = fixed ? fixed.y : ay - cy;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const p = placed[n] ?? (placed[n] = { l, ax: 0, ay: 0, x: 0, y: 0 });
      p.l = l;
      p.ax = ax;
      p.ay = ay;
      p.x = ax + dx * 46;
      p.y = ay + dy * 46 - 6;
      n++;
    }
    // Llamadas demasiado juntas se empujan entre sí hasta quedar a MIN_GAP (centro a centro).
    for (let it = 0; it < 6; it++)
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const a = placed[i];
          const b = placed[j];
          let ex = b.x - a.x;
          let ey = b.y - a.y;
          const d = Math.hypot(ex, ey);
          if (d >= MIN_GAP) continue;
          if (d < 1e-3) {
            ex = 0;
            ey = 1;
          } else {
            ex /= d;
            ey /= d;
          }
          const push = (MIN_GAP - d) / 2;
          a.x -= ex * push;
          a.y -= ey * push;
          b.x += ex * push;
          b.y += ey * push;
        }
    for (let i = 0; i < n; i++) {
      const { l, ax, ay } = placed[i];
      const lx = THREE.MathUtils.clamp(placed[i].x, 18, w - 18);
      const ly = THREE.MathUtils.clamp(placed[i].y, 18, h - 18);
      const len = Math.hypot(lx - ax, ly - ay) || 1;
      const dx = (lx - ax) / len;
      const dy = (ly - ay) / len;
      l.btn.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -50%)`;
      l.btn.classList.toggle('left', dx < -0.2);
      l.line.setAttribute('x1', String(lx - dx * 12));
      l.line.setAttribute('y1', String(ly - dy * 12));
      l.line.setAttribute('x2', String(ax));
      l.line.setAttribute('y2', String(ay));
    }
    if (this.link && visible) {
      const a = s.anchorWorld(this.link.from, new THREE.Vector3()).project(camera);
      const b = s.anchorWorld(this.link.to, new THREE.Vector3()).project(camera);
      const x1 = (a.x * 0.5 + 0.5) * w;
      const y1 = (-a.y * 0.5 + 0.5) * h;
      const x2 = (b.x * 0.5 + 0.5) * w;
      const y2 = (-b.y * 0.5 + 0.5) * h;
      this.linkLine.setAttribute('x1', String(x1));
      this.linkLine.setAttribute('y1', String(y1));
      this.linkLine.setAttribute('x2', String(x2));
      this.linkLine.setAttribute('y2', String(y2));
      this.linkNote.style.transform = `translate(${(x1 + x2) / 2}px, ${(y1 + y2) / 2 - 34}px) translate(-50%, -50%) rotate(-3deg)`;
    }
  }

  clear(): void {
    for (const l of this.labels.values()) {
      l.btn.remove();
      l.line.remove();
    }
    this.labels.clear();
    this.placed.length = 0;
    this.scene = null;
    this.setLink(null);
  }
}
