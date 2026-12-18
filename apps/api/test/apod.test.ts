import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, json, mockFetch, resetDb } from "./helpers";
import { toApod, type RawApod } from "../src/routes/apod";

beforeEach(resetDb);

const ASSET = "https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2026/december/Nogales_Geminidas.jpeg";
const DYN = "https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/december/Nogales_Geminidas.jpeg";

// Trimmed from real science.nasa.gov/wp-json/wp/v2/apod-basic responses.
const image: RawApod = {
  date: "2026-12-17",
  title: "Geminids Between Winter Walnut Trees",
  media_type: "image",
  explanation:
    '<strong>Explanation:</strong> Do you <a href="https://example.org">make a wish</a> when you see a shooting star? Fifty&nbsp;wishes &amp; more.<br><strong>Gallery:</strong> <a href="#">Geminids 2026</a><br><strong>Tomorrow\'s picture:</strong> twin bursts?',
  credit: '<a href="https://www.instagram.com/eder_galway/">Eder Galway</a>',
  copyright: '<a href="https://www.instagram.com/eder_galway/">Eder Galway</a>',
  alt: "Colorful meteors streak the night sky between two bare trees.",
  url: "https://science.nasa.gov/image-article/apod-2026-december-17-geminids/",
  hdurl: ASSET,
  basic_html: `<a href="${DYN}"><IMG SRC="${DYN}" alt="Colorful meteors"></a>`,
};

const day = (date: string): RawApod => ({ ...image, date, title: `Day ${date}` });

