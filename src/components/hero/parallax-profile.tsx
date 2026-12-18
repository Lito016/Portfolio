'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';

/**
 * Profile image with subtle parallax: the image shifts upward as the user
 * scrolls down, creating depth separation from the text column. The effect
 * is disabled under prefers-reduced-motion.
 */
export function ParallaxProfileImage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });

  // Image moves up by 40px as section scrolls out of view
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -40]);
  // Subtle scale-down as it exits (0.98 at the end)
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 0.96]);
  // Slight rotation for organic feel
  const rotate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -2]);

  return (
    <div ref={ref} className="shrink-0">
      {/* The source art is a bust cutout on transparency (alpha bbox 338x403 in a
          500x500 canvas, ratio ~0.84). A matching 5:6 frame with object-cover keeps
          the whole bust inside it, and the hairline anchors what would otherwise
          read as a head floating in the hero. */}
      <motion.div
        className="relative h-[240px] w-[200px] overflow-hidden rounded-[8px] border border-[var(--rule)] md:h-[288px] md:w-[240px]"
        style={{ y, scale, rotate }}
      >
        <Image
          src="/profile.png"
          alt="Portrait of Manolito Almaden Jr."
          fill
          className="object-cover object-center"
          priority
          sizes="(max-width: 767px) 200px, 240px"
        />
      </motion.div>
    </div>
  );
}
