import React from 'react';
import { motion } from 'framer-motion';
import { cardEnterVariants, pageContainerVariants } from '../motion.tsx';
import { HeroBanner, type HeroBannerProps } from './HeroBanner.tsx';

export interface PageLayoutProps {
  hero: HeroBannerProps;
  /** Optional contextual banner shown between the hero and stat tiles. */
  banner?: React.ReactNode;
  /** Optional row of StatTile components. */
  tiles?: React.ReactNode;
  /** Responsive grid column classes for the tiles row. */
  tilesColumnsClass?: string;
  /** Main page content: filter card + table, charts, workspace, or forms. */
  children: React.ReactNode;
}

/**
 * Shared page template with Stormy Teal styling and staggered page load:
 * cards fade in and slide up 8px with a 40ms stagger.
 */
export function PageLayout({
  hero,
  banner,
  tiles,
  tilesColumnsClass = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4',
  children,
}: PageLayoutProps) {
  return (
    <motion.div
      variants={pageContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-5"
    >
      <motion.div variants={cardEnterVariants}>
        <HeroBanner {...hero} />
      </motion.div>
      {banner && <motion.div variants={cardEnterVariants}>{banner}</motion.div>}
      {tiles && (
        <motion.div variants={pageContainerVariants} className={tilesColumnsClass}>
          {tiles}
        </motion.div>
      )}
      <motion.div variants={cardEnterVariants}>{children}</motion.div>
    </motion.div>
  );
}
