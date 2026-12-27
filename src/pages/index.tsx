import { Suspense } from 'react';
import { ArrowRight } from 'lucide-react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import { aircraftPath, exteriorAsset, ownershipPath } from '@/lib/aircraft-assets';
import { requirePublicationApproval } from '@/lib/demo-mode';
import { lazyWithRetry as lazy } from '@/lib/lazy-with-retry';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import { home } from 'virtual:content';

const GlobalMap = lazy(() => import('@/components/GlobalMap'));
const flagship = SHOWROOM_AIRCRAFT.find(({ id }) => id === 'g800')!;
const collection = ['g800', 'g700', 'global-7500', 'king-air-360'].map(id =>
  SHOWROOM_AIRCRAFT.find(aircraft => aircraft.id === id)!,
);
const services = [
  ['Find an aircraft', '/aircraft-exchange'],
  ['Find your aircraft fit', '/mission-studio'],
  ['Sell an aircraft', '/exchange/seller'],
  ['Explore ownership costs', '/ownership-intelligence'],
  ['Charter & management', '/charter-network'],
  ['Explore membership', '/my-altivelor'],
];
const showroom = aircraftPath(flagship.id);
const copy = home.editorial;
const introduction = copy.hero.intro;

function EditorialLink({ to, children }: { to: string; children: string }) {
  return <Link to={to} className="house-link">{children}<ArrowRight size={16} aria-hidden="true" /></Link>;
}

