import { lazy, Suspense, useState } from 'react';
import AircraftPhoto from '@/components/AircraftPhoto';
import { resolveAircraftMediaUrl, resolveIllustrativeCabinMedia } from '@/lib/aircraft-media-resolver';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { home } from 'virtual:content';

const GlobalMap = lazy(() => import('@/components/GlobalMap'));
const OwnershipChart = lazy(() => import('@/components/OwnershipChart'));

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: 'easeOut' as const },
  },
};

const fadeUpDelayed = (delay: number) => ({
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay, ease: 'easeOut' as const },
  },
});

function featuredModel(make: string, model: string) {
  return SHOWROOM_AIRCRAFT.find((entry) => entry.manufacturer === make && entry.model === model);
}

function FeaturedAircraftMedia({ make, model }: { make: string; model: string }) {
  const aircraft = featuredModel(make, model);
  const exterior = aircraft ? resolveAircraftMediaUrl(aircraft, 'Exterior') : null;
  const cabin = aircraft ? resolveIllustrativeCabinMedia(aircraft)?.url : null;
  const [failedExterior, setFailedExterior] = useState<string | null>(null);
  const useExterior = Boolean(exterior && failedExterior !== exterior);
  if (useExterior && exterior) {
    return <img src={exterior} alt={`${make} ${model} exterior`} className="w-full h-full object-cover" loading="lazy" width={640} height={360} onError={() => setFailedExterior(exterior)} />;
  }
  return (
    <>
      <AircraftPhoto src={cabin} alt={`${make} ${model} illustrative cabin concept`} pendingLabel="Model imagery unavailable" className="w-full h-full object-cover" loading="lazy" width={640} height={360} />
      {cabin && <span className="absolute bottom-3 left-3 bg-[hsl(var(--navy))] text-white px-2 py-1 text-[10px]">Illustrative cabin · Not aircraft photography</span>}
    </>
  );
}

