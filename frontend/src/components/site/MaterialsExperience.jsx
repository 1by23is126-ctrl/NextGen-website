/**
 * MaterialsExperience.jsx
 * Immersive materials showcase with tactile interactions
 * Celebrates craftsmanship through natural materials
 */

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  fadeInVariants,
  scaleInVariants,
  EASING,
  hoverScaleVariants,
  hoverGlowVariants,
} from "@/components/site/MotionVariants";
import { FadeIn } from "@/components/site/Motion";

const MATERIALS = [
  {
    id: "travertine",
    name: "Travertine",
    description: "Warm, porous limestone with natural texture",
    color: "#D4C5B4",
    accent: "#E8D9C8",
    textColor: "#4A4238",
    hexCode: "#D4C5B4",
    uses: "Flooring, wall cladding, countertops",
    characteristics: ["Warm tones", "Tactile surface", "Sustainable", "Durable"],
    image: "https://images.unsplash.com/photo-1615878519246-94454ad1b8df?w=800&h=600&fit=crop",
  },
  {
    id: "walnut",
    name: "Walnut Wood",
    description: "Deep, rich hardwood with elegant grain",
    color: "#5D4E37",
    accent: "#8B7355",
    textColor: "#F7F5F2",
    hexCode: "#5D4E37",
    uses: "Cabinetry, flooring, architectural details",
    characteristics: ["Rich character", "Workable", "Timeless", "Luxury feel"],
    image: "https://images.unsplash.com/photo-1572032175839-78f2cf2d1903?w=800&h=600&fit=crop",
  },
  {
    id: "limestone",
    name: "Limestone",
    description: "Refined stone with subtle variations",
    color: "#E6DFD3",
    accent: "#F0EAE0",
    textColor: "#4A4238",
    hexCode: "#E6DFD3",
    uses: "Walls, accents, architectural features",
    characteristics: ["Refined", "Subtle", "Elegant", "Versatile"],
    image: "https://images.unsplash.com/photo-1540932549986-7e129291d18f?w=800&h=600&fit=crop",
  },
  {
    id: "marble",
    name: "Marble",
    description: "Veined luxury stone with timeless appeal",
    color: "#C8C4B8",
    accent: "#D8D4C8",
    textColor: "#3A3228",
    hexCode: "#C8C4B8",
    uses: "Countertops, floors, statement walls",
    characteristics: ["Luxurious", "Veined beauty", "Sophisticated", "Premium"],
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop",
  },
  {
    id: "brass",
    name: "Brushed Brass",
    description: "Warm metallic with patina depth",
    color: "#B5955A",
    accent: "#C9A86A",
    textColor: "#0B0B0D",
    hexCode: "#B5955A",
    uses: "Hardware, fixtures, architectural accents",
    characteristics: ["Warm metal", "Refined", "Distinctive", "Accent piece"],
    image: "https://images.unsplash.com/photo-1578062929326-62a5b85f0c56?w=800&h=600&fit=crop",
  },
  {
    id: "linen",
    name: "Linen Fabric",
    description: "Natural fiber with organic texture",
    color: "#D9D1C4",
    accent: "#E8DFD0",
    textColor: "#4A4238",
    hexCode: "#D9D1C4",
    uses: "Upholstery, window treatments, textiles",
    characteristics: ["Natural", "Breathable", "Tactile", "Timeless"],
    image: "https://images.unsplash.com/photo-1516623750267-47ad2b342df7?w=800&h=600&fit=crop",
  },
];

function MaterialCard({ material, isActive, onClick, index }) {
  return (
    <motion.button
      variants={fadeInVariants}
      initial="initial"
      animate="animate"
      transition={{ delay: index * 0.08 }}
      onClick={onClick}
      className="group relative h-full w-full overflow-hidden text-left focus:outline-none"
    >
      {/* Card background */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{ backgroundColor: material.color }}
      />

      {/* Hover glow effect */}
      <motion.div
        initial={{ opacity: 0 }}
        whileHover={{ opacity: 0.15 }}
        transition={{ duration: 0.4 }}
        className="absolute inset-0 bg-gradient-to-br from-[#C9A86A] via-transparent to-transparent"
      />

      {/* Material image preview */}
      <motion.div
        className="absolute inset-0 overflow-hidden opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          backgroundColor: isActive ? material.accent : "transparent",
        }}
      >
        <motion.img
          src={material.image}
          alt={material.name}
          className="h-full w-full object-cover"
          initial={{ scale: 1.1 }}
          whileHover={{ scale: 1 }}
          transition={{ duration: 0.6, ease: EASING.smooth }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/40 to-transparent" />
      </motion.div>

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-between p-6 md:p-8">
        {/* Top */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: index * 0.08 }}
            className="text-[10px] uppercase tracking-[0.2em] opacity-70"
            style={{ color: material.textColor }}
          >
            Material
          </motion.div>
          <motion.h3
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: index * 0.1 }}
            className="mt-2 font-serif text-2xl font-light md:text-3xl"
            style={{ color: material.textColor }}
          >
            {material.name}
          </motion.h3>
        </div>

        {/* Bottom */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: index * 0.12 }}
        >
          <p
            className="mb-4 text-xs leading-relaxed opacity-80 md:text-sm"
            style={{ color: material.textColor }}
          >
            {material.description}
          </p>
          <motion.div
            initial={{ scaleX: 0, originX: 0 }}
            whileInView={{ scaleX: 1, originX: 0 }}
            transition={{ duration: 0.8, delay: index * 0.14, ease: EASING.smooth }}
            className="mb-3 h-px w-8"
            style={{ backgroundColor: material.accent }}
          />
          <span
            className="text-[9px] uppercase tracking-[0.15em] opacity-60"
            style={{ color: material.textColor }}
          >
            {material.uses}
          </span>
        </motion.div>
      </div>

      {/* Active indicator border */}
      {isActive && (
        <motion.div
          layoutId="activeIndicator"
          className="absolute inset-0 border-2"
          style={{ borderColor: material.accent }}
          transition={{ duration: 0.4, ease: EASING.smooth }}
        />
      )}
    </motion.button>
  );
}

