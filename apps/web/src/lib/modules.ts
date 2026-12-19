export interface NavItem {
  path: string;
  title: string;
}

/** What the app is for: the two main views. */
export const PRIMARY: NavItem[] = [
  { path: "/", title: "Esta noche" },
  { path: "/asteroides", title: "Lo que pasa cerca" },
];

export interface ModuleInfo extends NavItem {
  n: string;
  desc: string;
  card: string; // tailwind classes for the colored card
}

/** "Explorar más": the original NASA sections, secondary to the main purpose. */
export const MODULES: ModuleInfo[] = [
  { n: "01", path: "/sistema-solar", title: "Sistema Solar", desc: "Los planetas en 3D, con tamaños y distancias.", card: "bg-mustard text-ink" },
  { n: "02", path: "/astronomia", title: "Astronomía", desc: "La imagen astronómica del día y su archivo.", card: "bg-white text-ink" },
  { n: "03", path: "/tierra", title: "Tierra", desc: "La Tierra entera desde el espacio y sus fenómenos naturales.", card: "bg-teal text-white" },
  { n: "04", path: "/marte", title: "Marte", desc: "Fotos de los rovers por misión, fecha y cámara.", card: "bg-rust text-white" },
];
