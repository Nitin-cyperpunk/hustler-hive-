import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getSiteSettings } from "@/lib/supabase/queries";
import { ICONS, TEXTURES } from "@/lib/assets";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://hustlerhive.vercel.app";

export const metadata: Metadata = {
  title: "Community",
  description:
    "Join Hustlers Hive — connect with student developers, designers, and builders in Nashik.",
  alternates: { canonical: `${SITE_URL}/community` },
};

export const revalidate = 60;

function getValidWhatsAppInvite(value?: string): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    const allowedHosts = ["chat.whatsapp.com", "wa.me"];
    return url.protocol === "https:" && allowedHosts.includes(url.hostname)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

const socialChannels = [
  {
    key: "linkedin",
    label: "LinkedIn",
    description: "Community news and event updates.",
    icon: ICONS.social.linkedin,
  },
  {
    key: "x",
    label: "X",
    description: "Short updates from the community.",
    icon: ICONS.social.x,
  },
] as const;

export default async function CommunityPage() {
  const settings = await getSiteSettings();
  const whatsappUrl = getValidWhatsAppInvite(settings.whatsapp_invite_url);
  const socials = settings.social_links ?? {};

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden py-16 sm:py-20">
          <div
            className="pointer-events-none absolute inset-0 opacity-10"
            style={{ backgroundImage: `url(${TEXTURES.cyanGlow})`, backgroundSize: "cover" }}
          />
          <div className="pointer-events-none absolute inset-0 bg-brand-bg/80" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-cyan">
              Community
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Join the <span className="text-brand-cyan">Hive</span>
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-brand-muted">
              {settings.community_intro ||
                "Connect with Nashik students who are learning, building, and sharing ideas in tech."}
            </p>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex items-center gap-2 rounded-lg bg-brand-cyan px-6 py-3 text-sm font-semibold text-brand-bg transition-colors hover:bg-cyan-300"
              >
                <MessageCircle className="h-4 w-4" />
                Join the Community
                <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <p className="mt-6 text-sm text-brand-muted">
                The WhatsApp invite is unavailable right now. Please use the
                contact page to request access.
                <Link className="ml-1 text-brand-cyan hover:underline" href="/contact">
                  Contact us
                </Link>
              </p>
            )}
          </div>
        </section>

        <section id="channels" className="bg-brand-bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold">Follow the community</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {socialChannels.map((channel) => {
                const url = socials[channel.key];
                if (!url) return null;

                return (
                  <a
                    key={channel.key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between rounded-xl border border-brand-border bg-brand-surface/40 p-5 transition-colors hover:border-brand-cyan/30"
                  >
                    <span className="flex items-center gap-4">
                      <Image
                        src={channel.icon}
                        alt=""
                        width={22}
                        height={22}
                        className="h-[22px] w-[22px]"
                      />
                      <span>
                        <span className="block font-semibold">{channel.label}</span>
                        <span className="mt-1 block text-sm text-brand-muted">
                          {channel.description}
                        </span>
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-brand-muted transition-colors group-hover:text-brand-cyan" />
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
