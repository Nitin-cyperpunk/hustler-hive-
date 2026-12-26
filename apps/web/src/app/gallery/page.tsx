import type { Metadata } from "next";
import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getPublishedGalleryImages } from "@/lib/supabase/queries";
import { storageUrl } from "@/lib/storage";
import { ICONS, TEXTURES } from "@/lib/assets";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://hustlerhive.vercel.app";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Photos and moments from Hustlers Hive events, workshops, and community gatherings.",
  alternates: { canonical: `${SITE_URL}/gallery` },
};

export const revalidate = 60;

export default async function GalleryPage() {
  const images = await getPublishedGalleryImages();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="relative py-16 sm:py-24">
          <style>{`
            @keyframes gallery-arrive { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
            @media (prefers-reduced-motion: reduce) { .gallery-card { animation: none !important; transition: none !important; } }
          `}</style>
          <div
            className="pointer-events-none absolute inset-0 opacity-10"
            style={{ backgroundImage: `url(${TEXTURES.darkGrain})`, backgroundSize: "cover" }}
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Image
                src={ICONS.features.gallery}
                alt=""
                width={24}
                height={24}
                className="h-6 w-6"
                style={{ filter: "invert(78%) sepia(47%) saturate(1000%) hue-rotate(150deg) brightness(100%)" }}
              />
              <p className="text-sm font-semibold uppercase tracking-widest text-brand-cyan">
                Gallery
              </p>
            </div>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Moments from the Hive
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-brand-muted">
              Snapshots from our events, workshops, and community gatherings.
            </p>

            {images.length === 0 ? (
              <div className="mt-16 rounded-xl border border-dashed border-brand-border p-16 text-center">
                <ImageIcon className="mx-auto h-12 w-12 text-brand-muted/40" />
                <p className="mt-4 text-lg text-brand-muted">
                  Gallery coming soon. Stay tuned for photos from our events!
                </p>
              </div>
            ) : (
              <div className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
                {images.map((img, index) => (
                  <div
                    key={img.id}
                    className="gallery-card group relative mb-5 inline-block w-full break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-brand-surface shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-1 hover:border-brand-cyan/40 hover:shadow-xl hover:shadow-brand-cyan/10"
                    style={{ animation: `gallery-arrive 500ms ease-out ${Math.min(index, 8) * 55}ms both` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={storageUrl("community-media", img.storage_path)}
                      alt={img.alt_text || "Community photo"}
                      className="block h-auto w-full transition duration-500 group-hover:scale-[1.025] group-hover:brightness-105"
                      loading="lazy"
                    />
                    {(img.caption || img.alt_text) && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-4 pb-4 pt-12 opacity-90 transition duration-300 group-hover:opacity-100">
                        <p className="text-sm font-medium leading-relaxed text-white">
                          {img.caption || img.alt_text}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
