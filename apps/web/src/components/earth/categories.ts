/*
 * EONET categories -> label and color. Colors are the validated reference categorical
 * palette (dataviz skill), assigned once per category and never by rank, so a category
 * keeps its color whatever the filter. Rare categories share the neutral "Otros".
 */
export interface Category {
  id: string;
  label: string;
  color: string;
}

export const CATEGORIES: Category[] = [
  { id: "seaLakeIce", label: "Hielo marino y lacustre", color: "#257de0" },
  { id: "wildfires", label: "Incendios", color: "#f47230" },
  { id: "floods", label: "Inundaciones", color: "#00b894" },
  { id: "severeStorms", label: "Tormentas", color: "#f2a600" },
  { id: "volcanoes", label: "Volcanes", color: "#ee7fac" },
  { id: "earthquakes", label: "Terremotos", color: "#008a17" },
];

export const OTHER: Category = { id: "other", label: "Otros", color: "#8a8a8a" };

export const categoryOf = (id: string): Category => CATEGORIES.find((c) => c.id === id) ?? OTHER;
