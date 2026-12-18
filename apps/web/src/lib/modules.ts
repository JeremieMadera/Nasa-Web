export interface ModuleInfo {
  n: string;
  path: string;
  title: string;
  desc: string;
  card: string; // tailwind classes for the colored card
}

export const MODULES: ModuleInfo[] = [
  { n: "01", path: "/astronomia", title: "Astronomía", desc: "La imagen del día, estrellas, galaxias y el archivo.", card: "bg-white text-ink" },
  { n: "02", path: "/sistema-solar", title: "Sistema Solar", desc: "Los planetas en 3D, con tamaños y distancias.", card: "bg-mustard text-ink" },
  { n: "03", path: "/marte", title: "Marte", desc: "Fotos de los rovers por misión, fecha y cámara.", card: "bg-rust text-white" },
  { n: "04", path: "/tierra", title: "Tierra", desc: "Imágenes satelitales y fenómenos naturales.", card: "bg-teal text-white" },
  { n: "05", path: "/asteroides", title: "Asteroides", desc: "Objetos cercanos: tamaño, velocidad y distancia.", card: "bg-ink text-cream" },
];
