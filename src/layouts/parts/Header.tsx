import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { label: 'Aircraft Exchange', href: '/aircraft-exchange' },
  { label: 'Virtual Showroom', href: '/virtual-showroom' },
  { label: 'Mission Studio', href: '/mission-studio' },
  { label: 'Ownership Intelligence', href: '/ownership-intelligence' },
  { label: 'Charter Network', href: '/charter-network' },
  { label: 'Escrow & Settlement', href: '/escrow-settlement' },
  { label: 'Private Office', href: '/private-office' },
  { label: 'Market Intelligence', href: '/market-intelligence' },
  { label: 'Sell Your Aircraft', href: '/exchange/seller' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header
        className={[
          'fixed top-0 left-0 right-0 z-50 transition-all duration-500',
          scrolled
            ? 'bg-[hsl(var(--navy))] border-b border-[hsl(var(--gold)/0.2)]'
            : 'bg-transparent border-b border-transparent',
        ].join(' ')}
      >
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link to="/" className="flex-shrink-0 self-center">
            <img
              src="/airo-assets/images/logo/horizontal/dark"
              alt="Altivelor"
              className="block h-auto max-h-8 md:max-h-10 w-auto max-w-[180px] object-contain"
            />
          </Link>

          {/* Desktop Nav */}
          <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-0">
            {navItems.map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} />
            ))}
            <Link
              to="/client-login"
              className="ml-4 px-4 py-2 text-[10px] tracking-[0.2em] uppercase font-medium transition-all duration-200 text-[hsl(var(--gold))] border border-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))]"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              Client Login
            </Link>
          </nav>

          {/* Mobile Hamburger */}
          <button
            className="xl:hidden flex flex-col justify-center items-center w-10 h-10 gap-[5px]"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            <span
              className={[
                'block w-6 h-px bg-[hsl(var(--gold))] transition-all duration-300',
                menuOpen ? 'rotate-45 translate-x-0 translate-y-[6px]' : '',
              ].join(' ')}
            />
            <span
              className={[
                'block w-6 h-px bg-[hsl(var(--gold))] transition-all duration-300',
                menuOpen ? 'opacity-0' : 'opacity-100',
              ].join(' ')}
            />
            <span
              className={[
                'block w-6 h-px bg-[hsl(var(--gold))] transition-all duration-300',
                menuOpen ? '-rotate-45 translate-x-0 -translate-y-[6px]' : '',
              ].join(' ')}
            />
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 flex flex-col pt-20 px-8 pb-12 bg-[hsl(var(--navy))]"
          >
            <div className="w-12 h-px mb-10 bg-[hsl(var(--gold))]" />
            <nav aria-label="Mobile navigation" className="flex flex-col gap-6">
              {navItems.map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4, ease: 'easeOut' as const }}
                >
                  <Link
                    to={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="block text-2xl font-light tracking-wide text-[hsl(var(--ivory))]"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: navItems.length * 0.05, duration: 0.4, ease: 'easeOut' as const }}
              >
                <Link
                  to="/client-login"
                  onClick={() => setMenuOpen(false)}
                  className="inline-block mt-4 px-6 py-3 text-sm tracking-[0.2em] uppercase text-[hsl(var(--gold))] border border-[hsl(var(--gold))]"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  Client Login
                </Link>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      to={href}
      className="relative px-3 py-2 text-[10px] tracking-[0.18em] uppercase font-medium group text-[hsl(var(--ivory))]"
      style={{ fontFamily: 'var(--font-sans)' }}
    >
      {label}
      <span
        className="absolute bottom-0 left-3 h-px bg-[hsl(var(--gold))] transition-all duration-200 w-0 group-hover:w-[calc(100%-1.5rem)]"
      />
    </Link>
  );
}
