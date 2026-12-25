"use client"

import { motion } from "motion/react"

/** Words that come up one by one from behind a slanted edge. */
export function RiseWords({ text }: { text: string }) {
  return text.split(" ").map((word, index) => (
    <span
      key={index}
      // Unlike overflow, this keeps the word on the line of its neighbors.
      className="inline-block [clip-path:inset(-10%_-10%_-14%)]"
    >
      <motion.span
        className="inline-block whitespace-pre"
        initial={{ y: "115%", skewX: -18 }}
        animate={{ y: 0, skewX: 0 }}
        transition={{
          duration: 0.9,
          delay: index * 0.07,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        {`${word} `}
      </motion.span>
    </span>
  ))
}

/** Comes into place when it scrolls into view. */
export function Rise({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}