describe("toApod (science.nasa.gov -> our Apod)", () => {
  it("image: web-sized picture, original as HD, small thumbnail, plain text", () => {
    expect(toApod(image)).toEqual({
      date: "2026-12-17",
      title: "Geminids Between Winter Walnut Trees",
      explanation: "Do you make a wish when you see a shooting star? Fifty wishes & more.",
      copyright: "Eder Galway",
      alt: "Colorful meteors streak the night sky between two bare trees.",
      mediaType: "image",
      url: DYN,
      hdUrl: ASSET,
      thumbnailUrl: `${DYN}?w=400&h=400&fit=crop`,
    });
  });

  it("old days whose hdurl is NASA's placeholder logo use the picture in the page", () => {
    const gif = "https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/1995/june/e_lens.gif";
    const a = toApod({
      ...image,
      date: "1995-06-16",
      hdurl: "https://assets.science.nasa.gov/content/dam/science/astro/programs/cosmic-origins/images/misc/news-thumbnail.png",
      alt: "See Explanation. Clicking on the picture will download the highest resolution version available.",
      copyright: undefined,
      basic_html: `<IMG SRC="${gif}" alt="See Explanation.">`,
    });
    expect(a.hdUrl).toBe(gif);
    expect(a.url).toBe(gif.replace("content/dam/", "dynamicimage/assets/"));
    expect(a.alt).toBeUndefined(); // the generic alt text is useless
    expect(a.copyright).toBeUndefined();
  });

  it("YouTube video: embed link (https) and YouTube's preview image", () => {
    const a = toApod({
      ...image,
      media_type: "video",
      copyright: "Video Credit &amp; Copyright: JL Dauvergne ; Music: Oro Aqua",
      hdurl: "https://assets.science.nasa.gov/content/dam/science/astro/programs/cosmic-origins/images/misc/news-thumbnail.png",
      basic_html: '<iframe width="960" height="540" src="//www.youtube.com/embed/QSXgDiS2H_A?rel=0" allowfullscreen></iframe>',
    });
    expect(a).toMatchObject({
      mediaType: "video",
      url: "https://www.youtube.com/embed/QSXgDiS2H_A?rel=0",
      thumbnailUrl: "https://img.youtube.com/vi/QSXgDiS2H_A/hqdefault.jpg",
      copyright: "JL Dauvergne ; Music: Oro Aqua",
    });
  });

  it("MP4 video: the file itself, with the still frame as preview", () => {
    const mp4 = "https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2026/december/transits_4K.mp4";
    const still = "https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2026/december/transits_4K.jpg";
    const a = toApod({ ...image, media_type: "video", hdurl: still, basic_html: `<video controls><source src="${mp4}" type="video/mp4"></video>` });
    expect(a.url).toBe(mp4);
    expect(a.thumbnailUrl).toBe(`${still.replace("content/dam/", "dynamicimage/assets/")}?w=400&h=400&fit=crop`);
  });

  it("Vimeo ('iframe' type): playable link, decoded, no preview", () => {
    const a = toApod({
      ...image,
      media_type: "iframe",
      hdurl: "https://assets.science.nasa.gov/content/dam/science/astro/programs/cosmic-origins/images/misc/news-thumbnail.png",
      basic_html: '<iframe src="https://player.vimeo.com/video/58385453?h=2f&#038;portrait=0"></iframe>',
    });
    expect(a).toMatchObject({ mediaType: "video", url: "https://player.vimeo.com/video/58385453?h=2f&portrait=0", thumbnailUrl: undefined });
  });

  it("never returns non-https media links", () => {
    const a = toApod({ ...image, hdurl: "javascript:alert(1)", basic_html: '<img src="javascript:alert(1)">' });
    expect(a.mediaType).toBe("other");
    expect(a.url).toMatch(/^https:\/\//);
  });
});

describe("GET /api/apod", () => {
  it("without a date returns the newest picture, from science.nasa.gov and without our NASA key", async () => {
    const fetch = mockFetch(() => json([image]));
    const res = await request(app).get("/api/apod");
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Geminids Between Winter Walnut Trees");

    const url = new URL(String(fetch.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe("https://science.nasa.gov/wp-json/wp/v2/apod-basic");
    expect(url.searchParams.get("per_page")).toBe("1");
    expect(url.searchParams.has("api_key")).toBe(false);
  });

  it("asks for one day as YYMMDD", async () => {
    const fetch = mockFetch(() => json(image));
    await request(app).get("/api/apod?date=2026-12-17").expect(200);
    expect(new URL(String(fetch.mock.calls[0][0])).pathname).toBe("/wp-json/wp/v2/apod-basic/261217");
  });

  it("a day with no picture is a 404", async () => {
    mockFetch(() => json({ code: "apod_basic_not_found", message: "APOD not found.", data: { status: 404 } }, 404));
    const res = await request(app).get("/api/apod?date=2026-12-18");
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("There is no picture for 2026-12-18");
  });

  it("rejects dates before the first APOD", async () => {
    expect((await request(app).get("/api/apod?date=1995-01-01")).status).toBe(400);
  });
});

describe("GET /api/apod/range", () => {
  it("fetches the second page when the range is longer than 25 days, newest first", async () => {
    const dates = Array.from({ length: 32 }, (_, i) => new Date(Date.UTC(2026, 11, 17 - i)).toISOString().slice(0, 10));
    const fetch = mockFetch((url) => {
      const page = Number(url.searchParams.get("page") ?? 1);
      return json((page === 1 ? dates.slice(0, 25) : dates.slice(25)).map(day));
    });
    const res = await request(app).get("/api/apod/range?start=2026-11-16&end=2026-12-17");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(32);
    expect(res.body[0].date).toBe("2026-12-17");
    expect(res.body.at(-1).date).toBe("2026-11-16");
    expect(fetch).toHaveBeenCalledTimes(2);
    const first = new URL(String(fetch.mock.calls[0][0]));
    expect([first.searchParams.get("date_from"), first.searchParams.get("date_to")]).toEqual(["261116", "261217"]);
  });

  it("short ranges need one request", async () => {
    const fetch = mockFetch(() => json(["2026-12-17", "2026-12-16"].map(day)));
    const res = await request(app).get("/api/apod/range?start=2026-12-16&end=2026-12-17");
    expect(res.body).toHaveLength(2);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects ranges over 31 days", async () => {
    expect((await request(app).get("/api/apod/range?start=2026-10-01&end=2026-12-17")).status).toBe(400);
  });
});
