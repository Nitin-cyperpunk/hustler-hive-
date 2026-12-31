import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { NASHIK, TEXTURES, ILLUSTRATIONS } from "@/lib/assets";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://hustlerhive.vercel.app";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about Hustlers Hive — a student-driven technology community rooted in Nashik, Maharashtra.",
  alternates: { canonical: `${SITE_URL}/about` },
};

const values = [
  {
    title: "Student-Led",
    desc: "Students organize and lead our community events.",
    color: "text-brand-cyan",
  },
  {
    title: "Open Source",
    desc: "We create opportunities for students to explore and contribute to open source.",
    color: "text-brand-yellow",
  },
  {
    title: "Inclusive",
    desc: "We welcome students with different levels of experience.",
    color: "text-brand-cyan",
  },
  {
    title: "Nashik-First",
    desc: "We host student tech events in Nashik and connect with the wider developer community.",
    color: "text-brand-yellow",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden py-20 sm:py-28">
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{ backgroundImage: `url(${TEXTURES.darkGrain})`, backgroundSize: "cover" }}
          />
          <Image
            src={ILLUSTRATIONS.circleDoodle}
            alt=""
            width={120}
            height={100}
            className="pointer-events-none absolute right-6 top-16 w-20 opacity-10 sm:w-28"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-cyan">
              About Us
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              A community built on{" "}
              <span className="text-brand-cyan">curiosity</span> &amp;{" "}
              <span className="text-brand-yellow">collaboration</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-brand-muted">
              A student-led technology community based in Nashik, India.
            </p>
          </div>
        </section>

        {/* Mission */}
        <section className="bg-brand-bg-secondary py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">
                  Our Mission
                </h2>
                <p className="mt-4 leading-relaxed text-brand-muted">
                  We organize hands-on technology events in Nashik where
                  students can learn, collaborate, and build projects.
                </p>
                <div className="mt-7 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  {values.map((value) => (
                    <div key={value.title}>
                      <h3 className={`text-sm font-semibold ${value.color}`}>
                        {value.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-brand-muted">
                        {value.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Nashik connection */}
        <section className="relative overflow-hidden py-16 sm:py-24">
          <Image
            src={ILLUSTRATIONS.nashikHills}
            alt=""
            width={1000}
            height={360}
            className="pointer-events-none absolute bottom-0 left-0 w-full opacity-5"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="relative overflow-hidden rounded-xl">
                <Image
                  src={NASHIK.kalaramTemple}
                  alt="AI-generated cinematic view of Kalaram Temple, Nashik"
                  width={600}
                  height={400}
                  className="h-80 w-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-brand-bg/60 to-transparent" />
              </div>
              <div>
                <Image
                  src={ILLUSTRATIONS.templeLineArt}
                  alt=""
                  width={60}
                  height={60}
                  className="mb-4 opacity-30"
                  aria-hidden="true"
                />
                <h2 className="text-3xl font-bold tracking-tight">
                  Rooted in <span className="text-brand-yellow">Nashik</span>
                </h2>
                <p className="mt-4 leading-relaxed text-brand-muted">
                  We bring Nashik students together to learn, build projects, and
                  connect with the wider technology community.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden py-16 sm:py-20">
          <div
            className="pointer-events-none absolute inset-0 opacity-10"
            style={{ backgroundImage: `url(${TEXTURES.yellowGlow})`, backgroundSize: "cover" }}
          />
          <Image
            src={ILLUSTRATIONS.stars}
            alt=""
            width={100}
            height={70}
            className="pointer-events-none absolute left-8 top-8 opacity-10"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight">
              Build with us.
            </h2>
            <div className="mt-7">
              <Link
                href="/community"
                className="group inline-flex items-center gap-2 rounded-lg bg-brand-cyan px-6 py-3 text-sm font-semibold text-brand-bg transition-all hover:shadow-lg hover:shadow-brand-cyan/20"
              >
                Join the Community
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
