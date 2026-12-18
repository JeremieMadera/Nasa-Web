import { Link } from "react-router";
import { api } from "../lib/api";
import { formatDots } from "../lib/dates";
import { useFetch } from "../hooks/useFetch";
import { ApodMedia } from "../components/ApodMedia";
import { ApodText } from "../components/ApodText";
import { ModuleGrid } from "../components/ModuleGrid";
import { ErrorBox, Skeleton } from "../components/Status";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { apodFavorite } from "../favorites/items";

export function HomePage() {
  const { data: apod, error, loading, retry } = useFetch("apod:today", (signal) => api.apod(undefined, signal));

  return (
    <div className="flex flex-col gap-16">
      <section className="flex flex-wrap items-center gap-12">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-[22px]">
          <p className="m-0 self-start rounded-full border-2 border-ink px-3.5 py-1.5 font-mono text-[13px]">
            IMAGEN DEL DÍA{apod ? ` · ${formatDots(apod.date)}` : ""}
          </p>

          {error ? (
            <>
              <h1 className="m-0 text-5xl font-extrabold leading-[0.95] tracking-[-0.035em] text-balance md:text-[80px]">
                Explora el espacio con datos de la NASA
              </h1>
              <ErrorBox message={error} onRetry={retry} />
            </>
          ) : loading && !apod ? (
            <>
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-28 w-4/5" />
            </>
          ) : apod ? (
            <>
              <h1 className="m-0 text-5xl font-extrabold leading-[0.95] tracking-[-0.035em] text-balance md:text-[80px]">
                {apod.title}
              </h1>
              <ApodText apod={apod} />
              <div className="flex flex-wrap gap-3">
                <a href={apod.hdUrl ?? apod.url} target="_blank" rel="noreferrer" className="btn-retro bg-rust text-white">
                  Ver en HD
                </a>
                <Link to="/astronomia" className="btn-retro bg-mustard text-ink">
                  Ver archivo
                </Link>
                <FavoriteButton item={apodFavorite(apod)} />
              </div>
            </>
          ) : null}
        </div>

        <div className="flex flex-[1_1_460px] justify-center">
          <ApodMedia apod={apod} shape="circle" />
        </div>
      </section>

      <ModuleGrid />
    </div>
  );
}
