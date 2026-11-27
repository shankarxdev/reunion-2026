import { useActiveSection } from '../hooks/useActiveSection'
import { useScrollPast } from '../hooks/useScrollPast'

const LINKS = [
  { id: 'details', label: 'The evening' },
  { id: 'rsvp', label: 'RSVP' },
  { id: 'guests', label: "Who's coming" },
]

const SECTION_IDS = LINKS.map((l) => l.id)

export default function Nav() {
  const scrolled = useScrollPast(24)
  const active = useActiveSection(SECTION_IDS)

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${
        scrolled ? 'border-cream/[0.06] bg-night/85 backdrop-blur-md' : 'border-transparent'
      }`}
    >
      <div className="page-container flex h-16 items-center justify-between">
        <a href="#top" className="font-display text-2xl italic text-cream" aria-label="Back to top">
          S <span className="text-gold">&amp;</span> S
        </a>

        <nav className="hidden items-center gap-9 md:flex" aria-label="Sections">
          {LINKS.map(({ id, label }) => {
            const current = active === id
            return (
              <a
                key={id}
                href={`#${id}`}
                aria-current={current ? 'true' : undefined}
                className={`relative py-1 text-[13px] font-medium transition-colors duration-200 hover:text-cream ${
                  current ? 'text-cream' : 'text-mist'
                }`}
              >
                {label}
                <span
                  className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-300 ${
                    current ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            )
          })}
        </nav>

        <a href="#rsvp" className="btn btn-primary px-5 py-2 text-xs">
          RSVP
        </a>
      </div>
    </header>
  )
}
