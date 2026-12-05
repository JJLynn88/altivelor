import { lazy, Suspense } from 'react';
import { aircraftPath } from '@/lib/aircraft-assets';
import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import { ArrowRight, ShieldCheck, Layers, ChartNoAxesColumnIncreasing, Globe2, LockKeyhole, BriefcaseBusiness, Compass, Armchair, Crown, Tag } from 'lucide-react';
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

const services = [
  { title: 'Altivelor Approved', detail: 'Aircraft verification framework', to: '/exchange', Icon: ShieldCheck },
  { title: 'Mission Studio', detail: 'Plan, model and compare', to: '/mission-studio', Icon: Layers },
  { title: 'Ownership Intelligence', detail: 'Model operating economics', to: '/ownership-intelligence', Icon: ChartNoAxesColumnIncreasing },
  { title: 'Global Charter Network', detail: 'Explore charter options', to: '/charter-network', Icon: Globe2 },
  { title: 'Escrow & Settlement', detail: 'Explore closing workflows', to: '/escrow-settlement', Icon: LockKeyhole },
  { title: 'Private Office', detail: 'Aviation advisory services', to: '/private-office', Icon: BriefcaseBusiness },
];

function EditorialAircraft({ make, model }: { make: string; model: string }) {
  const aircraft = featuredModel(make, model);
  return (
    <article className="relative isolate overflow-hidden rounded-md bg-[hsl(var(--navy))] text-white w-full min-w-0 aspect-[4/3] md:aspect-[16/10] group" data-featured-aircraft={aircraft?.id}>
      {aircraft && (
        <div className="absolute inset-0 transition-transform duration-700 motion-reduce:transition-none group-hover:scale-[1.03]">
          <AircraftExteriorMedia aircraft={aircraft} width={800} height={500} />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#081520] via-[#081520]/10 to-black/25 pointer-events-none" />
      <span className="absolute top-4 left-4 text-[11px] uppercase tracking-[0.15em] text-[#f0d7a3]">{aircraft?.cabinClass ?? 'Aircraft model'}</span>
      <Link to={aircraft ? aircraftPath(aircraft.id) : '/virtual-showroom'} className="absolute inset-0 z-20 flex items-end p-5 pb-9 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#f0d7a3]" aria-label={`Explore ${make} ${model}`}>
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h3 className="text-2xl lg:text-3xl leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>{make} {model}</h3>
            <p className="text-sm text-white/90 mt-1">{aircraft?.tagline ?? 'Explore the aircraft and its mission capabilities.'}</p>
          </div>
          <span className="shrink-0 border border-[#d7ba85] p-2.5 text-[#f0d7a3]"><ArrowRight aria-hidden="true" size={20} /></span>
        </div>
      </Link>
    </article>
  );
}

const entryPoints = [
  { title: 'Mission Studio', copy: 'Tell us where life takes you and see which aircraft fit the mission, passengers and budget.', to: '/mission-studio', cta: 'Plan a mission', Icon: Compass },
  { title: 'Interactive cabin visualization', copy: 'Walk the cabin at your own height and compare real dimensions across 25 aircraft.', to: '/virtual-showroom', cta: 'Enter the showroom', Icon: Armchair },
  { title: 'Ownership Intelligence', copy: 'Model acquisition, operating cost and charter offset before you commit.', to: '/ownership-intelligence', cta: 'Model ownership', Icon: ChartNoAxesColumnIncreasing },
  { title: 'Altivelor Approved', copy: 'Our verification framework: identity, authority to sell and aircraft records reviewed before any introduction.', to: '/exchange', cta: 'See how it works', Icon: ShieldCheck },
  { title: 'Altivelor One', copy: 'The owner membership: portfolio, saved missions, service requests and reminders in one private place.', to: '/my-altivelor', cta: 'Open member area', Icon: Crown },
  { title: 'Sell your aircraft', copy: 'Register as a seller. Every buyer introduction requires your approval.', to: '/exchange/seller', cta: 'List your aircraft', Icon: Tag },
];

export default function HomePage() {
  return (
    <>
      <Helmet>
        <title>Altivelor — The World of Private Aviation, Connected</title>
        <meta
          name="description"
          content="Explore aircraft, compare missions and model ownership economics with Altivelor."
        />
        <meta property="og:title" content="Altivelor — The World of Private Aviation, Connected" />
        <meta property="og:description" content="Buy the aircraft you need, not the aircraft someone wants to sell you." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://altivelor.com" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <main>
        {/* HERO — approved editorial layout, existing locally served hero asset */}
        <section className="relative isolate overflow-hidden bg-[#0b1925] min-h-[560px] lg:min-h-[460px] xl:min-h-[500px] pt-20 lg:pt-24 flex items-center">
          <img src="/media/hero/runway-sunset.jpg" alt="A luxury private jet at sunset with illuminated boarding stairs. Original Altivelor concept rendering." className="absolute inset-0 h-full w-full object-cover object-[70%_58%] lg:translate-x-[3%]" loading="eager" fetchPriority="high" width={1920} height={1080} />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081520]/90 via-[#081520]/45 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#081520]/85 to-transparent" />
          <div className="relative w-full max-w-[1600px] mx-auto px-6 lg:px-12 xl:px-[4.5%] py-10 lg:py-8">
            <p className="flex items-center gap-3 text-xs uppercase tracking-[0.15em] text-[#e5ca94] mb-5"><span className="w-12 h-px bg-[#d6b981]" />The trusted standard in private aviation</p>
            <h1 className="text-4xl sm:text-5xl 2xl:text-6xl font-normal leading-[1.1] text-white max-w-3xl" style={{ fontFamily: 'var(--font-heading)' }}>Acquire. Operate. Exchange.</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90">A private aviation platform for owners, buyers, sellers and operators. Explore aircraft, plan your missions and understand the economics of ownership.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/aircraft-exchange" className="inline-flex items-center gap-3 rounded-sm bg-[#d8ba83] px-6 py-3.5 text-xs uppercase tracking-widest font-semibold text-[#0b1925] hover:bg-[#f1d9ab]">Explore aircraft <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link to="/mission-studio" className="inline-flex items-center gap-3 rounded-sm border border-[#e4cda3] px-6 py-3.5 text-xs uppercase tracking-widest font-medium text-white hover:bg-white/10">Explore the platform</Link>
              <Link to="/exchange/seller" className="inline-flex items-center px-4 py-3.5 text-xs uppercase tracking-widest text-white underline underline-offset-4">Sell your aircraft</Link>
            </div>
          </div>
        </section>
        <nav aria-label="Explore Altivelor services" className="bg-[#0b1925] border-y border-[#d6b981]/30 text-white">
          <div className="max-w-[1600px] mx-auto px-6 lg:px-12 xl:px-[4.5%] grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-x-5 gap-y-1 py-3">
            {services.map(({ title, detail, to, Icon }) => (
              <Link key={title} to={to} className="flex items-center gap-3 py-3 group hover:text-[#f0d7a3]">
                <Icon size={27} strokeWidth={1.5} className="shrink-0 text-[#e5ca94]" aria-hidden="true" />
                <div><div className="text-sm font-medium leading-tight">{title}</div><div className="text-xs leading-tight mt-1 text-white/75">{detail}</div></div>
              </Link>
            ))}
          </div>
        </nav>
        {/* FEATURED AIRCRAFT */}
        <section className="bg-[hsl(var(--ivory))] py-7 lg:py-8">
          <div className="max-w-[1600px] mx-auto px-6 lg:px-12 xl:px-[4.5%]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
              <div><h2 className="text-3xl md:text-4xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Featured Aircraft</h2><div className="mt-3 h-px w-24 bg-[#b49a68]" /></div>
              <Link to="/virtual-showroom" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-medium text-[hsl(var(--navy))] hover:underline">View all aircraft <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {home.featuredAircraft.aircraft.map(aircraft => <EditorialAircraft key={aircraft.id} make={aircraft.make} model={aircraft.model} />)}
            </div>
            <p className="mt-4 text-xs text-[hsl(var(--navy)/0.65)]">Model showcases — not aircraft offered for sale. Reference imagery and configurations may differ from individual aircraft.</p>
          </div>
        </section>

        {/* ENTRY POINTS */}
        <section className="bg-[#0b1925] py-14 lg:py-16" aria-labelledby="entry-points-heading">
          <div className="max-w-[1600px] mx-auto px-6 lg:px-12 xl:px-[4.5%]">
            <h2 id="entry-points-heading" className="text-3xl md:text-4xl text-white" style={{ fontFamily: 'var(--font-heading)' }}>Begin where it matters to you</h2>
            <div className="mt-3 h-px w-24 bg-[#b49a68]" />
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {entryPoints.map(({ title, copy, to, cta, Icon }) => (
                <Link key={title} to={to} className="group flex flex-col border border-[#d6b981]/30 bg-[#0f2133] p-6 transition-colors hover:border-[#d6b981] hover:bg-[#13293f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0d7a3]">
                  <Icon size={28} strokeWidth={1.4} className="text-[#e5ca94]" aria-hidden="true" />
                  <h3 className="mt-4 text-xl text-white" style={{ fontFamily: 'var(--font-heading)' }}>{title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-white/75">{copy}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#e5ca94]">{cta} <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-1" /></span>
                </Link>
              ))}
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
