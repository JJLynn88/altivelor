import { Link } from 'react-router';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion } from 'motion/react';
import { ArrowRight, Shield, Eye, Users, FileText, AlertTriangle, ChevronRight } from 'lucide-react';
import { exchange } from 'virtual:content';

const FADE_UP = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

export default function ExchangeLandingPage() {
  return (
    <>
      <Helmet>
        <title>Altivelor Exchange — Direct Aircraft Transactions</title>
        <meta name="description" content="Altivelor Exchange connects verified aircraft buyers directly with verified sellers through a structured framework of identity verification, protected introductions, and disclosed compensation." />
        <meta property="og:title" content="Altivelor Exchange" />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-[hsl(var(--navy))] pt-24 pb-16 relative overflow-hidden">
          {/* Subtle grid texture */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'linear-gradient(hsl(var(--gold)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--gold)) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }} />
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 relative">
            <motion.div initial="hidden" animate="visible" variants={FADE_UP}>
              <p className="text-[10px] tracking-[0.35em] uppercase text-[hsl(var(--gold))] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                {exchange.eyebrow}
              </p>
              <h1 className="text-5xl md:text-6xl font-normal text-[hsl(var(--ivory))] mb-4 leading-tight max-w-3xl" style={{ fontFamily: 'var(--font-heading)' }}>
                {exchange.heading}
              </h1>
              <div className="h-px w-24 bg-[hsl(var(--gold))] mb-6" />
              <p className="text-base font-light text-[hsl(var(--ivory)/0.65)] max-w-2xl leading-relaxed mb-8" style={{ fontFamily: 'var(--font-sans)' }}>
                {exchange.subheading}
              </p>

              {/* Entry points */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl">
                {[
                  { label: exchange.buyerCta, to: '/exchange/buyer', icon: <Users className="w-4 h-4" />, desc: exchange.buyerDescription },
                  { label: exchange.sellerCta, to: '/exchange/seller', icon: <FileText className="w-4 h-4" />, desc: exchange.sellerDescription },
                  { label: exchange.mandatesCta, to: '/exchange/mandates', icon: <Eye className="w-4 h-4" />, desc: exchange.mandatesDescription },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex flex-col p-5 border border-[hsl(var(--gold)/0.3)] hover:border-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.05)] transition-all duration-200"
                    style={{ borderRadius: '2px' }}
                  >
                    <div className="flex items-center gap-2 mb-2 text-[hsl(var(--gold))]">
                      {item.icon}
                      <span className="text-[10px] tracking-[0.15em] uppercase" style={{ fontFamily: 'var(--font-sans)' }}>{item.label}</span>
                    </div>
                    <p className="text-xs text-[hsl(var(--ivory)/0.5)] leading-relaxed flex-1" style={{ fontFamily: 'var(--font-sans)' }}>
                      {item.desc}
                    </p>
                    <div className="mt-3 flex items-center gap-1 text-[hsl(var(--gold)/0.6)] group-hover:text-[hsl(var(--gold))] transition-colors">
                      <span className="text-[9px] tracking-[0.1em] uppercase" style={{ fontFamily: 'var(--font-sans)' }}>Enter</span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Trust pillars */}
        <section className="bg-[hsl(var(--ivory))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  icon: <Shield className="w-6 h-6 text-[hsl(var(--gold))]" />,
                  title: 'Verified parties only',
                  body: 'Every buyer and seller undergoes identity verification and, for buyers, independent financial capability review before any introduction is made.',
                },
                {
                  icon: <Eye className="w-6 h-6 text-[hsl(var(--gold))]" />,
                  title: 'Protected introductions',
                  body: 'Sellers review buyer profiles and approve introductions. No buyer information is shared without explicit seller consent.',
                },
                {
                  icon: <Users className="w-6 h-6 text-[hsl(var(--gold))]" />,
                  title: 'Disclosed compensation',
                  body: 'Broker relationships and all compensation arrangements must be fully disclosed to all parties and to Altivelor before any introduction proceeds.',
                },
              ].map((p) => (
                <motion.div
                  key={p.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={FADE_UP}
                  className="flex flex-col gap-3"
                >
                  <div className="w-10 h-10 bg-[hsl(var(--navy)/0.06)] flex items-center justify-center" style={{ borderRadius: '2px' }}>
                    {p.icon}
                  </div>
                  <h3 className="text-lg font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>{p.title}</h3>
                  <p className="text-sm text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{p.body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Process */}
        <section className="bg-white py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-12">
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                  How it works
                </p>
                <h2 className="text-3xl font-normal text-[hsl(var(--navy))] mb-4 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  {exchange.processHeading}
                </h2>
                <div className="h-px w-16 bg-[hsl(var(--gold))] mb-4" />
                <p className="text-sm text-[hsl(var(--navy)/0.6)] leading-relaxed mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                  {exchange.brokerNote}
                </p>
                <div className="flex items-start gap-2 p-3 bg-[hsl(var(--warning)/0.06)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                  <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                  <p className="text-[10px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    {exchange.verificationDisclaimer}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {exchange.processSteps.map((step) => (
                  <motion.div
                    key={step.step}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.4, delay: step.step * 0.04 } } }}
                    className="flex gap-4 p-4 border border-[hsl(var(--gold)/0.25)] bg-[hsl(var(--ivory)/0.5)]"
                    style={{ borderRadius: '2px' }}
                  >
                    <div className="w-7 h-7 bg-[hsl(var(--navy))] flex items-center justify-center flex-shrink-0 mt-0.5" style={{ borderRadius: '50%' }}>
                      <span className="text-[10px] font-medium text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-sans)' }}>{step.step}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[hsl(var(--navy))] mb-1" style={{ fontFamily: 'var(--font-heading)' }}>{step.title}</p>
                      <p className="text-xs text-[hsl(var(--navy)/0.55)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{step.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Mandates teaser */}
        <section className="bg-[hsl(var(--navy))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-center">
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                  Reverse marketplace
                </p>
                <h2 className="text-3xl font-normal text-[hsl(var(--ivory))] mb-3 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  {exchange.mandatesHeading}
                </h2>
                <p className="text-sm text-[hsl(var(--ivory)/0.6)] max-w-xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                  {exchange.mandatesDescription}
                </p>
              </div>
              <Link
                to="/exchange/mandates"
                className="flex items-center gap-2 px-6 py-3 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] text-[10px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold)/0.1)] transition-all whitespace-nowrap"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                {exchange.mandatesCta}
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
