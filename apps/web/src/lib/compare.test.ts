import { describe, expect, it } from "vitest";
import type { Asteroid } from "@nasa-explorer/shared";
import { compareDistance, compareSize, compareSpeed, count, explainAsteroid, explainRisk } from "@nasa-explorer/shared";

describe("count", () => {
  it("writes 2–10 in words and the rest in digits", () => {
    expect(count(2)).toBe("dos");
    expect(count(10)).toBe("diez");
    expect(count(1)).toBe("1");
    expect(count(11)).toBe("11");
    expect(count(1500)).toBe("1500"); // Spanish groups thousands from five digits on
  });
});

describe("compareDistance (in lunar distances)", () => {
  it.each([
    [8, "a 8 veces la distancia de la Luna"],
    [8.04, "a 8 veces la distancia de la Luna"],
    [2.46, "a 2,5 veces la distancia de la Luna"],
    [9.96, "a 10 veces la distancia de la Luna"],
    [16.7, "a 17 veces la distancia de la Luna"],
    [171.2, "a 171 veces la distancia de la Luna"],
    [1.5, "a 1,5 veces la distancia de la Luna"],
    [1.49, "más o menos a la distancia de la Luna"],
    [1, "más o menos a la distancia de la Luna"],
    [0.99, "más cerca que la Luna (a un 99 % de su distancia)"],
    [0.5, "más cerca que la Luna (a la mitad de su distancia)"],
    [0.12, "más cerca que la Luna (a un 12 % de su distancia)"],
    [0.001, "más cerca que la Luna (a un 1 % de su distancia)"],
  ])("%f LD -> %s", (lunar, text) => {
    expect(compareDistance(lunar)).toBe(text);
  });

  it("never invents a number for bad input", () => {
    expect(compareDistance(Number.NaN)).toBe("a una distancia desconocida");
    expect(compareDistance(-1)).toBe("a una distancia desconocida");
  });
});

describe("compareSize (meters)", () => {
  it.each([
    [2, "más pequeño que un auto"],
    [3.7, "del tamaño de un auto"],
    [4.5, "del tamaño de un auto"],
    [6.5, "algo más grande que un auto"],
    [9, "como dos autos"],
    [12, "del tamaño de un bus"],
    [20, "como dos buses"],
    [25, "del tamaño de una ballena azul"],
    [27, "del tamaño de una ballena azul"],
    [50, "como dos ballenas azules"],
    [60, "del tamaño de un avión jumbo"],
    [80, "del tamaño de un avión jumbo"],
    [105, "del tamaño de una cancha de fútbol"],
    [160, "algo más grande que una cancha de fútbol"],
    [210, "como dos canchas de fútbol"],
    [330, "del tamaño de la Torre Eiffel"],
    [700, "como dos Torres Eiffel"],
    [999, "como tres Torres Eiffel"],
    [1000, "de 1 km: como diez canchas de fútbol en fila"],
    [1600, "de unos 1,6 km: como 15 canchas de fútbol en fila"],
  ])("%f m -> %s", (m, text) => {
    expect(compareSize(m)).toBe(text);
  });

  it("handles bad input", () => {
    expect(compareSize(0)).toBe("de tamaño desconocido");
    expect(compareSize(Number.POSITIVE_INFINITY)).toBe("de tamaño desconocido");
  });
});

describe("compareSpeed (km/s)", () => {
  it("gives km/h and the time to the Moon", () => {
    expect(compareSpeed(21)).toBe("a 75.600 km/h: iría de la Tierra a la Luna en unas 5 horas");
    expect(compareSpeed(11.8)).toBe("a 42.500 km/h: iría de la Tierra a la Luna en unas 9 horas");
  });

  it("switches to minutes for very fast objects", () => {
    expect(compareSpeed(80)).toBe("a 288.000 km/h: iría de la Tierra a la Luna en 80 minutos");
  });

  it("handles bad input", () => {
    expect(compareSpeed(0)).toBe("a una velocidad desconocida");
  });
});

describe("explainRisk", () => {
  const base = { hazardous: false, diameterMinM: 50, diameterMaxM: 110, missDistanceLunar: 20 };

  it("explains the 'potentially hazardous' label without alarm", () => {
    const r = explainRisk({ ...base, hazardous: true, diameterMinM: 150, diameterMaxM: 330 });
    expect(r.level).toBe("watched");
    expect(r.title).toBe("Vigilado de cerca, no peligroso hoy");
    expect(r.text).toMatch(/no un aviso de choque/);
    expect(r.text).toMatch(/a 20 veces la distancia de la Luna/);
    expect(r.text).not.toMatch(/peligro inminente|alerta|impacto/i);
  });

  it("says small rocks would burn up in the atmosphere", () => {
    const r = explainRisk({ ...base, diameterMinM: 5, diameterMaxM: 12, missDistanceLunar: 0.3 });
    expect(r).toMatchObject({ level: "calm", title: "Sin riesgo" });
    expect(r.text).toMatch(/se desintegraría/);
  });

  it("is calm for ordinary passes", () => {
    const r = explainRisk(base);
    expect(r.level).toBe("calm");
    expect(r.text).not.toMatch(/desintegraría/);
  });
});

describe("explainAsteroid", () => {
  it("compares from the middle of the estimated size range", () => {
    const a: Asteroid = {
      id: "1", name: "2004 LY5", jplUrl: "", hazardous: false,
      diameterMinM: 150, diameterMaxM: 270, approachAt: "2026-12-17T03:18:00Z",
      velocityKmS: 21, missDistanceKm: 65_860_000, missDistanceLunar: 171.2,
    };
    expect(explainAsteroid(a)).toEqual({
      distance: "a 171 veces la distancia de la Luna",
      size: "como dos canchas de fútbol",
      speed: "a 75.600 km/h: iría de la Tierra a la Luna en unas 5 horas",
      risk: expect.objectContaining({ level: "calm" }),
    });
  });
});
