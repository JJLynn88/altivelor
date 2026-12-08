import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { Helmet } from '@dr.pogodin/react-helmet';
import { aircraftPath } from '@/lib/aircraft-assets';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import { calculateScenario, OWNERSHIP_FIELDS, type OwnershipScenario, type Confidence } from '@/lib/ownership-scenario';

const priority = ['g800', 'g700', 'king-air-360', 'pc-12-ngx', 'phenom-300e'];
const storageKey = 'altivelor.ownership.scenarios.v1';
const cash = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const field = 'block w-full min-w-0 border border-[hsl(var(--gold)/0.65)] bg-white p-2 text-sm';
const button = 'min-h-11 border border-current px-4 py-2 text-sm font-semibold';
const nbaa = 'https://nbaa.org/flight-department-administration/aircraft-operating-ownership-options/';

export default function OwnershipScenarioDashboard() {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const requested = SHOWROOM_AIRCRAFT.find(a => a.id === params.get('aircraft') || a.fullName === params.get('aircraft'));
  const mission = state?.missionAircraftId === requested?.id ? state : undefined;
  const hours: unknown = mission?.missionAnnualHours;
  const origin: unknown = mission?.missionOrigin;
  const [scenario, setScenario] = useState<OwnershipScenario>(() => ({
    aircraftId: requested?.id ?? 'g800', airport: typeof origin === 'string' ? origin : '',
    inputs: typeof hours === 'number' && Number.isFinite(hours) && hours >= 0 && hours <= 8760
      ? { hours: { value: hours, source: 'Mission Studio preliminary screening', observedOn: new Date().toISOString().slice(0, 10), geography: typeof origin === 'string' ? origin : 'Mission Studio route profile', confidence: 'estimate' } } : {},
  }));
  const [batch, setBatch] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<OwnershipScenario[]>([]);
  const [status, setStatus] = useState('');
  const { missing, results } = calculateScenario(scenario.inputs);
  const aircraftName = (id: string) => SHOWROOM_AIRCRAFT.find(a => a.id === id)?.fullName ?? id;
  const legacy = new URLSearchParams({ view: 'illustrative', aircraft: scenario.aircraftId });

  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(parsed)) setSaved(parsed.filter(item =>
        item?.inputs && typeof item.airport === 'string' && SHOWROOM_AIRCRAFT.some(a => a.id === item.aircraftId)).slice(0, 4));
    } catch {
      // Storage access can be disabled by the browser.
    }
  }, []);

  const store = (next: OwnershipScenario[]) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      setStatus('Updated scenarios saved in this browser.');
    } catch {
      setStatus('Browser storage is unavailable.');
    }
  };

  function downloadReport() {
    if (!results) return;
    const text = [
      'ALTIVELOR | OWNERSHIP SCENARIO',
      aircraftName(scenario.aircraftId), scenario.airport || 'Base unspecified', 'Currency USD',
      '',
      'ASSUMPTIONS',
      ...OWNERSHIP_FIELDS.map(([key, label, unit]) => {
        const input = scenario.inputs[key];
        return input ? [label, input.value, unit, input.source, input.observedOn, input.geography, input.confidence].join(' | ') : label + ' | Not applicable';
      }),
      '', 'CASH REQUIREMENTS',
      `Closing cash ${cash.format(results.cashAtClosing)}`,
      `Year-one average monthly cash ${cash.format(results.monthlyCash)}`,
      `Year-one average monthly cash after hypothetical charter ${cash.format(results.monthlyCashAfterCharter)}`,
      '', 'AT SALE',
      ...results.horizons.map(row => `${row.years} years | Residual ${cash.format(row.resale)} | Loan payoff ${cash.format(row.balance)} | Net cash ${cash.format(row.netCash)} | Economic cost ${cash.format(row.economicCost)} | Net cash after hypothetical charter ${cash.format(row.netCashAfterCharter)}`),
      '', 'Constant nominal cash costs and utilization. Customer-recorded sources require independent verification.',
      `Ownership guidance ${nbaa}`,
    ].join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `altivelor-ownership-${scenario.aircraftId}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <Helmet><title>Ownership Intelligence — Altivelor</title></Helmet>
    <main className="house-home">
      <section className="house-dark pb-11 pt-32">
        <div className="house-wrap">
          <p className="house-kicker">Altivelor Intelligence</p>
          <h1 className="text-5xl md:text-7xl">Ownership Intelligence</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed">Build an acquisition and operating scenario from dated assumptions. See cash requirements and economic cost side by side.</p>
          <div className="mt-3 flex flex-wrap gap-4">
            <Link className="house-link" to={`/ownership-intelligence?${legacy}`}>Open the illustrative calculator</Link>
            <Link className="house-link" to={aircraftPath(scenario.aircraftId)}
              state={scenario.aircraftId === requested?.id ? mission : undefined}>Return to aircraft showroom</Link>
          </div>
        </div>
      </section>
      <section className="house-wrap py-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Aircraft
            <select aria-label="Aircraft" className={field} value={scenario.aircraftId} onChange={event => {
              setScenario({ ...scenario, aircraftId: event.target.value, inputs: {} });
              setBatch({});
            }}>
              <optgroup label="Priority aircraft">{priority.map(id => <option key={id} value={id}>{aircraftName(id)}</option>)}</optgroup>
              <optgroup label="Other showroom aircraft">{SHOWROOM_AIRCRAFT.filter(a => !priority.includes(a.id)).map(a => <option key={a.id} value={a.id}>{a.fullName}</option>)}</optgroup>
            </select>
          </label>
          <label>Home airport or market
            <input className={field} value={scenario.airport} maxLength={100} onChange={event => setScenario({ ...scenario, airport: event.target.value })} />
          </label>
        </div>

        <details open className="mt-6 border-y border-[hsl(var(--gold)/0.6)]">
          <summary className="cursor-pointer py-4 font-semibold">Record financial assumptions</summary>
          <p className="mb-4 text-sm">Apply one source to the amounts it covers. Submit again with a different source for other amounts. Leave unknown amounts blank and enter zero for costs that do not apply.</p>
          <form className="space-y-4 pb-5" onSubmit={event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const source = String(form.get('source') ?? '').trim();
            const observedOn = String(form.get('observed') ?? '');
            const geography = String(form.get('geography') ?? '').trim();
            if (!source || !geography) return;
            const confidence = String(form.get('confidence')) as Confidence;
            const inputs = { ...scenario.inputs };
            for (const [key] of OWNERSHIP_FIELDS) {
              if (batch[key]?.trim()) inputs[key] = { value: Number(batch[key]), source, observedOn, geography, confidence };
            }
            setScenario({ ...scenario, inputs });
            setBatch({});
            setStatus('Assumptions recorded.');
          }}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label>Source or document<input className={field} name="source" maxLength={160} required /></label>
              <label>Observation date<input className={field} name="observed" type="date" required /></label>
              <label>Geographic applicability<input className={field} name="geography" maxLength={100} placeholder={scenario.airport || 'Airport or market'} required /></label>
              <label>Confidence<select className={field} name="confidence"><option value="assumption">Customer assumption</option><option value="estimate">Estimate</option><option value="documented">Customer-supplied document</option></select></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {OWNERSHIP_FIELDS.map(([key, label, unit, max]) => <div key={key}>
                <label className="text-sm">{label} <span className="text-xs">({unit})</span>
                  <input className={field} type="number" step="any" min={0} max={max} value={batch[key] ?? ''} onChange={event => setBatch({ ...batch, [key]: event.target.value })} />
                </label>
                {scenario.inputs[key] && <div className="text-xs leading-relaxed">
                  <p className="break-words">{scenario.inputs[key].value.toLocaleString()} · {scenario.inputs[key].source} · {scenario.inputs[key].observedOn} · {scenario.inputs[key].geography} · {scenario.inputs[key].confidence}</p>
                  <button type="button" className="underline" onClick={() => {
                    const inputs = { ...scenario.inputs };
                    delete inputs[key];
                    setScenario({ ...scenario, inputs });
                  }}>Remove recorded value</button>
                </div>}
              </div>)}
            </div>
            <button className={`${button} bg-[hsl(var(--navy))] text-white`}>Record amounts</button>
          </form>
        </details>

        <div className="my-6 flex flex-wrap gap-2">
          <button className={button} onClick={() => store([scenario, ...saved.filter(item => item.aircraftId !== scenario.aircraftId)].slice(0, 4))}>Save aircraft scenario</button>
          <button className={button} disabled={!results} onClick={downloadReport}>Download report</button>
        </div>
        <p role="status" className="text-sm">{status}</p>
        {!results ? <div className="my-5 border-l-2 border-[hsl(var(--gold))] pl-4">
          <p className="font-semibold">Inputs needed for a complete scenario</p>
          <p className="mt-1 text-sm">{missing.join(' · ')}</p>
        </div> : <>
          <h2 className="mt-6">Cash and economic cost</h2>
          <dl className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ['Acquisition price', results.price], ['Closing expenses', results.closing], ['Amount financed', results.principal], ['Cash at closing', results.cashAtClosing],
              ['Loan payment per month', results.payment], ['Year-one principal', results.yearOnePrincipal], ['Year-one interest', results.yearOneInterest],
              ['Fixed costs per year', results.fixed], ['Cash operating costs per year', results.annualOperating],
              ['Dry hourly operating cost', results.dry], ['Wet hourly operating cost', results.wet],
              ['Year-one average monthly cash', results.monthlyCash], ['Gross annual charter receipts', results.receipts],
              ['Annual charter commission', results.commission], ['Incremental annual charter costs', results.charterExpense],
              ['Repositioning cost within charter costs', results.charterRepositioning], ['Maintenance within charter costs', results.charterMaintenance],
              ['Net annual charter contribution', results.charterNet], ['Average monthly cash after charter', results.monthlyCashAfterCharter],
              ['Monthly cash increase if fuel rises 10%', results.monthlyFuelSensitivity],
            ] as const).map(([label, value]) => <div className="border-b border-[hsl(var(--gold)/0.6)] py-2" key={label}>
              <dt className="text-sm">{label}</dt><dd className="text-xl tabular-nums">{cash.format(value)}</dd>
            </div>)}
          </dl>
          <p className="text-sm">Dry hourly costs include variable maintenance and trip fees. Wet adds fuel. Cash includes principal and interest. Economic cost includes interest and depreciation. Charter figures are hypothetical.</p>
          <div className="my-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="text-left font-semibold">Ownership at sale</caption>
              <thead><tr>{['Years', 'Residual value', 'Loan payoff', 'Net cash cost', 'Economic cost', 'Net cash after charter'].map(label => <th className="p-2" key={label}>{label}</th>)}</tr></thead>
              <tbody>{results.horizons.map(row => <tr key={row.years} className="border-t border-[hsl(var(--gold)/0.5)]">
                <th scope="row" className="p-2">{row.years}</th>
                {[row.resale, row.balance, row.netCash, row.economicCost, row.netCashAfterCharter].map((value, index) => <td className="p-2 tabular-nums" key={index}>{cash.format(value)}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </>}
        {!!saved.length && <section className="my-6">
          <h2>Saved aircraft comparison</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{saved.map(item => {
            const result = calculateScenario(item.inputs).results;
            return <li key={item.aircraftId} className="border border-[hsl(var(--gold)/0.6)] p-3">
              <p className="font-semibold">{aircraftName(item.aircraftId)}</p>
              <p className="text-sm">{result ? `${cash.format(result.monthlyCash)} average monthly cash` : 'Inputs pending'}</p>
              <button className="min-h-11 underline" onClick={() => { setScenario(item); setBatch({}); }}>Load scenario</button>
            </li>;
          })}</ul>
        </section>}
        <p className="mt-5 text-sm">Scenarios use constant nominal prices and utilization. Sources are recorded as supplied by the customer. <a className="underline" href={nbaa}>NBAA aircraft ownership guidance</a></p>
      </section>
    </main>
  </>;
}
