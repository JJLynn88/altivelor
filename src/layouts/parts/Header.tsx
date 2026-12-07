import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import BrandMark from './BrandMark';

const navItems = [
  { label: 'Aircraft', href: '/aircraft-exchange' },
  { label: 'Showroom', href: '/virtual-showroom' },
  { label: 'Mission Studio', href: '/mission-studio' },
  { label: 'Ownership', href: '/ownership-intelligence' },
  { label: 'Sell', href: '/exchange/seller' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b motion-safe:transition-colors duration-200 ${scrolled || menuOpen ? 'border-white/15 bg-[hsl(var(--navy))]' : 'border-transparent bg-[hsl(var(--navy)/0.72)]'}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          toggle.current?.focus();
        }
      }}>
      <div className="house-wrap flex h-16 items-center justify-between gap-5 text-[hsl(var(--ivory))] lg:h-20">
        <Link to="/" onClick={() => setMenuOpen(false)}><BrandMark /></Link>
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5 xl:gap-8">
          {navItems.map(({ label, href }) => <Link key={href} to={href} className="house-underlink">{label}</Link>)}
        </nav>
        <Link to="/client-login" className="house-underlink hidden lg:inline-flex">Private Client</Link>
        <button ref={toggle} type="button" className="house-underlink lg:hidden" aria-expanded={menuOpen} aria-controls={menuOpen ? 'mobile-navigation' : undefined} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? 'Close menu' : 'Menu'}
        </button>
      </div>
      {menuOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="house-wrap grid max-h-[calc(100dvh-4rem)] overflow-y-auto pb-5 text-[hsl(var(--ivory))] lg:hidden">
          {[...navItems, { label: 'Private Client', href: '/client-login' }].map(({ label, href }) => (
            <Link key={href} to={href} className="flex min-h-12 items-center border-t border-white/15 py-2 font-heading text-2xl" onClick={() => setMenuOpen(false)}>{label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
