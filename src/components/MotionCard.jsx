import { m } from 'framer-motion'

const MotionCard = ({ children, className = '', hoverLift = true, ...rest }) => {
  return (
    <m.div
      initial={{ opacity: 0.98, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={hoverLift ? { y: -4 } : undefined}
      whileTap={{ scale: 0.995 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, mass: 0.7 }}
      className={className}
      {...rest}
    >
      {children}
    </m.div>
  )
}

export default MotionCard