export default function HomePage() {
  const hero = exteriorAsset(flagship);

  return (
    <>
      <Helmet>
        <title>Altivelor | Private Aviation, Elevated</title>
        <meta name="description" content={introduction} />
        <meta property="og:title" content="Altivelor | Private Aviation, Elevated" />
        <meta property="og:description" content={introduction} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://altivelor.com" />
      </Helmet>
      <main className="house-home">
        <section className="house-hero">
          {hero && <img className="house-hero-image" src={hero.url} alt="Gulfstream G800 on a runway" width={1536} height={1024} fetchPriority="high" />}
          <div className="house-wrap house-hero-copy">
            <p className="house-kicker">{copy.hero.eyebrow}</p>
            <h1>{copy.hero.firstLine}<br />{copy.hero.secondLine}</h1>
            <p>{introduction}</p>
            <div className="house-actions">
              <Link to="/aircraft-exchange" className="house-button">{copy.hero.primary}</Link>
              <EditorialLink to="/mission-studio">{copy.hero.secondary}</EditorialLink>
            </div>
          </div>
          {hero?.label === 'ai-generated' && <span className="house-hero-credit">Gulfstream G800 · Altivelor concept rendering</span>}
          {hero && hero.label !== 'ai-generated' && <span className="house-hero-credit">{hero.provenanceNote}</span>}
        </section>

        <section className="house-wrap house-section" aria-labelledby="collection-heading">
          <p className="house-kicker">{copy.collection.eyebrow}</p>
          <div className="house-section-heading">
            <h2 id="collection-heading">{copy.collection.firstLine}<br />{copy.collection.secondLine}</h2>
            <EditorialLink to="/virtual-showroom">{copy.collection.all}</EditorialLink>
          </div>
          <div className="house-collection">
            {collection.map(aircraft => (
              <article key={aircraft.id} data-featured-aircraft={aircraft.id}>
                <Link to={aircraftPath(aircraft.id)} className="house-aircraft-image" aria-label={`Explore ${aircraft.fullName}`}>
                  <AircraftExteriorMedia aircraft={aircraft} width={800} height={500} />
                </Link>
                <p className="house-kicker">{aircraft.cabinClass}</p>
                <h3>{aircraft.fullName}</h3>
                <div className="house-actions">
                  <EditorialLink to={aircraftPath(aircraft.id)}>{copy.collection.details}</EditorialLink>
                  <Link to={ownershipPath(aircraft.id)} className="house-underlink">{copy.collection.ownership}</Link>
                  <Link to={`/aircraft-exchange?q=${encodeURIComponent(aircraft.model)}`} className="house-underlink" aria-label={`Browse listings for ${aircraft.fullName}`}>View listings</Link>
                </div>
              </article>
            ))}
          </div>
          <p className="house-note">{copy.collection.note}</p>
        </section>

        <section className="house-dark house-section" aria-labelledby="showroom-heading">
          <div className="house-wrap house-split">
            {!requirePublicationApproval() && <figure className="house-figure">
              <img src="/media/cabins/g800/club-lounge.jpg" alt="Illustrative G800 club lounge with cream seats and dark wood cabinetry" loading="lazy" width={768} height={512} />
              <figcaption>Gulfstream G800 · AI-generated interior design concept</figcaption>
            </figure>}
            <div>
              <p className="house-kicker">{copy.showroom.eyebrow}</p>
              <h2 id="showroom-heading">{copy.showroom.title}</h2>
              <p>{copy.showroom.body}</p>
              <div className="house-actions">
                <EditorialLink to={`${showroom}?zone=club-lounge#cabin-interior-gallery`}>{copy.showroom.tour}</EditorialLink>
                <EditorialLink to={`${showroom}?panel=plan#cabin-interior-gallery`}>{copy.showroom.plan}</EditorialLink>
                <EditorialLink to={`${showroom}#passenger-scale`}>{copy.showroom.passenger}</EditorialLink>
              </div>
            </div>
          </div>
        </section>

        <section className="house-dark house-section house-mission" aria-labelledby="mission-heading">
          <div className="house-wrap">
            <p className="house-kicker">{copy.mission.eyebrow}</p>
            <div className="house-section-heading">
              <div>
                <h2 id="mission-heading">{copy.mission.title}</h2>
                <p>{copy.mission.body}</p>
              </div>
              <EditorialLink to="/mission-studio">{copy.mission.action}</EditorialLink>
            </div>
            <Suspense fallback={<div className="house-map-placeholder" />}>
              <GlobalMap />
            </Suspense>
          </div>
        </section>

        <section className="house-wrap house-section house-split" aria-labelledby="ownership-heading">
          <div>
            <p className="house-kicker">{copy.ownership.eyebrow}</p>
            <h2 id="ownership-heading">{copy.ownership.title}</h2>
            <p>{copy.ownership.body}</p>
            <EditorialLink to="/ownership-intelligence">{copy.ownership.action}</EditorialLink>
          </div>
          <dl className="house-ledger">
            <div><dt>Acquisition</dt><dd>Purchase, financing and transaction costs</dd></div>
            <div><dt>Annual operations</dt><dd>Crew, insurance, hangar, fuel and maintenance</dd></div>
            <div><dt>Charter potential</dt><dd>Editable utilization and revenue assumptions</dd></div>
            <div><dt>Lifecycle</dt><dd>Depreciation and long-term planning</dd></div>
          </dl>
        </section>

        <section className="house-dark house-section" aria-labelledby="standard-heading">
          <div className="house-wrap house-split">
            <div>
              <p className="house-kicker">{copy.standard.eyebrow}</p>
              <h2 id="standard-heading">{copy.standard.title}</h2>
              <p>{copy.standard.body}</p>
              <EditorialLink to="/exchange">{copy.standard.action}</EditorialLink>
            </div>
            <ul className="house-criteria">
              <li>Identity and authority to sell</li>
              <li>Aircraft documentation and records</li>
              <li>Protected introductions and transaction transparency</li>
              <li>Independent verification and settlement</li>
            </ul>
          </div>
        </section>

        <section className="house-wrap house-section house-split">
          <div>
            <p className="house-kicker">{copy.seller.eyebrow}</p>
            <h2>{copy.seller.title}</h2>
            <p>{copy.seller.body}</p>
            <EditorialLink to="/exchange/seller">{copy.seller.action}</EditorialLink>
          </div>
          <div>
            <p className="house-kicker">{copy.one.eyebrow}</p>
            <h2>{copy.one.title}</h2>
            <p>{copy.one.body}</p>
            <div className="house-actions">
              <EditorialLink to="/my-altivelor">{copy.one.action}</EditorialLink>
              <EditorialLink to="/partner-alliance">{copy.one.alliance}</EditorialLink>
            </div>
          </div>
        </section>

        <section className="house-dark house-section house-private">
          <div className="house-wrap">
            <p className="house-kicker">{copy.privateClient.eyebrow}</p>
            <h2>{copy.privateClient.title}</h2>
            <div className="house-actions">
              <EditorialLink to="/private-office">{copy.privateClient.advice}</EditorialLink>
              <EditorialLink to="/client-login">{copy.privateClient.access}</EditorialLink>
            </div>
          </div>
        </section>
        <nav aria-label="Explore Altivelor services" className="house-dark house-service-nav">
          <div className="house-wrap">
            {services.map(([label, to]) => <Link key={to} to={to} className="house-underlink">{label}</Link>)}
          </div>
        </nav>
      </main>
    </>
  );
}
