import { Link } from 'react-router';

const footerLinks: Record<string, { label: string; href: string }[]> = {
  'About Altivelor': [
    // /about and /press have no pages yet — hidden until built
    { label: 'Private Office', href: '/private-office' },
    { label: 'Market Intelligence', href: '/market-intelligence' },
    { label: 'Altivelor Exchange', href: '/exchange' },
    { label: 'Partner Alliance', href: '/partner-alliance' },
    { label: 'Transaction Room', href: '/transaction-room' },
  ],
  Services: [
    { label: 'Aircraft Exchange', href: '/aircraft-exchange' },
    { label: 'Aircraft Models', href: '/aircraft-models' },
    { label: 'Mission Studio', href: '/mission-studio' },
    { label: 'Charter Network', href: '/charter-network' },
    { label: 'Escrow & Settlement', href: '/escrow-settlement' },
    { label: 'Ownership Intelligence', href: '/ownership-intelligence' },
  ],
  Resources: [
    { label: 'Sell Your Aircraft', href: '/exchange/seller' },
    { label: 'Market Reports', href: '/market-intelligence' },
    // /buyers-guide and /valuations have no pages yet — hidden until built
  ],
  Contact: [
    { label: 'Client Login', href: '/client-login' },
    { label: 'Private Consultation', href: '/private-office' },
    // /contact has no page yet — hidden until built
    { label: 'Altivelor.com', href: '/' },
  ],
};

export default function Footer() {
  return (
    <footer className="bg-[hsl(var(--navy))] border-t border-[hsl(var(--gold))]">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 lg:gap-8">
          {/* Logo col */}
          <div className="lg:col-span-1">
            <Link to="/">
              <img
                src="/airo-assets/images/logo/horizontal/dark"
                alt="Altivelor"
                className="block h-auto max-h-8 w-auto max-w-[160px] object-contain mb-6"
              />
            </Link>
            <p
              className="text-xs leading-relaxed tracking-wide text-[hsl(var(--ivory)/0.5)]"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              The world of private aviation, connected.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([heading, links]) => (
            <div key={heading}>
              <h4
                className="text-[10px] tracking-[0.25em] uppercase mb-5 font-medium text-[hsl(var(--gold))]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {heading}
              </h4>
              <ul className="flex flex-col gap-3">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-xs tracking-wide text-[hsl(var(--ivory)/0.6)] hover:text-[hsl(var(--ivory))] transition-colors duration-200"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="mt-16 mb-8 h-px bg-[hsl(var(--gold)/0.2)]" />

        {/* Bottom bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <p
            className="text-[10px] tracking-wide text-[hsl(var(--ivory)/0.35)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            © {new Date().getFullYear()} Altivelor. All rights reserved. &nbsp;·&nbsp; Altivelor.com — Demonstration Platform. Not a licensed broker-dealer.
          </p>
          <div className="flex items-center gap-6">
            {/* Privacy Policy, Terms of Use, and Cookie Policy pages are pending legal review — links hidden until approved documents are available */}
            <span
              className="text-[10px] tracking-wide text-[hsl(var(--ivory)/0.2)] cursor-default"
              style={{ fontFamily: 'var(--font-sans)' }}
              title="Privacy Policy — pending"
            >
              Privacy Policy
            </span>
            <span
              className="text-[10px] tracking-wide text-[hsl(var(--ivory)/0.2)] cursor-default"
              style={{ fontFamily: 'var(--font-sans)' }}
              title="Terms of Use — pending"
            >
              Terms of Use
            </span>
            <span
              className="text-[10px] tracking-wide text-[hsl(var(--ivory)/0.2)] cursor-default"
              style={{ fontFamily: 'var(--font-sans)' }}
              title="Cookie Policy — pending"
            >
              Cookie Policy
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
