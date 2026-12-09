/**
 * EnhancedPortfolioCard.jsx
 * Immersive portfolio card with editorial styling and elegant reveals
 */

import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
  fadeInUpVariants,
  imageParallaxVariants,
  EASING,
  hoverScaleVariants,
} from "@/components/site/MotionVariants";
import { FadeIn } from "@/components/site/Motion";

export default function EnhancedPortfolioCard({
  project,
  index,
  className = "",
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 20%"],
  });

  // Subtle parallax effect
  const imageY = useTransform(scrollYProgress, [0, 1], [40, -40]);
  const cardOpacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0.3]);

  return (
    <FadeIn delay={index * 0.08} className={className}>
      <Link
        ref={ref}
        to={`/portfolio/${project.slug}`}
        className="group block h-full"
        data-testid={`enhanced-project-card-${project.slug}`}
      >
        {/* Container with border */}
        <motion.div
          style={{ opacity: cardOpacity }}
          className="relative h-full border border-[#0B0B0D]/10 transition-all duration-500 group-hover:border-[#C9A86A]/40 group-hover:shadow-[0_12px_40px_rgba(201,168,106,0.08)]"
        >
          {/* Image wrapper with parallax */}
          <div className="relative overflow-hidden bg-[#E6E0D8]">
            <motion.div
              style={{ y: imageY }}
              className="relative h-full"
            >
              <motion.img
                src={project.cover_image}
                alt={project.title}
                className="h-full w-full object-cover"
                loading="lazy"
                initial={{ scale: 1.08 }}
                whileInView={{ scale: 1 }}
                transition={{ duration: 1.2, ease: EASING.smooth }}
                viewport={{ once: true, margin: "-100px" }}
              />
            </motion.div>

            {/* Image overlay gradient */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: index * 0.1 }}
              className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/40 via-[#0B0B0D]/10 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              viewport={{ once: true }}
            />

            {/* Aspect ratio indicator */}
            <div
              className="absolute inset-0"
              style={{
                aspectRatio:
                  index % 3 === 2 ? "16/9" : index % 3 === 1 ? "4/3" : "4/5",
              }}
            />
          </div>

          {/* Content section */}
          <div className="relative border-t border-[#0B0B0D]/10 bg-[#F7F5F2] p-6 transition-colors duration-300 group-hover:bg-[#F7F5F2]">
            {/* Meta information */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: index * 0.08 + 0.1 }}
              className="mb-3 flex items-center justify-between"
              viewport={{ once: true }}
            >
              <div className="text-[9px] uppercase tracking-[0.2em] text-[#6D4C41]">
                <span className="opacity-80">{project.category}</span>
                <span className="mx-2 opacity-40">·</span>
                <span className="opacity-80">{project.location}</span>
                <span className="mx-2 opacity-40">·</span>
                <span className="opacity-60">{project.year}</span>
              </div>
            </motion.div>

            {/* Title with line accent */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 + 0.15 }}
              viewport={{ once: true }}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="flex-1 font-serif text-xl font-light leading-snug text-[#0B0B0D] transition-colors duration-300 group-hover:text-[#6D4C41] md:text-2xl">
                  {project.title}
                </h3>
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: index * 0.1 + 0.2 }}
                  viewport={{ once: true }}
                  className="mt-1 shrink-0 text-[#C9A86A] opacity-0 transition-all duration-300 group-hover:opacity-100"
                >
                  <ArrowUpRight size={18} />
                </motion.div>
              </div>
            </motion.div>

            {/* Description (optional) */}
            {project.description && (
              <motion.p
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: index * 0.1 + 0.2 }}
                className="mt-3 line-clamp-2 text-xs text-[#1B1D22]/60 transition-colors duration-300 group-hover:text-[#1B1D22]/80"
                viewport={{ once: true }}
              >
                {project.description}
              </motion.p>
            )}

            {/* Architectural line accent */}
            <motion.div
              initial={{ scaleX: 0, originX: 0 }}
              whileInView={{ scaleX: 1 }}
              transition={{ duration: 0.8, delay: index * 0.1 + 0.25, ease: EASING.smooth }}
              className="mt-4 h-px w-6 bg-gradient-to-r from-[#C9A86A] to-[#C9A86A]/20"
              viewport={{ once: true }}
            />
          </div>

          {/* Active hover state indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 pointer-events-none border-2 border-[#C9A86A]/20"
          />
        </motion.div>
      </Link>
    </FadeIn>
  );
}
