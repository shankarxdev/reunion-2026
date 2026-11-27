import confetti from 'canvas-confetti'

export function fireCelebration() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  confetti({
    particleCount: 60,
    spread: 65,
    startVelocity: 32,
    origin: { y: 0.7 },
    colors: ['#D6AE62', '#E4C17D', '#F2EAD8', '#CF7A52'],
    ticks: 180,
    scalar: 0.9,
    disableForReducedMotion: true,
  })
}
