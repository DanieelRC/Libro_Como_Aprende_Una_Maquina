import { describe, it, expect } from 'vitest';
import { NET_LAYOUT, neuronPos, tubeRadius } from '../src/scenes/parts/network';
import { A09_NET, mlpForward } from '../src/ml/mlp';
import { A09_X2, a09Announce, a09Net } from '../src/scenes/builders/a09';

describe('network: medidas compartidas de la red 2-3-1', () => {
  it('tubeRadius(0) es el grosor mínimo', () => {
    expect(tubeRadius(0)).toBe(NET_LAYOUT.tubeMin);
  });

  it('tubeRadius(±2) es el grosor máximo y no depende del signo', () => {
    expect(tubeRadius(2)).toBe(NET_LAYOUT.tubeMax);
    expect(tubeRadius(-2)).toBe(NET_LAYOUT.tubeMax);
    expect(tubeRadius(5)).toBe(NET_LAYOUT.tubeMax);
  });

  it('tubeRadius es monótona en |w|', () => {
    let prev = -Infinity;
    for (let w = 0; w <= 3; w += 0.05) {
      const r = tubeRadius(w);
      expect(r).toBeGreaterThanOrEqual(prev);
      expect(tubeRadius(-w)).toBe(r);
      prev = r;
    }
    expect(tubeRadius(1)).toBeGreaterThan(tubeRadius(0.5));
  });

  it('neuronPos reparte las 3 neuronas ocultas simétricas respecto a y = 0', () => {
    const a = neuronPos(1, 0);
    const b = neuronPos(1, 1);
    const c = neuronPos(1, 2);
    expect(a.y).toBeCloseTo(-c.y, 12);
    expect(b.y).toBeCloseTo(0, 12);
    expect(a.y).not.toBeCloseTo(c.y, 6);
    expect(Math.abs(a.y - b.y)).toBeCloseTo(NET_LAYOUT.spacingY, 12);
    for (const p of [a, b, c]) expect(p.x).toBe(NET_LAYOUT.layerX[1]);
  });

  it('neuronPos: entradas simétricas, salida centrada y capas de izquierda a derecha', () => {
    expect(neuronPos(0, 0).y).toBeCloseTo(-neuronPos(0, 1).y, 12);
    expect(neuronPos(2, 0).y).toBeCloseTo(0, 12);
    expect(NET_LAYOUT.layerX[0]).toBeLessThan(NET_LAYOUT.layerX[1]);
    expect(NET_LAYOUT.layerX[1]).toBeLessThan(NET_LAYOUT.layerX[2]);
  });
});

describe('A-09', () => {
  it('x₂ fijo en 0.3 y la red de la escena es A09_NET', () => {
    expect(A09_X2).toBe(0.3);
    const f = mlpForward(a09Net(false), 0.5, A09_X2);
    expect(f.out).toBeCloseTo(mlpForward(A09_NET, 0.5, 0.3).out, 12);
  });

  it('sin sesgo, b1 y b2 valen 0 y la salida cambia', () => {
    const m = a09Net(true);
    expect([...m.b1]).toEqual([0, 0, 0]);
    expect(m.b2).toBe(0);
    expect([...m.W1]).toEqual([...A09_NET.W1]);
    const a = mlpForward(A09_NET, 0.5, A09_X2).out;
    const b = mlpForward(m, 0.5, A09_X2).out;
    expect(Math.abs(a - b)).toBeGreaterThan(0.01);
  });

  it('el anuncio da solo el efecto (la barra ya antepone «Valor de la entrada x₁ 0.50»)', () => {
    const out = mlpForward(A09_NET, 0.5, A09_X2).out;
    expect(a09Announce(out)).toBe(`la salida es ${out.toFixed(2)}`);
    expect(a09Announce(out)).toBe('la salida es 0.88');
  });

  it('a09Net(true) es una constante: no asigna una red nueva en cada llamada', () => {
    expect(a09Net(true)).toBe(a09Net(true));
  });

  it('NET_LAYOUT está congelado', () => {
    expect(Object.isFrozen(NET_LAYOUT)).toBe(true);
    expect(Object.isFrozen(NET_LAYOUT.layerX)).toBe(true);
  });
});
