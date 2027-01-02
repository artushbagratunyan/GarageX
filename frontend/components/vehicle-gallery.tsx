"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

const vehicles = [
  { photo: "graphite", alt: "Graphite track coupe with a high rear wing and a red light bar" },
  { photo: "crimson", alt: "Crimson sports coupe with twin round taillights" },
  { photo: "ivory", alt: "Ivory classic fastback with chrome bumpers" },
];

export default function VehicleGallery() {
  const [index, setIndex] = useState(0);
  const reducedMotion = useReducedMotion();
  const count = vehicles.length;
  function change(offset: number) {
    setIndex((current) => (current + offset + count) % count);
  }

  return (
    <div role="group" aria-label="Vehicle gallery" aria-roledescription="carousel">
      <div className="gallery-art" aria-hidden>
        {vehicles.map(({ photo }, position) => (
          <motion.div
            key={photo}
            className="absolute inset-0"
            initial={false}
            animate={{ opacity: position === index ? 1 : 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.55 }}
          >
            <Image
              src={`/images/${photo}.webp`}
              alt=""
              fill
              unoptimized
              loading={position === 0 ? "eager" : "lazy"}
              fetchPriority={position === 0 ? "high" : "low"}
              className="object-contain"
            />
          </motion.div>
        ))}
      </div>
      <div className="gallery-controls flex items-center gap-3">
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {index + 1} of {count}. {vehicles[index].alt}
        </span>
        <div className="mr-3 flex items-center gap-3 text-xs font-semibold tabular-nums" aria-hidden>
          0{index + 1}
          <div className="h-0.5 w-20 bg-white/25">
            <div
              className="h-full bg-accent motion-safe:transition-[width] motion-safe:duration-500"
              style={{ width: `${((index + 1) / count) * 100}%` }}
            />
          </div>
          <span className="text-white/60">0{count}</span>
        </div>
        <button type="button" aria-label="Previous vehicle" onClick={() => change(-1)}>
          <ArrowLeft size={19} aria-hidden />
        </button>
        <button type="button" aria-label="Next vehicle" onClick={() => change(1)}>
          <ArrowRight size={19} aria-hidden />
        </button>
      </div>
    </div>
  );
}
