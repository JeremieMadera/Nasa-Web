export const env = {
  port: Number(process.env.PORT ?? 3000),
  nasaApiKey: process.env.NASA_API_KEY ?? "DEMO_KEY",
};

if (env.nasaApiKey === "DEMO_KEY") {
  console.warn("[env] NASA_API_KEY not set, using DEMO_KEY (rate-limited). Get a free key at https://api.nasa.gov");
}
