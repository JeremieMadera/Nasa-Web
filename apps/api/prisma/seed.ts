import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client.js";

// Source: NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet).
// Rotation is the sidereal period (negative = retrograde). Moon counts are the officially
// recognized ones and change as new moons are confirmed.
const planets: Prisma.PlanetCreateInput[] = [
  { slug: "mercury", order: 1, name: "Mercurio", type: "ROCKY", color: "#9C9A96",
    description: "El planeta más pequeño y el más cercano al Sol. No tiene atmósfera que retenga el calor, así que pasa de más de 400 °C de día a −170 °C de noche.",
    diameterKm: 4879, mass: 0.33, distanceFromSunMkm: 57.9, orbitalPeriodDays: 88, rotationPeriodHours: 1407.6, moons: 0, meanTemperatureC: 167, gravity: 3.7 },
  { slug: "venus", order: 2, name: "Venus", type: "ROCKY", color: "#E3BB76",
    description: "El planeta más caliente: su atmósfera densa de dióxido de carbono crea un efecto invernadero extremo. Gira al revés que casi todos los demás.",
    diameterKm: 12104, mass: 4.87, distanceFromSunMkm: 108.2, orbitalPeriodDays: 224.7, rotationPeriodHours: -5832.5, moons: 0, meanTemperatureC: 464, gravity: 8.9 },
  { slug: "earth", order: 3, name: "Tierra", type: "ROCKY", color: "#4F8FD6",
    description: "Nuestro hogar y el único lugar conocido con vida. Es el planeta rocoso más grande y el único con agua líquida estable en la superficie.",
    diameterKm: 12756, mass: 5.97, distanceFromSunMkm: 149.6, orbitalPeriodDays: 365.2, rotationPeriodHours: 23.9, moons: 1, meanTemperatureC: 15, gravity: 9.8 },
  { slug: "mars", order: 4, name: "Marte", type: "ROCKY", color: "#C1440E",
    description: "El planeta rojo, por el óxido de hierro de su suelo. Tiene el volcán más alto del sistema solar, el Monte Olimpo, y varios rovers lo exploran.",
    diameterKm: 6792, mass: 0.642, distanceFromSunMkm: 228, orbitalPeriodDays: 687, rotationPeriodHours: 24.6, moons: 2, meanTemperatureC: -65, gravity: 3.7 },
  { slug: "jupiter", order: 5, name: "Júpiter", type: "GAS_GIANT", color: "#C99E6E",
    description: "El planeta más grande: cabrían más de mil Tierras dentro. Su Gran Mancha Roja es una tormenta más ancha que nuestro planeta.",
    diameterKm: 142984, mass: 1898, distanceFromSunMkm: 778.5, orbitalPeriodDays: 4331, rotationPeriodHours: 9.9, moons: 95, meanTemperatureC: -110, gravity: 23.1 },
  { slug: "saturn", order: 6, name: "Saturno", type: "GAS_GIANT", color: "#E4CF9C",
    description: "Famoso por sus anillos de hielo y roca. Es tan poco denso que, en teoría, flotaría en agua.",
    diameterKm: 120536, mass: 568, distanceFromSunMkm: 1432, orbitalPeriodDays: 10747, rotationPeriodHours: 10.7, moons: 274, meanTemperatureC: -140, gravity: 9 },
  { slug: "uranus", order: 7, name: "Urano", type: "ICE_GIANT", color: "#9FD8E0",
    description: "Un gigante de hielo que gira tumbado de lado, con su eje inclinado casi 98°. Su color azul verdoso se debe al metano.",
    diameterKm: 51118, mass: 86.8, distanceFromSunMkm: 2867, orbitalPeriodDays: 30589, rotationPeriodHours: -17.2, moons: 28, meanTemperatureC: -195, gravity: 8.7 },
  { slug: "neptune", order: 8, name: "Neptuno", type: "ICE_GIANT", color: "#3F64C8",
    description: "El planeta más lejano y con los vientos más rápidos del sistema solar, de más de 2.000 km/h.",
    diameterKm: 49528, mass: 102, distanceFromSunMkm: 4515, orbitalPeriodDays: 59800, rotationPeriodHours: 16.1, moons: 16, meanTemperatureC: -200, gravity: 11 },
];

async function main() {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    for (const p of planets) {
      await prisma.planet.upsert({ where: { slug: p.slug }, create: p, update: p });
    }
    console.log(`Seeded ${planets.length} planets`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