function MaterialDetail({ material }) {
  if (!material) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.6, ease: EASING.smooth }}
      className="col-span-1 md:col-span-2 overflow-hidden rounded-sm"
    >
      {/* Image section */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#E6E0D8]">
        <motion.img
          key={material.id}
          src={material.image}
          alt={material.name}
          className="h-full w-full object-cover"
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: EASING.smooth }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/30 via-transparent to-transparent" />
      </div>

      {/* Info section */}
      <div className="bg-[#F7F5F2] p-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="mb-4 text-[10px] uppercase tracking-[0.2em] text-[#6D4C41]">
            Featured Material
          </div>
          <h3 className="font-serif text-4xl font-light text-[#0B0B0D]">
            {material.name}
          </h3>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-6 leading-relaxed text-[#1B1D22]/80"
        >
          {material.description}
        </motion.p>

        {/* Characteristics */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-8 flex flex-wrap gap-3"
        >
          {material.characteristics.map((char, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.2 + i * 0.05 }}
              className="inline-block border border-[#0B0B0D]/20 px-3 py-2 text-[10px] uppercase tracking-wider text-[#0B0B0D]"
            >
              {char}
            </motion.span>
          ))}
        </motion.div>

        {/* Hex code */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-8 border-t border-[#0B0B0D]/10 pt-6"
        >
          <div className="flex items-center gap-4">
            <div
              className="h-12 w-12 border border-[#0B0B0D]/20"
              style={{ backgroundColor: material.hexCode }}
            />
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#6D4C41]">
                Color Value
              </div>
              <code className="font-mono text-lg font-light text-[#0B0B0D]">
                {material.hexCode}
              </code>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function MaterialsExperience() {
  const [activeMaterial, setActiveMaterial] = useState(MATERIALS[0]);

  return (
    <section className="bg-[#F7F5F2] py-24 md:py-32 lg:py-40" data-testid="materials-experience">
      <div className="px-6 md:px-12 lg:px-24">
        {/* Section header */}
        <FadeIn className="mb-16 max-w-3xl">
          <div className="mb-4 flex items-center gap-3 text-[#C9A86A]">
            <motion.span
              initial={{ scaleX: 0, originX: 0 }}
              whileInView={{ scaleX: 1 }}
              transition={{ duration: 0.8, ease: EASING.smooth }}
              className="block h-px w-6 bg-[#C9A86A]"
            />
            <span className="text-[10px] uppercase tracking-[0.2em]">
              Craftsmanship Through Materials
            </span>
          </div>
          <h2 className="font-serif text-4xl font-light leading-tight tracking-tight text-[#0B0B0D] md:text-5xl lg:text-6xl">
            Authentic materials, <em className="text-[#6D4C41]">exceptional spaces.</em>
          </h2>
        </FadeIn>

        {/* Materials grid and detail */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Material cards grid */}
          <div className="col-span-1 grid grid-cols-2 gap-4 md:col-span-3 md:grid-cols-1">
            {MATERIALS.map((material, i) => (
              <MaterialCard
                key={material.id}
                material={material}
                isActive={activeMaterial?.id === material.id}
                onClick={() => setActiveMaterial(material)}
                index={i}
              />
            ))}
          </div>

          {/* Detail view */}
          <div className="col-span-1 md:col-span-9">
            <AnimatePresence mode="wait">
              {activeMaterial && (
                <MaterialDetail key={activeMaterial.id} material={activeMaterial} />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom CTA */}
        <FadeIn className="mt-16 border-t border-[#0B0B0D]/10 pt-12">
          <p className="mb-6 max-w-2xl text-base leading-relaxed text-[#1B1D22]/80">
            Each material is carefully selected for its integrity, beauty, and
            performance. We believe in natural finishes, authentic textures, and
            the kind of craftsmanship that reveals itself over time.
          </p>
          <motion.button
            whileHover="hover"
            whileTap={{ scale: 0.95 }}
            variants={{
              hover: { y: -2 },
            }}
            className="border border-[#0B0B0D] px-8 py-3 text-[11px] uppercase tracking-[0.22em] text-[#0B0B0D] transition-colors hover:bg-[#0B0B0D] hover:text-[#F7F5F2]"
          >
            Explore Full Specification
          </motion.button>
        </FadeIn>
      </div>
    </section>
  );
}
