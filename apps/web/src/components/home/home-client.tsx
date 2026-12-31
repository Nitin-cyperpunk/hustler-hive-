"use client";

import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { HeroSection } from "@/components/hero";

export function HomeClient({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SmoothScroll>
      {/* 1. Hero */}
      <HeroSection />
      {/* Events + Projects (passed as children from server component) */}
      {children}
    </SmoothScroll>
  );
}