export default function HomePage() {
  return (
    <>
      <Helmet>
        <title>Altivelor — The World of Private Aviation, Connected</title>
        <meta
          name="description"
          content="Altivelor is the world's most comprehensive private aviation marketplace. Buy, sell, charter, and manage aircraft with complete ownership intelligence."
        />
        <meta property="og:title" content="Altivelor — The World of Private Aviation, Connected" />
        <meta property="og:description" content="Buy the aircraft you need, not the aircraft someone wants to sell you." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://altivelor.com" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <main>
        {/* HERO */}
        <section className="relative h-screen min-h-[600px] flex flex-col justify-end overflow-hidden">
          <motion.div
            className="absolute inset-0"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 12, repeat: Infinity, repeatType: 'reverse' as const, ease: 'easeInOut' as const }}
          >
            <img
              src="/airo-assets/images/pages/home/hero"
              alt="Private jet in flight"
              className="w-full h-full object-cover"
              loading="eager"
              fetchPriority="high"
              width={1920}
              height={1080}
            />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-[hsl(var(--navy))] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent pointer-events-none" />

          <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-12 pb-20 lg:pb-28 w-full">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
              className="max-w-3xl"
            >
              <motion.p
                variants={fadeUp}
                className="text-[10px] tracking-[0.3em] uppercase mb-6 text-[hsl(var(--gold))]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                Private Aviation Marketplace
              </motion.p>
              <motion.h1
                variants={fadeUp}
                className="text-5xl md:text-6xl lg:text-7xl font-normal leading-[1.1] mb-6 text-[hsl(var(--ivory))]"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {home.hero.headline}
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="text-base md:text-lg font-light leading-relaxed mb-10 text-[hsl(var(--ivory)/0.75)] max-w-xl"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.hero.subheadline}
              </motion.p>
              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-3">
                <Link
                  to="/aircraft-exchange"
                  className="inline-block px-7 py-3.5 text-xs tracking-[0.2em] uppercase font-medium text-[hsl(var(--ivory))] border border-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.hero.cta1}
                </Link>
                <Link
                  to="/mission-studio"
                  className="inline-block px-7 py-3.5 text-xs tracking-[0.2em] uppercase font-medium bg-[hsl(var(--gold))] text-[hsl(var(--navy))] hover:bg-[hsl(var(--ivory))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.hero.cta2}
                </Link>
                <Link
                  to="/exchange/seller"
                  className="inline-block px-7 py-3.5 text-xs tracking-[0.2em] uppercase font-medium text-[hsl(var(--ivory))] border border-[hsl(var(--ivory)/0.4)] hover:border-[hsl(var(--ivory))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.hero.cta3}
                </Link>
              </motion.div>
            </motion.div>

            <div className="mt-16 pt-6 border-t border-[hsl(var(--gold)/0.4)]">
              <p
                className="text-[11px] tracking-[0.2em] text-[hsl(var(--gold))]"
                style={{ fontFamily: 'var(--font-mono, monospace)' }}
              >
                {home.hero.statStrip}
                <span className="text-[hsl(var(--ivory)/0.35)] ml-2">*</span>
              </p>
              <p
                className="text-[9px] tracking-wide mt-1.5 text-[hsl(var(--ivory)/0.3)]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                * {home.hero.statDisclaimer}
              </p>
            </div>
          </div>
        </section>

        {/* FEATURED AIRCRAFT */}
        <section className="bg-[hsl(var(--ivory))] py-24 lg:py-32">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="flex items-end justify-between mb-12"
            >
              <div>
                <h2
                  className="text-3xl md:text-4xl font-normal text-[hsl(var(--navy))] mb-3"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  Featured aircraft models
                </h2>
                <div className="h-px w-24 bg-[hsl(var(--gold))]" />
              </div>
              <Link
                to="/aircraft-exchange"
                className="hidden md:inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-colors duration-200"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.featuredAircraft.viewAllLabel} →
              </Link>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {home.featuredAircraft.aircraft.map((aircraft, i) => (
                <motion.div
                  key={aircraft.id}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUpDelayed(i * 0.1)}
                  className="border border-[hsl(var(--gold)/0.5)] bg-white group"
                  style={{ borderRadius: '2px' }}
                >
                  <div className="relative overflow-hidden aspect-video">
                    <FeaturedAircraftMedia make={aircraft.make} model={aircraft.model} />
                    <div className="absolute top-3 right-3">
                      <span
                        className="px-2.5 py-1 text-[9px] tracking-[0.2em] uppercase bg-[hsl(var(--navy))] text-[hsl(var(--gold))]"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {aircraft.cabinClass}
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3
                          className="text-xl font-normal text-[hsl(var(--navy))] leading-tight"
                          style={{ fontFamily: 'var(--font-heading)' }}
                        >
                          {aircraft.make} {aircraft.model}
                        </h3>
                        <p
                          className="text-xs tracking-wide text-[hsl(var(--navy)/0.5)] mt-1"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          Model showcase
                        </p>
                      </div>
                      <p
                        className="text-lg font-medium text-[hsl(var(--navy))] tabular-nums"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[hsl(var(--gold)/0.3)] flex items-center justify-between">
                      <div>
                        <p
                          className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-0.5"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          Range
                        </p>
                        <p
                          className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          {aircraft.range}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-0.5"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          Cabin
                        </p>
                        <p
                          className="text-xs text-[hsl(var(--navy)/0.6)]"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          {aircraft.cabinLength}
                        </p>
                      </div>
                    </div>
                    <Link to={featuredModel(aircraft.make, aircraft.model) ? `/virtual-showroom/${featuredModel(aircraft.make, aircraft.model)?.id}` : '/virtual-showroom'} className="mt-5 block border-t border-[hsl(var(--gold)/0.3)] pt-4 text-xs uppercase tracking-[0.12em] text-[hsl(var(--navy))] hover:underline">Explore {aircraft.model} →</Link>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <p
                className="text-[10px] italic text-[hsl(var(--navy)/0.4)]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                Model reference only — not aircraft offered for sale. Specifications subject to confirmation.
              </p>
              <Link
                to="/aircraft-exchange"
                className="md:hidden text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.featuredAircraft.viewAllLabel} →
              </Link>
            </div>
          </div>
        </section>

        {/* GLOBAL NETWORK MAP */}
        <section className="bg-[hsl(var(--navy))] py-24 lg:py-32">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="mb-12"
            >
              <h2
                className="text-3xl md:text-4xl font-normal text-[hsl(var(--ivory))] mb-3"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {home.globalNetwork.heading}
              </h2>
              <div className="h-px w-24 bg-[hsl(var(--gold))] mb-4" />
              <p
                className="text-sm font-light text-[hsl(var(--ivory)/0.6)] max-w-lg"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.globalNetwork.subheading}
              </p>
            </motion.div>
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
            >
              <Suspense fallback={<div aria-hidden="true" style={{ aspectRatio: '16/7', minHeight: '280px' }} />}>
                <GlobalMap />
              </Suspense>
              <p
                className="mt-4 text-[10px] italic text-[hsl(var(--ivory)/0.3)]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.globalNetwork.disclaimer}
              </p>
            </motion.div>
          </div>
        </section>

        {/* OWNERSHIP INTELLIGENCE */}
        <section className="bg-[hsl(var(--ivory))] py-24 lg:py-32">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-start">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
              >
                <h2
                  className="text-3xl md:text-4xl font-normal text-[hsl(var(--navy))] mb-4"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  {home.ownershipIntelligence.heading}
                </h2>
                <div className="h-px w-24 bg-[hsl(var(--gold))] mb-8" />
                <p
                  className="text-sm leading-relaxed text-[hsl(var(--navy)/0.7)] mb-6"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.ownershipIntelligence.bodyText}
                </p>
                <p
                  className="text-sm leading-relaxed text-[hsl(var(--navy)/0.55)] mb-10"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.ownershipIntelligence.subText}
                </p>
                <Link
                  to="/ownership-intelligence"
                  className="inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-1 hover:border-[hsl(var(--gold))] transition-colors duration-200"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.ownershipIntelligence.ctaLabel} →
                </Link>
              </motion.div>

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUpDelayed(0.2)}
                className="bg-[hsl(var(--navy))] p-8 lg:p-10"
                style={{ borderRadius: '2px' }}
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p
                      className="text-[9px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-1"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      Ownership Model
                    </p>
                    <p
                      className="text-sm font-light text-[hsl(var(--ivory))]"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {home.ownershipIntelligence.demoAircraft}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-0 mb-8">
                  {home.ownershipIntelligence.rows.map((row, i) => (
                    <div
                      key={row.id}
                      className={
                        'flex items-center justify-between py-3.5 ' +
                        (i < home.ownershipIntelligence.rows.length - 1
                          ? 'border-b border-[hsl(var(--gold)/0.15)]'
                          : 'border-t border-[hsl(var(--gold)/0.4)] mt-1')
                      }
                    >
                      <span
                        className="text-xs text-[hsl(var(--ivory)/0.6)]"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {row.label}
                      </span>
                      <span
                        className={
                          'text-sm tabular-nums font-medium ' +
                          (i === home.ownershipIntelligence.rows.length - 1
                            ? 'text-[hsl(var(--gold))]'
                            : 'text-[hsl(var(--ivory))]')
                        }
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>

                <Suspense fallback={<div aria-hidden="true" className="h-28" />}>
                  <OwnershipChart />
                </Suspense>

                <p
                  className="mt-4 text-[9px] italic text-[hsl(var(--ivory)/0.3)]"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.ownershipIntelligence.demoDisclaimer}
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CHARTER NETWORK */}
        <section className="bg-[hsl(var(--navy))] py-24 lg:py-32">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="mb-12"
            >
              <h2
                className="text-3xl md:text-4xl font-normal text-[hsl(var(--ivory))] mb-3"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {home.charterNetwork.heading}
              </h2>
              <div className="h-px w-24 bg-[hsl(var(--gold))] mb-6" />
              <p
                className="text-sm font-light text-[hsl(var(--ivory)/0.6)] max-w-xl leading-relaxed"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.charterNetwork.bodyText}
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-0 mb-12">
              {home.charterNetwork.stats.map((stat, i) => (
                <motion.div
                  key={stat.id}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUpDelayed(i * 0.1)}
                  className={
                    'p-8 lg:p-10 border-[hsl(var(--gold)/0.2)] ' +
                    (i < home.charterNetwork.stats.length - 1
                      ? 'border-b md:border-b-0 md:border-r'
                      : '')
                  }
                >
                  <p
                    className="text-4xl lg:text-5xl font-normal text-[hsl(var(--gold))] mb-2 tabular-nums"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {stat.value}
                  </p>
                  <p
                    className="text-xs tracking-[0.2em] uppercase text-[hsl(var(--ivory))] mb-1"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {stat.label}
                  </p>
                  <p
                    className="text-xs text-[hsl(var(--ivory)/0.4)]"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {stat.subtext}
                  </p>
                </motion.div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <Link
                to="/charter-network"
                className="inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[hsl(var(--gold))] border border-[hsl(var(--gold))] px-6 py-3 hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.charterNetwork.ctaLabel} →
              </Link>
              <p
                className="text-[10px] italic text-[hsl(var(--ivory)/0.3)]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.charterNetwork.disclaimer}
              </p>
            </div>
          </div>
        </section>

        {/* TRANSACTION PROCESS */}
        <section className="bg-[hsl(var(--ivory))] py-24 lg:py-32">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="mb-16"
            >
              <h2
                className="text-3xl md:text-4xl font-normal text-[hsl(var(--navy))] mb-3"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {home.transactionProcess.heading}
              </h2>
              <div className="h-px w-24 bg-[hsl(var(--gold))]" />
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0">
              {home.transactionProcess.steps.map((step, i) => (
                <motion.div
                  key={step.id}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUpDelayed(i * 0.12)}
                  className={
                    'py-10 ' +
                    (i < home.transactionProcess.steps.length - 1
                      ? 'border-b lg:border-b-0 lg:border-r border-[hsl(var(--gold)/0.3)] pr-10 '
                      : '') +
                    (i > 0 ? 'lg:pl-10' : '')
                  }
                >
                  <p
                    className="text-4xl font-normal text-[hsl(var(--gold))] mb-4 tabular-nums"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {step.number}
                  </p>
                  <h3
                    className="text-xl font-normal text-[hsl(var(--navy))] mb-3"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {step.title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed text-[hsl(var(--navy)/0.55)]"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {step.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* PRIVATE OFFICE CTA */}
        <section className="relative py-32 lg:py-40 overflow-hidden bg-[hsl(var(--navy-deep))]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_50%,hsl(var(--gold)/0.12),transparent_42%)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-[hsl(var(--navy)/0.92)] via-[hsl(var(--navy)/0.75)] to-[hsl(var(--navy)/0.4)] pointer-events-none" />

          <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
              className="max-w-xl"
            >
              <motion.p
                variants={fadeUp}
                className="text-[10px] tracking-[0.3em] uppercase mb-4 text-[hsl(var(--gold))]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                Bespoke Advisory
              </motion.p>
              <motion.h2
                variants={fadeUp}
                className="text-4xl md:text-5xl lg:text-6xl font-normal text-[hsl(var(--ivory))] mb-5 leading-tight"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {home.privateOffice.heading}
              </motion.h2>
              <motion.p
                variants={fadeUp}
                className="text-sm font-light text-[hsl(var(--ivory)/0.7)] mb-10 leading-relaxed"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {home.privateOffice.subheading}
              </motion.p>
              <motion.div variants={fadeUp}>
                <Link
                  to="/private-office"
                  className="inline-block px-8 py-4 text-xs tracking-[0.2em] uppercase font-medium text-[hsl(var(--gold))] border border-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {home.privateOffice.ctaLabel}
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>
      </main>
    </>
  );
}
