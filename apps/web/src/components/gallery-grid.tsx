"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { storageUrl } from "@/lib/storage";

type GalleryPhoto = {
  id: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  category: string;
};

export function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const categories = [...new Set(photos.map((photo) => photo.category).filter(Boolean))];
  const [category, setCategory] = useState("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const visiblePhotos = category === "all" ? photos : photos.filter((photo) => photo.category === category);
  const activePhoto = activeIndex === null ? null : visiblePhotos[activeIndex];

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") setActiveIndex((index) => index === null ? null : (index + 1) % visiblePhotos.length);
      if (event.key === "ArrowLeft") setActiveIndex((index) => index === null ? null : (index - 1 + visiblePhotos.length) % visiblePhotos.length);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, visiblePhotos.length]);

  return (
    <>
      <div className="mt-10 flex flex-wrap items-center gap-2" aria-label="Filter gallery by category">
        <button type="button" aria-pressed={category === "all"} onClick={() => { setCategory("all"); setActiveIndex(null); }} className={`rounded-full border px-4 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan ${category === "all" ? "border-brand-cyan bg-brand-cyan/10 text-brand-cyan" : "border-brand-border text-brand-muted hover:border-brand-cyan/40 hover:text-brand-text"}`}>All photos <span className="ml-1 text-xs opacity-70">{photos.length}</span></button>
        {categories.map((item) => {
          const count = photos.filter((photo) => photo.category === item).length;
          return <button key={item} type="button" aria-pressed={category === item} onClick={() => { setCategory(item); setActiveIndex(null); }} className={`rounded-full border px-4 py-2 text-sm capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan ${category === item ? "border-brand-cyan bg-brand-cyan/10 text-brand-cyan" : "border-brand-border text-brand-muted hover:border-brand-cyan/40 hover:text-brand-text"}`}>{item.replaceAll("_", " ")} <span className="ml-1 text-xs opacity-70">{count}</span></button>;
        })}
      </div>
      <p className="mt-5 text-xs uppercase tracking-[0.18em] text-brand-muted">{visiblePhotos.length} {visiblePhotos.length === 1 ? "photo" : "photos"}</p>
      <div className="mt-4 columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
        {visiblePhotos.map((photo, index) => (
          <button key={photo.id} type="button" onClick={() => setActiveIndex(index)} aria-label={`Open photo: ${photo.caption || photo.alt_text || "Community photo"}`} className="gallery-card group relative mb-5 inline-block w-full break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-brand-surface text-left shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-1 hover:border-brand-cyan/40 hover:shadow-xl hover:shadow-brand-cyan/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={storageUrl("community-media", photo.storage_path)} alt={photo.alt_text || photo.caption || "Community photo"} className="block h-auto w-full transition duration-500 group-hover:scale-[1.025] group-hover:brightness-105" loading="lazy" />
            {(photo.caption || photo.category) && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-4 pb-4 pt-12 opacity-90 transition duration-300 group-hover:opacity-100"><span className="mb-2 inline-block rounded-full border border-white/20 bg-black/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-brand-cyan">{photo.category.replaceAll("_", " ")}</span>{photo.caption && <span className="block text-sm font-medium leading-relaxed text-white">{photo.caption}</span>}</span>}
          </button>
        ))}
      </div>
      {activePhoto && <div role="dialog" aria-modal="true" aria-label="Gallery photo viewer" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm" onClick={() => setActiveIndex(null)}>
        <button type="button" aria-label="Close photo viewer" onClick={() => setActiveIndex(null)} className="absolute right-4 top-4 rounded-full border border-white/20 bg-white/10 p-3 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"><X className="h-5 w-5" /></button>
        <button type="button" aria-label="Previous photo" onClick={(event) => { event.stopPropagation(); setActiveIndex((activeIndex! - 1 + visiblePhotos.length) % visiblePhotos.length); }} className="absolute left-3 z-10 rounded-full border border-white/20 bg-white/10 p-3 text-white hover:bg-white/20 sm:left-8"><ChevronLeft className="h-5 w-5" /></button>
        <figure className="flex max-h-full max-w-6xl flex-col items-center gap-4" onClick={(event) => event.stopPropagation()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={storageUrl("community-media", activePhoto.storage_path)} alt={activePhoto.alt_text || activePhoto.caption || "Community photo"} className="max-h-[82vh] max-w-full rounded-xl object-contain shadow-2xl" />
          {(activePhoto.caption || activePhoto.category) && <figcaption className="text-center text-sm text-white"><span className="capitalize text-brand-cyan">{activePhoto.category.replaceAll("_", " ")}</span>{activePhoto.caption && <span className="ml-2 text-white/80">{activePhoto.caption}</span>}</figcaption>}
        </figure>
        <button type="button" aria-label="Next photo" onClick={(event) => { event.stopPropagation(); setActiveIndex((activeIndex! + 1) % visiblePhotos.length); }} className="absolute right-3 z-10 rounded-full border border-white/20 bg-white/10 p-3 text-white hover:bg-white/20 sm:right-8"><ChevronRight className="h-5 w-5" /></button>
      </div>}
    </>
  );
}
