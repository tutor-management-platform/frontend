import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { GraduationCap } from 'lucide-react'

const floatingShapes = [
  { id: 'circle-tr', className: 'size-72 rounded-full bg-white/10 -top-20 -right-20', delay: 0 },
  { id: 'circle-bl', className: 'size-48 rounded-full bg-white/5 bottom-32 -left-16', delay: 0.5 },
  { id: 'square-mr', className: 'size-36 rounded-2xl rotate-45 bg-white/[0.07] top-1/3 right-12', delay: 1 },
  { id: 'dot-br', className: 'size-20 rounded-full bg-white/10 bottom-20 right-1/3', delay: 1.5 },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
}

interface AuthLayoutProps {
  children: ReactNode
  brandPosition: 'left' | 'right'
  quote: string
  subtitle: string
}

function BrandPanel({ quote, subtitle }: Pick<AuthLayoutProps, 'quote' | 'subtitle'>) {
  return (
    <div className="relative hidden overflow-hidden lg:block">
      <div className="absolute inset-0 bg-gradient-to-br from-foreground via-foreground/90 to-foreground/70" />

      {floatingShapes.map((shape, i) => (
        <motion.div
          key={shape.id}
          className={`absolute blur-2xl ${shape.className}`}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{
            opacity: 1,
            scale: 1,
            y: [0, -12, 0],
          }}
          transition={{
            opacity: { duration: 0.8, delay: shape.delay },
            scale: { duration: 0.8, delay: shape.delay },
            y: {
              duration: 6 + i * 0.5,
              repeat: Infinity,
              repeatType: 'reverse',
              ease: 'easeInOut',
              delay: shape.delay,
            },
          }}
        />
      ))}

      <div className="relative z-10 flex h-full flex-col justify-between p-10">
        <motion.div
          className="flex items-center gap-2 text-lg font-semibold text-primary-foreground"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <GraduationCap className="size-5" />
          Lumen
        </motion.div>

        <motion.blockquote
          className="space-y-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
        >
          <p className="text-2xl leading-relaxed font-medium text-primary-foreground lg:text-3xl">
            {quote}
          </p>
          <footer className="text-sm text-primary-foreground/60">{subtitle}</footer>
        </motion.blockquote>
      </div>
    </div>
  )
}

export function AuthLayout({ children, brandPosition, quote, subtitle }: AuthLayoutProps) {
  const brand = <BrandPanel quote={quote} subtitle={subtitle} />

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {brandPosition === 'left' && brand}

      <div className="flex flex-col gap-4 p-6 md:p-10">
        <motion.div
          className={`flex justify-center gap-2 ${brandPosition === 'left' ? 'md:justify-end' : 'md:justify-start'}`}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link to="/" className="flex items-center gap-2 font-medium">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GraduationCap className="size-4" />
            </span>
            Lumen
          </Link>
        </motion.div>

        <motion.div
          className="flex flex-1 items-center justify-center"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {children}
        </motion.div>
      </div>

      {brandPosition === 'right' && brand}
    </div>
  )
}

