"use client";
import { PointerLight } from "@/components/motion/pointer-light";
import Image from "next/image";
import { siteConfig } from "@/lib/site-config";
import { ArrowDown, ArrowUpRight } from "lucide-react";
export function Hero() {
  return (
    <section className="intro">
      <PointerLight local />
      <div className="bio">
        <p className="eyebrow">Full-stack developer · India</p>
        <h1>
          Shriyash
          <br />
          Sahu<span>.</span>
        </h1>
        <p className="lede">
          I build web apps and AI tools while studying computer science at VIT
          Bhopal.
        </p>
        <div className="flex gap-3 flex-wrap">
          <a className="pill primary" href="#portfolio">
            Explore work <ArrowDown size={17} />
          </a>
          <a className="pill" href={siteConfig.resumePdf}>
            Résumé <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
      <div className="portrait">
        <Image
          priority
          src="/profile/shriyash-sahu.png"
          alt="Shriyash Sahu"
          fill
          sizes="(max-width: 760px) 100vw, 50vw"
          className="object-cover object-top"
        />
      </div>
    </section>
  );
}
