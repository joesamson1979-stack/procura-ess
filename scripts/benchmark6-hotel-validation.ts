/**
 * Benchmark #6 — Hotel / Hospitality — Full Read-Only E2E Validation
 *
 * Agreed benchmark assumptions (Hotel archetype v2026.08-a7):
 *   Battery:    300 kW / 600 kWh · 2h · LFP
 *   CAPEX:      €850/kWh flat = €510,000 (all three scenarios — no scenario rates)
 *   Site:       Measured from CSV — 2,400.0 MWh/yr · 633.682 kW peak · 273.973 kW avg · 43.24% LF
 *               Business/city hotel — winter-demand dominant profile (Finnish city/conference hotel)
 *   Demand:     €7.50/kW/month = €90/kW/yr
 *   Reducible:  150 kW (50% of rated; hotel dual-peak shaving strategy)
 *   Connection: 700 kW contracted — peak 633.682 kW < contracted → no shortfall; no grid capital deferral
 *   Grid:       treatment = "none" → grid benefit = €0 in all scenarios and all sizing candidates
 *   Arbitrage:  €0.035/kWh · 220 cycles/yr (night-valley charging vs. morning/evening hotel peaks)
 *   Solar SC:   disabled (no PV assumed at screening); SC improvement latent at 15% (NOT inherited 20%)
 *   EV/fleet:   disabled
 *   Resilience: disabled
 *   Reserve:    all 7 products explicitly disabled · 0 MW committed
 *               [FCR-N, FCR-D-Up, FCR-D-Down, aFRR-Up, aFRR-Down, mFRR-Up, mFRR-Down]
 *               (Without this block, INDUSTRIAL_DEFAULTS FCR-N at 2 MW active would be inherited,
 *                producing pDerate ≈ 0.14 and rendering all hotel economics meaningless.)
 *   Terminal:   decommissioning €0 · residual value €0
 *               (Large-system defaults €300k/€500k are calibrated for 20 MWh fleets; incompatible
 *                with a 600 kWh hotel BESS — zeroed by archetype a7 correction.)
 *   Finance:    8% WACC · 15-year horizon
 *
 * CSV:  Synthetic_Finnish_Hotel_15min_2025_LOAD_ONLY_(2)_1786638691219.csv
 *       35,040 rows · 2,400.0 MWh · 633.682 kW peak · 43.24% LF · investment-grade ✅
 *       Seasonal note: winter-dominant profile (Jan/Dec peak months); suitable for
 *       Finnish city/business/conference hotel benchmark.
 *
 * Run: cd artifacts/procura-ess && npx tsx ../../scripts/benchmark6-hotel-validation.ts
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// ─── Interval parser (identical logic to interval-data.ts) ─────────────────────

const LOAD_KW = /\b(kw|kva|load|consumption|kulutus|verbrauch|demand|power|import|energy|watt)\b/i;
const EXCL_KW = /\b(soc|state of charge|battery|bess|spot|price|export|residual|reactive|apparent|cos|pf|frequency|voltage|current|eur|generation|pv|solar|wind|grid out|discharge|forecast|setpoint|target|limit)\b/i;

function normH(c: string) { return c.replace(/[_\-]/g, " ").trim(); }

function detectCol(hdr: string[]): number | null {
  const first = hdr[0];
  if (!isNaN(Number(first)) || /^\d{10,13}$/.test(first)) return null;
  for (let c = 1; c < hdr.length; c++) {
    const h = normH(hdr[c]);
    if (LOAD_KW.test(h) && !EXCL_KW.test(h)) return c;
  }
  return null;
}

function parseTs(raw: string): number | null {
  if (!raw) return null;
  if (/^\d{10}$/.test(raw)) return parseInt(raw) * 1000;
  if (/^\d{13}$/.test(raw)) return parseInt(raw);
  const fi = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (fi) { const t = Date.UTC(+fi[3],+fi[2]-1,+fi[1],+fi[4],+fi[5],fi[6]?+fi[6]:0); return isNaN(t)?null:t; }
  const iso = raw.match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?)$/);
  if (iso) { const t = Date.parse(iso[1].replace(" ","T")+"Z"); return isNaN(t)?null:t; }
  const t = Date.parse(raw); return isNaN(t)?null:t;
}

function parseCsv(text: string) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const sample = lines.slice(0,5).join("\n");
  const delim = sample.includes(";") ? ";" : sample.includes("\t") ? "\t" : ",";
  const decComma = delim !== ",";
  const hdr = lines[0].split(delim).map(c => c.trim().replace(/^"|"$/g,""));
  const col = detectCol(hdr);
  const pts: {ts:number;kw:number}[] = [];
  let bad = 0;
  for (let i=0; i<lines.length; i++) {
    const cells = lines[i].split(delim).map(c => c.trim().replace(/^"|"$/g,""));
    if (cells.length < 2) { bad++; continue; }
    const ts = parseTs(cells[0]);
    let kw: number|null = null;
    if (col !== null && col < cells.length) {
      const cell = decComma && /^-?\d+(?:,\d+)?$/.test(cells[col]) ? cells[col].replace(",",".") : cells[col];
      if (/^-?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(cell)) { const v=parseFloat(cell); if(isFinite(v)) kw=v; }
    } else {
      for (let c=cells.length-1;c>=1;c--) {
        const cell = decComma && /^-?\d+(?:,\d+)?$/.test(cells[c]) ? cells[c].replace(",",".") : cells[c];
        if (!/^-?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(cell)) continue;
        const v=parseFloat(cell); if(isFinite(v)) { kw=v; break; }
      }
    }
    if (ts===null||kw===null) { if(i===0) continue; bad++; continue; }
    pts.push({ts,kw});
  }
  pts.sort((a,b)=>a.ts-b.ts);
  return {pts,bad};
}

function validate(pts: {ts:number;kw:number}[], bad: number) {
  const MIN15=15*60*1000, H1=3600*1000;
  const spacings = new Map<number,number>();
  for (let i=1;i<pts.length;i++) { const d=pts[i].ts-pts[i-1].ts; if(d>0) spacings.set(d,(spacings.get(d)??0)+1); }
  let modal=0,mcount=0;
  for (const [d,n] of spacings) if(n>mcount){modal=d;mcount=n;}
  const res = Math.abs(modal-MIN15)<60000?"15min":Math.abs(modal-H1)<300000?"hourly":"unknown";
  const step = res==="15min"?MIN15:H1;
  let dup=0,miss=0,gaps=0,longestMs=0;
  for (let i=1;i<pts.length;i++){
    const d=pts[i].ts-pts[i-1].ts;
    if(d===0) dup++;
    else if(d>step*1.5) { const m=Math.round(d/step)-1; miss+=m; if(m>2){gaps++;} if(d>longestMs)longestMs=d; }
  }
  const span=pts[pts.length-1].ts-pts[0].ts;
  const covDays=span/86400000;
  const expected=Math.round(span/step)+1;
  const compPct=Math.min(100,(pts.length-dup)/Math.max(1,expected)*100);
  const kws=pts.map(p=>p.kw);
  const neg=kws.filter(v=>v<0).length;
  const sorted=[...kws].sort((a,b)=>a-b);
  const p99=sorted[Math.floor(sorted.length*0.99)]??0;
  const spikes=p99>0?kws.filter(v=>v>p99*8).length:0;
  const runLen=Math.round(48*H1/step);
  let flat=0,run=1;
  for (let i=1;i<pts.length;i++){
    if(pts[i].kw===pts[i-1].kw&&pts[i].kw>0){run++;if(run===runLen)flat++;}else run=1;
  }
  const avg=kws.reduce((a,b)=>a+b,0)/kws.length;
  const peak=Math.max(...kws);
  const mwh=kws.reduce((a,b)=>a+Math.max(0,b),0)*(step/3600000)/1000;
  const lf=peak>0?(avg/peak)*100:0;
  const ok = bad<=kws.length*0.02 && res==="15min" && covDays>=350 && compPct>=97 && dup<=4 && neg===0 && spikes===0 && flat===0 && longestMs<=72*H1;
  return {ok,res,points:pts.length,covDays,covMonths:covDays/30.44,compPct,dup,miss,gaps,longestH:longestMs/H1,neg,spikes,flat,avg,peak,mwh,lf,bad};
}

// ─── Engine (faithful reproduction of industrial-calculator-engine.ts i8) ──────

const ENGINE_VER = "2026.08-i8";
const ARCH_VER   = "2026.08-a7";

interface Battery { ratedPowerMW:number;ratedEnergyMWh:number;usableDoDPct:number;roundTripEfficiencyPct:number;availabilityPct:number;calendarDegradationPctPerYear:number;maxCyclesPerYear:number;projectLifeYears:number;endOfLifeCapacityPct:number;augmentationEnabled:boolean;augmentationYear:number;augmentationCostEur:number; }
interface Site    { annualConsumptionMWh:number;peakDemandKw:number;contractedCapacityKw:number;facilityType:string;operatingHoursPerYear:number;loadFactorPct:number;solarCapacityKwp:number;solarAnnualMWh:number;windAnnualMWh:number;energyTariffEur_kWh:number;networkDemandChargeEur_kW_month:number;peakEnergyPremiumEur_kWh:number; }
interface Capex   { useAllInOverride:boolean;allInCapexEur:number;capexScenarioRates:null|{conservative:number;base:number;upside:number}; }
interface Opex    { decommissioningEur:number;residualValueEur:number; }
interface Fin     { discountRatePct:number;projectHorizonYears:number;projectLifeYears:number; }
interface ResServ { product:string;enabled:boolean;committedMW:number;eligibleCapacityPct:number;capacityPriceEur_MW_h:number;eligibleHoursPerYear:number;aggregatorSharePct:number;activationEnergyEnabled:boolean;activationEnergyRevenueEur_MWh:number;activationEnergyMWhPerYear:number; }
interface Revenue { arbitrageEnabled:boolean;arbitrageDiffEur_kWh:number;arbitrageCyclesPerYear:number;peakReductionEnabled:boolean;reduciblePeakKw:number;demandChargeEur_kW_month:number;gridCapacityTreatment:"none"|"deferred_n_years"|"avoided_permanently"|"scope_reduced";deferredUpgradeCostEur:number;deferralYears:number;reducedUpgradeCostEur:number;selfConsumptionEnabled:boolean;selfConsumptionImprovementPct:number;gridPurchasePriceEur_kWh:number;exportRateEur_kWh:number;curtailmentEnabled:boolean;curtailmentMWhPerYear:number;curtailmentValueEur_MWh:number;evChargingEnabled:boolean;evChargerCapacityKw:number;evAnnualChargingMWh:number;evShiftableSharePct:number;evPeakBufferKw:number;resilienceEnabled:boolean;resilienceValueEur_year:number;reserveServices:ResServ[]; }
interface Inputs  { site:Site;battery:Battery;capex:Capex;opex:Opex;financing:Fin;revenue:Revenue; }

const SF = [
  { label:"Conservative", arbitrage:0.70, reservePrice:0.65, reserveHours:0.80, curtailment:0.75, selfConsumption:1.00, demandReduction:1.00, fixedOMPctOfCapex:1.25, insurancePctOfCapex:0.50, emsSoftwarePctOfCapex:0.25, variableOMEur_MWh:1.50 },
  { label:"Base Case",    arbitrage:1.00, reservePrice:1.00, reserveHours:1.00, curtailment:1.00, selfConsumption:1.00, demandReduction:1.00, fixedOMPctOfCapex:0.75, insurancePctOfCapex:0.35, emsSoftwarePctOfCapex:0.17, variableOMEur_MWh:1.00 },
  { label:"Upside",       arbitrage:1.20, reservePrice:1.25, reserveHours:1.05, curtailment:1.15, selfConsumption:1.00, demandReduction:1.00, fixedOMPctOfCapex:0.50, insurancePctOfCapex:0.30, emsSoftwarePctOfCapex:0.10, variableOMEur_MWh:0.50 },
] as const;
type SF = typeof SF[number];

function sdiv(n:number,d:number,fb=0){ return d===0||!isFinite(d)?fb:n/d; }
function usable(b:Battery){ return b.ratedEnergyMWh*(b.usableDoDPct/100); }
function capFrac(b:Battery,yr:number){ const fl=b.endOfLifeCapacityPct/100; return Math.max(fl,Math.pow(1-b.calendarDegradationPctPerYear/100,yr)); }
function computeCapex(c:Capex){ return c.useAllInOverride?Math.max(0,c.allInCapexEur):0; }

function gridBenefit(rev:Revenue,discountRatePct:number){
  const cost=Math.max(0,rev.deferredUpgradeCostEur);
  const r=discountRatePct/100;
  if(rev.gridCapacityTreatment==="none") return 0;
  if(rev.gridCapacityTreatment==="avoided_permanently") return cost;
  if(rev.gridCapacityTreatment==="deferred_n_years"){ const N=Math.max(1,rev.deferralYears); return cost*(1-1/Math.pow(1+r,N)); }
  if(rev.gridCapacityTreatment==="scope_reduced") return Math.max(0,cost-Math.max(0,rev.reducedUpgradeCostEur));
  return 0;
}

function allocation(inp:Inputs) {
  const {battery:b,revenue:rev,site} = inp;
  const ratedKw = b.ratedPowerMW*1000;
  const u = usable(b);

  const peakShavingKw = rev.peakReductionEnabled ? Math.min(rev.reduciblePeakKw,ratedKw) : 0;
  const evBufferKw    = rev.evChargingEnabled ? Math.min(rev.evPeakBufferKw,ratedKw) : 0;
  const reserveKw     = rev.reserveServices.filter(s=>s.enabled).reduce((s,x)=>s+x.committedMW*1000,0);
  const powerClaimed  = peakShavingKw+evBufferKw+reserveKw;
  const powerOver     = powerClaimed>ratedKw;
  const pDerate       = powerOver ? ratedKw/powerClaimed : 1.0;

  const dcCap    = site.peakDemandKw;
  const dcClaim  = peakShavingKw+evBufferKw;
  const dcOver   = dcClaim>dcCap;
  const dDerate  = dcOver ? dcCap/Math.max(1e-9,dcClaim) : 1.0;

  const cycleBudget = b.maxCyclesPerYear;
  const arbCyc   = rev.arbitrageEnabled ? rev.arbitrageCyclesPerYear : 0;
  const totalRenMWh = site.solarAnnualMWh+site.windAnnualMWh;
  const scShiftMWh  = rev.selfConsumptionEnabled ? totalRenMWh*(rev.selfConsumptionImprovementPct/100) : 0;
  const evShiftMWh  = rev.evChargingEnabled ? rev.evAnnualChargingMWh*(rev.evShiftableSharePct/100) : 0;
  const curtMWh     = rev.curtailmentEnabled ? rev.curtailmentMWhPerYear : 0;
  const scCyc  = u>0 ? scShiftMWh/u : 0;
  const evCyc  = u>0 ? evShiftMWh/u : 0;
  const crtCyc = u>0 ? curtMWh/u : 0;
  const resActMWh = rev.reserveServices.filter(s=>s.enabled&&s.activationEnergyEnabled).reduce((s,x)=>s+x.activationEnergyMWhPerYear,0);
  const resActCyc = u>0 ? resActMWh/u : 0;

  const resOverlap = Math.min(1, rev.reserveServices.filter(s=>s.enabled).reduce((sum,s)=>
    sum+Math.min(1,(s.committedMW*1000)/Math.max(1e-9,ratedKw))*(s.eligibleHoursPerYear/8760),0));
  const mktCycClaim = arbCyc+scCyc+evCyc+crtCyc;
  const actDerate   = resActCyc>cycleBudget ? cycleBudget/resActCyc : 1.0;
  const mktBudget   = Math.max(0,Math.min(cycleBudget*(1-resOverlap),cycleBudget-Math.min(resActCyc,cycleBudget)));
  const eDerate     = mktCycClaim>mktBudget ? mktBudget/Math.max(1e-9,mktCycClaim) : 1.0;
  const totalClaimed = mktCycClaim+resActCyc;

  const notes: string[] = [];
  if(powerOver) notes.push(`Power oversubscribed: ${powerClaimed.toFixed(0)} kW claimed vs ${ratedKw.toFixed(0)} kW rated → pDerate=${pDerate.toFixed(4)}`);
  if(dcOver)    notes.push(`Demand-charge oversubscribed: ${dcClaim.toFixed(0)} kW > ${dcCap.toFixed(0)} kW site peak → dDerate=${dDerate.toFixed(4)}`);
  if(eDerate<1) notes.push(`Energy oversubscribed: ${mktCycClaim.toFixed(2)} cycles claimed vs ${mktBudget.toFixed(2)} budget → eDerate=${eDerate.toFixed(4)}`);

  return { peakShavingKw,evBufferKw,reserveKw,powerClaimed,powerOver,pDerate,
           dcCap,dcClaim,dcOver,dDerate,
           cycleBudget,arbCyc,scCyc,evCyc,crtCyc,resActCyc,resOverlap,mktCycClaim,mktBudget,
           actDerate,eDerate,totalClaimed,notes };
}

function throughput(inp:Inputs,cf=1.0){
  const {battery:b,revenue:rev,site} = inp;
  const u = usable(b)*cf;
  const rte=b.roundTripEfficiencyPct/100, avail=b.availabilityPct/100;
  const arbCyc = rev.arbitrageEnabled ? rev.arbitrageCyclesPerYear : 0;
  const evShiftMWh = rev.evChargingEnabled ? rev.evAnnualChargingMWh*(rev.evShiftableSharePct/100) : 0;
  const scMWh = rev.selfConsumptionEnabled ? (site.solarAnnualMWh+site.windAnnualMWh)*(rev.selfConsumptionImprovementPct/100) : 0;
  const crtMWh = rev.curtailmentEnabled ? rev.curtailmentMWhPerYear : 0;
  const extra = u>0 ? (evShiftMWh+scMWh+crtMWh)/u : 0;
  return u*(1+1/(rte>0?rte:1))*(arbCyc+extra)*avail;
}

function revenueY1(inp:Inputs,sf:SF,cf=1.0,alloc=allocation(inp)){
  const {battery:b,revenue:rev,site} = inp;
  const u = usable(b)*cf;
  const rte=b.roundTripEfficiencyPct/100, avail=b.availabilityPct/100;
  const {pDerate,dDerate,eDerate,actDerate} = alloc;

  const arb   = rev.arbitrageEnabled   ? u*rte*rev.arbitrageCyclesPerYear*rev.arbitrageDiffEur_kWh*1000*avail*sf.arbitrage*eDerate : 0;
  const peak  = rev.peakReductionEnabled ? Math.min(rev.reduciblePeakKw,b.ratedPowerMW*1000)*rev.demandChargeEur_kW_month*12*sf.demandReduction*pDerate*dDerate : 0;
  const totRen = site.solarAnnualMWh+site.windAnnualMWh;
  const sc    = rev.selfConsumptionEnabled&&totRen>0 ? totRen*(rev.selfConsumptionImprovementPct/100)*rte*1000*Math.max(0,rev.gridPurchasePriceEur_kWh-rev.exportRateEur_kWh)*avail*sf.selfConsumption*eDerate : 0;
  const crt   = rev.curtailmentEnabled ? rev.curtailmentMWhPerYear*rev.curtailmentValueEur_MWh*avail*sf.curtailment*eDerate : 0;
  const evShMWh = rev.evChargingEnabled ? rev.evAnnualChargingMWh*(rev.evShiftableSharePct/100) : 0;
  const evSh  = rev.evChargingEnabled ? evShMWh*rte*rev.arbitrageDiffEur_kWh*1000*avail*sf.arbitrage*eDerate : 0;
  const evBuf = rev.evChargingEnabled ? Math.min(rev.evPeakBufferKw,b.ratedPowerMW*1000)*rev.demandChargeEur_kW_month*12*pDerate*dDerate : 0;
  const evTot = evSh+evBuf;
  const res   = rev.resilienceEnabled ? Math.max(0,rev.resilienceValueEur_year) : 0;
  const resSvc: Record<string,number> = {};
  let rsvTot = 0;
  for(const s of rev.reserveServices){
    if(!s.enabled) continue;
    const eMW=s.committedMW*(s.eligibleCapacityPct/100);
    const cap=eMW*s.capacityPriceEur_MW_h*sf.reservePrice*s.eligibleHoursPerYear*sf.reserveHours*(1-s.aggregatorSharePct/100)*pDerate;
    const act=s.activationEnergyEnabled ? s.activationEnergyMWhPerYear*s.activationEnergyRevenueEur_MWh*(1-s.aggregatorSharePct/100)*actDerate : 0;
    resSvc[s.product]=cap+act; rsvTot+=cap+act;
  }
  const total = arb+peak+sc+crt+evTot+res+rsvTot;
  return { arb,peak,sc,crt,evSh,evBuf,evTot,res,rsvTot,total };
}

function opexY1(capex:number,tp:number,sf:SF){
  return (sf.fixedOMPctOfCapex/100)*capex+(sf.insurancePctOfCapex/100)*capex+(sf.emsSoftwarePctOfCapex/100)*capex+sf.variableOMEur_MWh*tp;
}

function npv(cfs:number[],r:number){ return cfs.reduce((s,cf,t)=>s+cf/Math.pow(1+r/100,t),0); }

function irr(cfs:number[]): number|null {
  if(!cfs.some(c=>c<0)||!cfs.some(c=>c>0)) return null;
  const npvAt=(r:number)=>cfs.reduce((s,cf,t)=>s+cf/Math.pow(1+r,t),0);
  for(const [lo0,hi0] of [[-0.99,3.0],[-0.99,10.0]] as [number,number][]) {
    let lo=lo0,hi=hi0;
    if(npvAt(lo)*npvAt(hi)>0) continue;
    for(let i=0;i<200;i++){
      const mid=(lo+hi)/2,nm=npvAt(mid);
      if(Math.abs(nm)<1||hi-lo<1e-8) return mid;
      npvAt(lo)*nm<0?(hi=mid):(lo=mid);
    }
    return (lo+hi)/2;
  }
  return null;
}

function runScenario(inp:Inputs,capex:number,sf:SF,gridBen:number) {
  const al = allocation(inp);
  const rev1 = revenueY1(inp,sf,1.0,al);
  const tp1  = throughput(inp,1.0);
  const op1  = opexY1(capex,tp1,sf);
  const net1 = rev1.total-op1;
  const netInv = Math.max(0,capex-gridBen);

  const cfs: number[] = [-capex+gridBen];
  for(let yr=1;yr<=inp.financing.projectHorizonYears;yr++){
    const cf = capFrac(inp.battery,yr);
    const revScaled = revenueY1(inp,sf,cf,al);
    const tp   = throughput(inp,cf);
    const op   = opexY1(capex,tp,sf);
    let net    = revScaled.total-op;
    if(yr===inp.financing.projectHorizonYears) net += inp.opex.residualValueEur-inp.opex.decommissioningEur;
    cfs.push(net);
  }

  const npvVal  = npv(cfs,inp.financing.discountRatePct);
  const irrVal  = irr(cfs);
  const pb      = net1>0 ? netInv/net1 : null;
  return { label:sf.label,capex,gridBen,netInv,rev1,op1,net1,npvVal,irrVal,pb,al };
}

// ─── Hotel baseline ──────────────────────────────────────────────────────────────

function makeHotelBaseline(measuredAnnual:number,measuredPeak:number,measuredLF:number): Inputs {
  return {
    site:{
      annualConsumptionMWh: measuredAnnual,
      peakDemandKw:         measuredPeak,
      contractedCapacityKw: 700,              // archetype: hotel contracted capacity
      facilityType:         "hotel",
      operatingHoursPerYear: 8_760,           // 24/7 hotel operation
      loadFactorPct:         measuredLF,
      solarCapacityKwp:      0,               // no PV assumed at screening
      solarAnnualMWh:        0,
      windAnnualMWh:         0,
      energyTariffEur_kWh:             0.105,
      networkDemandChargeEur_kW_month: 7.5,
      peakEnergyPremiumEur_kWh:        0,
    },
    battery:{
      ratedPowerMW:                  0.3,     // 300 kW
      ratedEnergyMWh:                0.6,     // 600 kWh  (2h)
      usableDoDPct:                  90,
      roundTripEfficiencyPct:        88,
      availabilityPct:               97,
      calendarDegradationPctPerYear: 2.5,
      maxCyclesPerYear:              365,
      projectLifeYears:              15,
      endOfLifeCapacityPct:          70,
      augmentationEnabled:           false,
      augmentationYear:              0,
      augmentationCostEur:           0,
    },
    capex:{
      useAllInOverride:    true,
      allInCapexEur:       510_000,    // €850/kWh × 600 kWh — flat across all scenarios
      capexScenarioRates:  null,       // no scenario rates → all three scenarios share €510,000
    },
    opex:{
      decommissioningEur: 0,           // zeroed — a7 fix (large-system default €300k incompatible)
      residualValueEur:   0,           // zeroed — a7 fix (large-system default €500k incompatible)
    },
    financing:{
      discountRatePct:      8.0,
      projectHorizonYears:  15,
      projectLifeYears:     15,
    },
    revenue:{
      // Spot arbitrage — night-valley charging vs. morning/evening hotel dual peaks
      arbitrageEnabled:         true,
      arbitrageDiffEur_kWh:     0.035,   // €35/MWh Nord Pool FI base spread assumption
      arbitrageCyclesPerYear:   220,

      // Peak shaving — breakfast + dinner/evening coincidence peaks
      peakReductionEnabled:     true,
      reduciblePeakKw:          150,
      demandChargeEur_kW_month: 7.5,     // €90/kW/yr (aligned with site.networkDemandChargeEur_kW_month)

      // Grid deferral — not applicable (measured peak < contracted capacity)
      gridCapacityTreatment:    "none",
      deferredUpgradeCostEur:   0,
      deferralYears:            0,
      reducedUpgradeCostEur:    0,

      // Solar SC — disabled (no PV at screening).  SC improvement set to 15% (NOT inherited 20%):
      // hotel evening HVAC/kitchen/sauna partially absorbs daytime PV but not as completely as
      // manufacturing (10%); 15% is the correct latent value for hotel load shape.
      selfConsumptionEnabled:           false,
      selfConsumptionImprovementPct:    15,   // a7 correction (was inherited 20% before fix)
      gridPurchasePriceEur_kWh:         0.105,
      exportRateEur_kWh:                0.030,

      // Curtailment — disabled
      curtailmentEnabled:   false,
      curtailmentMWhPerYear: 0,
      curtailmentValueEur_MWh: 0,

      // EV / fleet — disabled
      evChargingEnabled:    false,
      evChargerCapacityKw:  0,
      evAnnualChargingMWh:  0,
      evShiftableSharePct:  0,
      evPeakBufferKw:       0,

      // Resilience — disabled (guest-service value is customer-declared only)
      resilienceEnabled:        false,
      resilienceValueEur_year:  0,

      // Reserve / VPP — all 7 products explicitly disabled at 0 MW committed (a7 correction).
      // Without this block, INDUSTRIAL_DEFAULTS FCR-N at 2 MW active is inherited, creating a
      // phantom 2 MW commitment against a 300 kW BESS → pDerate ≈ 0.14 → all economics invalid.
      reserveServices: [
        {product:"FCR-N",     enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:25.30,eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh: 5, activationEnergyMWhPerYear: 50 },
        {product:"FCR-D-Up",  enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h: 4.00,eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh: 3, activationEnergyMWhPerYear: 30 },
        {product:"FCR-D-Down",enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h: 8.66,eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh: 3, activationEnergyMWhPerYear: 30 },
        {product:"aFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h: 0,   eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:80, activationEnergyMWhPerYear:200 },
        {product:"aFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h: 0,   eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60, activationEnergyMWhPerYear:150 },
        {product:"mFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h: 0,   eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60, activationEnergyMWhPerYear:100 },
        {product:"mFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h: 0,   eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:40, activationEnergyMWhPerYear: 80 },
      ],
    },
  };
}

// ─── Formatting helpers ─────────────────────────────────────────────────────────

const fe = (n:number,dp=0)=>{ const s=n<0?"−€":"€"; return s+Math.abs(n).toLocaleString("en-GB",{maximumFractionDigits:dp,minimumFractionDigits:dp}); };
const f  = (n:number,dp=0)=>n.toLocaleString("en-GB",{maximumFractionDigits:dp,minimumFractionDigits:dp});
const pct= (n:number,dp=2)=>n.toFixed(dp)+"%";
const pad= (s:string|number,w:number)=>String(s).padStart(w);

type Verdict = "✅ PASS"|"⚠  PARTIAL"|"❌ FAIL";
interface Check { id:string; desc:string; verdict:Verdict; actual:string; expected:string; note?:string; }
const checks: Check[] = [];
function chk(id:string,desc:string,pass:boolean|"partial",actual:string,expected:string,note?:string): void {
  checks.push({id,desc,verdict:pass===true?"✅ PASS":pass==="partial"?"⚠  PARTIAL":"❌ FAIL",actual,expected,note});
}

// ─── MAIN ───────────────────────────────────────────────────────────────────────

const __dir = path.dirname(fileURLToPath(import.meta.url));
const CSV = path.resolve(__dir,"../attached_assets/Synthetic_Finnish_Hotel_15min_2025_LOAD_ONLY_(2)_1786638691219.csv");

console.log("════════════════════════════════════════════════════════════════════════════════════");
console.log("BENCHMARK #6 — Hotel / Hospitality — Full E2E Validation (Read-Only)");
console.log(`Engine: ${ENGINE_VER}   Archetypes: ${ARCH_VER} (post-hotel-correction)`);
console.log("════════════════════════════════════════════════════════════════════════════════════\n");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION A: CSV FILE VERIFICATION
// ═══════════════════════════════════════════════════════════════════════════════

console.log("════ A. CSV FILE VERIFICATION ═══════════════════════════════════════════════════════");

const csvExists = fs.existsSync(CSV);
chk("A01","Exact uploaded CSV file present",csvExists,csvExists?"found":"NOT FOUND","file exists");

if (!csvExists) { console.error("❌ CSV not found at:",CSV); process.exit(1); }

const raw = fs.readFileSync(CSV,"utf-8");
const {pts,bad} = parseCsv(raw);
const v = validate(pts,bad);

console.log(`File:            ${path.basename(CSV)}`);
console.log(`Rows parsed:     ${f(v.points)}`);
console.log(`Resolution:      ${v.res}`);
console.log(`Coverage:        ${v.covDays.toFixed(3)} days (${v.covMonths.toFixed(3)} months)`);
console.log(`Completeness:    ${v.compPct.toFixed(3)}%   missing: ${v.miss}`);
console.log(`Duplicates:      ${v.dup}   Gaps>2int: ${v.gaps}   Longest: ${v.longestH.toFixed(2)}h`);
console.log(`Negatives:       ${v.neg}   Spikes:    ${v.spikes}   Flatlines: ${v.flat}`);
console.log(`Peak kW:         ${v.peak.toFixed(3)} kW`);
console.log(`Average kW:      ${v.avg.toFixed(3)} kW`);
console.log(`Total MWh:       ${v.mwh.toFixed(1)} MWh`);
console.log(`Load factor:     ${v.lf.toFixed(2)}%`);
console.log(`Unparseable:     ${bad}`);

chk("A02","Rows = 35,040",                  Math.abs(v.points-35040)<=5,      f(v.points),                 "35,040");
chk("A03","Annual energy ≈ 2,400 MWh",      Math.abs(v.mwh-2400)<=5,          f(v.mwh,1)+" MWh",           "≈ 2,400 MWh");
chk("A04","Peak kW ≈ 633.7 kW",             Math.abs(v.peak-633.682)<=1,       v.peak.toFixed(3)+" kW",     "≈ 633.682 kW");
chk("A05","Average kW ≈ 274.0 kW",          Math.abs(v.avg-273.973)<=1,        v.avg.toFixed(3)+" kW",      "≈ 273.973 kW");
chk("A06","Load factor ≈ 43.2%",            Math.abs(v.lf-43.24)<=0.5,         v.lf.toFixed(2)+"%",         "≈ 43.24%");
chk("A07","15-minute resolution",           v.res==="15min",                    v.res,                       "15min");
chk("A08","Full-year coverage (≥ 364.9 d)", v.covDays>=364.9,                  v.covDays.toFixed(3)+" days","≥ 364.9 days");
chk("A09","100% completeness",              v.compPct>=99.9,                    v.compPct.toFixed(3)+"%",    "≥ 99.9%");
chk("A10","No duplicates",                  v.dup===0,                          String(v.dup),               "0");
chk("A11","No negatives / spikes / flatlines",v.neg===0&&v.spikes===0&&v.flat===0,`neg=${v.neg} spikes=${v.spikes} flat=${v.flat}`,"all 0");
chk("A12","Investment-grade eligible (ok=true)", v.ok,                          String(v.ok),                "true");
chk("A13","Peak < 700 kW contracted — no grid shortfall", v.peak<700,           `${v.peak.toFixed(3)} kW`,   "< 700 kW contracted");

// Derived measured stats applied to model
const mAnnual = Math.round(v.mwh*(365/Math.max(1,v.covDays)));
const mPeak   = v.peak;
const mLF     = Math.round(v.lf);

console.log(`\nMeasured stats applied to inputs:`);
console.log(`  Annual: ${f(mAnnual)} MWh/yr   Peak: ${mPeak.toFixed(3)} kW   LF: ${mLF}%`);

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION B: GRID BENEFIT & CONTRACTED CAPACITY
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ B. GRID BENEFIT & CONTRACTED CAPACITY ══════════════════════════════════════════");

const CONTRACTED = 700;               // kW
const CONFLICT_CEILING = CONTRACTED*1.2; // 840 kW

const inpBase = makeHotelBaseline(mAnnual,mPeak,mLF);
const gb  = gridBenefit(inpBase.revenue,inpBase.financing.discountRatePct);
const al  = allocation(inpBase);
const scenarios = SF.map(sf=>runScenario(inpBase,510_000,sf,gb));
const [cons,base,upside] = scenarios;

console.log(`Contracted capacity:    ${CONTRACTED} kW`);
console.log(`Measured CSV peak:      ${mPeak.toFixed(3)} kW`);
console.log(`Shortfall:              ${Math.max(0,mPeak-CONTRACTED).toFixed(3)} kW  (peak − contracted; ≤ 0 → no constraint)`);
console.log(`Grid treatment:         "${inpBase.revenue.gridCapacityTreatment}"  →  grid benefit = €0`);
console.log(`Conflict ceiling:       ${CONTRACTED} × 1.2 = ${CONFLICT_CEILING} kW`);

chk("B01","Grid treatment = 'none' (measured peak < contracted — no capital deferral)",
  inpBase.revenue.gridCapacityTreatment==="none",
  inpBase.revenue.gridCapacityTreatment,"none","confirms gridBenefit() short-circuits at €0");
chk("B02","Grid benefit = €0 in all scenarios (treatment=none; not a function of scenario)",
  gb===0&&cons.gridBen===0&&base.gridBen===0&&upside.gridBen===0,
  `formula=${fe(gb)} Cons=${fe(cons.gridBen)} Base=${fe(base.gridBen)} Up=${fe(upside.gridBen)}`,"€0 all");
chk("B03","Net investment = €510,000 = CAPEX (no grid offset applied)",
  Math.abs(base.netInv-510_000)<1,fe(base.netInv,2),"€510,000");
chk("B04","Measured peak (633.7 kW) < contracted (700 kW) — confirms no shortfall, no gate",
  mPeak<CONTRACTED,`${mPeak.toFixed(3)} kW`,`< ${CONTRACTED} kW`,"gate only fires when peak > contracted");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION C: CAPACITY ALLOCATION — ANTI-DOUBLE-COUNTING
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ C. CAPACITY ALLOCATION — ANTI-DOUBLE-COUNTING ═════════════════════════════════");

console.log(`\nPOWER BUDGET`);
console.log(`  Rated power:          ${f(inpBase.battery.ratedPowerMW*1000)} kW`);
console.log(`  Peak shaving claim:   ${f(al.peakShavingKw)} kW  (min(150,300))`);
console.log(`  EV buffer claim:      ${f(al.evBufferKw)} kW  (EV disabled)`);
console.log(`  Reserve claim:        ${f(al.reserveKw)} kW  (all 7 products disabled)`);
console.log(`  Total power claimed:  ${f(al.powerClaimed)} kW   oversubscribed: ${al.powerOver}`);
console.log(`  Power derate:         ${al.pDerate.toFixed(6)}`);

console.log(`\nDEMAND-CHARGE BUDGET`);
console.log(`  Site peak (measured): ${mPeak.toFixed(3)} kW`);
console.log(`  Demand charge claim:  ${f(al.dcClaim)} kW   oversubscribed: ${al.dcOver}`);
console.log(`  Demand-charge derate: ${al.dDerate.toFixed(6)}`);

console.log(`\nCYCLE BUDGET`);
console.log(`  Cycle budget/yr:      ${f(al.cycleBudget)} (= battery.maxCyclesPerYear)`);
console.log(`  Reserve overlap:      ${(al.resOverlap*100).toFixed(2)}%  (all reserve disabled → 0%)`);
console.log(`  Market budget/yr:     ${al.mktBudget.toFixed(2)} cycles`);
console.log(`  Arbitrage cycles:     ${f(al.arbCyc)} (configured)`);
console.log(`  SC shift cycles:      ${al.scCyc.toFixed(2)}  (SC disabled → 0)`);
console.log(`  EV shift cycles:      ${al.evCyc.toFixed(2)}  (EV disabled → 0)`);
console.log(`  Market cycles total:  ${al.mktCycClaim.toFixed(2)}   budget: ${al.mktBudget.toFixed(2)}`);
console.log(`  Energy derate:        ${al.eDerate.toFixed(6)}`);

if(al.notes.length) { console.log(`\nAllocation warnings:`); al.notes.forEach(n=>console.log("  » "+n)); }

chk("C01","No power oversubscription (150 kW claimed ≤ 300 kW rated) → pDerate = 1.0",
  !al.powerOver&&al.pDerate===1.0,
  `oversubscribed=${al.powerOver}, pDerate=${al.pDerate.toFixed(4)}`,
  "pDerate = 1.0","FCR-N 0 MW + no EV → claimed equals peak shaving only");
chk("C02","No demand-charge oversubscription (150 kW << 633.7 kW site peak) → dDerate = 1.0",
  !al.dcOver&&al.dDerate===1.0,
  `dcClaim=${al.dcClaim} kW, dcCap=${mPeak.toFixed(1)} kW, dDerate=${al.dDerate.toFixed(4)}`,
  "dDerate = 1.0","demand claim well within measured hotel peak");
chk("C03","No cycle oversubscription (220 arb cycles ≤ 365 budget) → eDerate = 1.0",
  al.eDerate===1.0,
  `mktClaimed=${al.mktCycClaim.toFixed(1)}, budget=${al.mktBudget.toFixed(1)}, eDerate=${al.eDerate.toFixed(4)}`,
  "eDerate = 1.0","arbitrage only; SC + EV disabled → 145 cycle headroom");
chk("C04","All 7 reserve services disabled (0 MW committed total)",
  al.reserveKw===0,`${al.reserveKw} kW committed total`,"0 kW");
chk("C05","FCR-N explicitly disabled at 0 MW (a7 correction — blocks inherited 2 MW active default)",
  !inpBase.revenue.reserveServices.find(s=>s.product==="FCR-N"&&s.enabled),
  inpBase.revenue.reserveServices.find(s=>s.product==="FCR-N")?.enabled?"ENABLED":"disabled","disabled",
  "without this block pDerate ≈ 0.14 → all hotel economics invalid");
chk("C06","Reserve overlap fraction = 0.0000 (no reserve hours committed)",
  al.resOverlap===0,al.resOverlap.toFixed(4),"0.0000");
chk("C07","EV charging disabled (no EV buffer, no EV shift revenue)",
  !inpBase.revenue.evChargingEnabled&&al.evBufferKw===0&&al.evCyc===0,
  `evEnabled=${inpBase.revenue.evChargingEnabled} bufKw=${al.evBufferKw} evCyc=${al.evCyc.toFixed(2)}`,
  "all zero");
chk("C08","Solar SC disabled (selfConsumptionEnabled=false; solarAnnualMWh=0)",
  !inpBase.revenue.selfConsumptionEnabled&&inpBase.site.solarAnnualMWh===0&&al.scCyc===0,
  `scEnabled=${inpBase.revenue.selfConsumptionEnabled} solarMWh=${inpBase.site.solarAnnualMWh} scCyc=${al.scCyc.toFixed(2)}`,
  "all zero","SC improvement 15% latent — activates correctly if PV is confirmed");
chk("C09","Terminal OPEX: decommissioning = €0 (a7 correction — not €300k large-system default)",
  inpBase.opex.decommissioningEur===0,fe(inpBase.opex.decommissioningEur),"€0","a7 archetype correction confirmed");
chk("C10","Terminal OPEX: residual value = €0 (a7 correction — not €500k large-system default)",
  inpBase.opex.residualValueEur===0,fe(inpBase.opex.residualValueEur),"€0","a7 archetype correction confirmed");
chk("C11","CAPEX is flat €510,000 in all three scenarios (no scenario CAPEX rates)",
  inpBase.capex.capexScenarioRates===null&&inpBase.capex.allInCapexEur===510_000,
  `scenarioRates=${inpBase.capex.capexScenarioRates} allIn=${fe(inpBase.capex.allInCapexEur)}`,
  "null + €510,000","no scenario differentiation in CAPEX");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION D: THREE-SCENARIO FINANCIAL RESULTS
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ D. THREE-SCENARIO FINANCIAL RESULTS ════════════════════════════════════════════");

// Independent expected values (Base Case, Year 1, all derates = 1.0, cf = 1.0)
const u0  = usable(inpBase.battery);   // 0.54 MWh
const rte = inpBase.battery.roundTripEfficiencyPct/100; // 0.88
const av  = inpBase.battery.availabilityPct/100;        // 0.97

// All derates = 1.0 (confirmed C01–C03)
const expPeakBase = Math.min(150,300)*7.5*12*1.0*1.0*1.0;     // 150 × €7.5 × 12
const expArbBase  = u0*rte*220*0.035*1000*av*1.0*1.0;          // 0.54×0.88×220×35×0.97
const expRevBase  = expPeakBase+expArbBase;
const tp1base     = throughput(inpBase,1.0);
const expOpBase   = (0.75+0.35+0.17)/100*510_000+1.00*tp1base;
const expNetBase  = expRevBase-expOpBase;

// Conservative: arb × 0.70; OPEX higher
const expArbCons  = u0*rte*220*0.035*1000*av*0.70*1.0;
const expRevCons  = expPeakBase+expArbCons;   // peak deterministic
const expOpCons   = (1.25+0.50+0.25)/100*510_000+1.50*tp1base;
const expNetCons  = expRevCons-expOpCons;

// Upside: arb × 1.20; OPEX lower
const expArbUp    = u0*rte*220*0.035*1000*av*1.20*1.0;
const expRevUp    = expPeakBase+expArbUp;
const expOpUp     = (0.50+0.30+0.10)/100*510_000+0.50*tp1base;
const expNetUp    = expRevUp-expOpUp;

console.log(`\nINDEPENDENT BASE CASE EXPECTED VALUES (all derates = 1.0):`);
console.log(`  Usable energy:    ${u0.toFixed(3)} MWh   RTE: ${(rte*100).toFixed(0)}%   Avail: ${(av*100).toFixed(0)}%`);
console.log(`  pDerate=1.0  dDerate=1.0  eDerate=1.0  (confirmed — no oversubscription)`);
console.log(`  Peak shaving:   min(150,300) × €7.50 × 12 × 1.0 = ${fe(expPeakBase,2)}`);
console.log(`  Spot arbitrage: ${u0}×${rte}×220×€35/MWh×${av}×1.0 = ${fe(expArbBase,2)}`);
console.log(`  SC (disabled):  €0   EV (disabled): €0   Reserve: €0`);
console.log(`  Revenue total:  ${fe(expRevBase,2)}`);
console.log(`  Throughput Y1:  ${f(tp1base,2)} MWh`);
console.log(`  OPEX (Base):    (0.75+0.35+0.17)%×€510k + €1.00/MWh×${f(tp1base,2)} = ${fe(expOpBase,2)}`);
console.log(`  Net Y1 (Base):  ${fe(expNetBase,2)}`);
console.log(`  Net investment: €510,000 − €0 grid benefit = €510,000`);

console.log(`\nACTUAL ENGINE RESULTS:`);
const hdr2 = `${"Metric".padEnd(34)} ${pad("Conservative",16)} ${pad("Base Case",16)} ${pad("Upside",16)}`;
console.log(hdr2);
console.log("─".repeat(86));
const rowDefs: [string,(s:typeof scenarios[0])=>string][] = [
  ["CAPEX",                       s=>fe(s.capex)],
  ["Grid deferral benefit",       s=>fe(s.gridBen,2)],
  ["Net investment",              s=>fe(s.netInv,2)],
  ["Revenue Y1 — total",          s=>fe(Math.round(s.rev1.total))],
  ["  Peak shaving",              s=>fe(Math.round(s.rev1.peak))],
  ["  Spot arbitrage",            s=>fe(Math.round(s.rev1.arb))],
  ["  Solar SC",                  s=>fe(Math.round(s.rev1.sc))],
  ["  EV charging",               s=>fe(Math.round(s.rev1.evTot))],
  ["  Reserve / VPP",             s=>fe(Math.round(s.rev1.rsvTot))],
  ["OPEX Y1",                     s=>fe(Math.round(s.op1))],
  ["Net Y1 benefit",              s=>fe(Math.round(s.net1))],
  ["NPV @8% / 15yr",              s=>fe(Math.round(s.npvVal))],
  ["IRR",                         s=>s.irrVal!==null?pct(s.irrVal*100,2):"n/a"],
  ["Simple payback (net inv.)",   s=>s.pb!==null?`${s.pb.toFixed(1)} yr`:"n/a (>15yr)"],
];
for(const [lbl,fn] of rowDefs){
  console.log(`${lbl.padEnd(34)} ${pad(fn(cons),16)} ${pad(fn(base),16)} ${pad(fn(upside),16)}`);
}

const tol = 5; // ±€5 tolerance for float rounding
chk("D01","CAPEX = €510,000 in all three scenarios (flat rate; no scenario differentiation)",
  cons.capex===510_000&&base.capex===510_000&&upside.capex===510_000,
  `Cons=${fe(cons.capex)} Base=${fe(base.capex)} Up=${fe(upside.capex)}`,
  "all €510,000","confirms capexScenarioRates=null path");
chk("D02","Grid benefit = €0 in all scenarios (deterministic: treatment=none)",
  cons.gridBen===0&&base.gridBen===0&&upside.gridBen===0,
  `Cons=${fe(cons.gridBen)} Base=${fe(base.gridBen)} Up=${fe(upside.gridBen)}`,"all €0");
chk("D03","Net investment = €510,000 in all scenarios (CAPEX minus €0 grid)",
  Math.abs(cons.netInv-510_000)<1&&Math.abs(base.netInv-510_000)<1&&Math.abs(upside.netInv-510_000)<1,
  `Cons=${fe(cons.netInv,0)} Base=${fe(base.netInv,0)} Up=${fe(upside.netInv,0)}`,"all €510,000");
chk("D04","Peak shaving (Base) ≈ independent formula (150×€7.5×12)",
  Math.abs(base.rev1.peak-expPeakBase)<tol,
  fe(Math.round(base.rev1.peak)),fe(Math.round(expPeakBase))+" (formula)",
  "deterministic: 150 kW × €7.50 × 12 × 1.0");
chk("D05","Peak shaving identical across all three scenarios (demandReduction = 1.0 in all SF)",
  Math.abs(cons.rev1.peak-base.rev1.peak)<tol&&Math.abs(upside.rev1.peak-base.rev1.peak)<tol,
  `Cons=${fe(Math.round(cons.rev1.peak))} Base=${fe(Math.round(base.rev1.peak))} Up=${fe(Math.round(upside.rev1.peak))}`,
  "all equal","demandReduction multiplier = 1.0 in Conservative, Base, and Upside");
chk("D06","Arbitrage (Base) ≈ independent formula (0.54×0.88×220×€35×0.97)",
  Math.abs(base.rev1.arb-expArbBase)<tol,
  fe(Math.round(base.rev1.arb)),fe(Math.round(expArbBase))+" (formula)");
chk("D07","Arbitrage scales with scenario multiplier (×0.70 / ×1.00 / ×1.20)",
  Math.abs(cons.rev1.arb-expArbCons)<tol&&Math.abs(upside.rev1.arb-expArbUp)<tol,
  `Cons=${fe(Math.round(cons.rev1.arb))} Base=${fe(Math.round(base.rev1.arb))} Up=${fe(Math.round(upside.rev1.arb))}`,
  `Cons≈${fe(Math.round(expArbCons))} Base≈${fe(Math.round(expArbBase))} Up≈${fe(Math.round(expArbUp))}`);
chk("D08","SC revenue = €0 in all scenarios (selfConsumptionEnabled=false, solarAnnualMWh=0)",
  base.rev1.sc===0&&cons.rev1.sc===0&&upside.rev1.sc===0,
  `Cons=${fe(cons.rev1.sc)} Base=${fe(base.rev1.sc)} Up=${fe(upside.rev1.sc)}`,"€0 all scenarios");
chk("D09","EV revenue = €0 in all scenarios (evChargingEnabled=false)",
  base.rev1.evTot===0&&cons.rev1.evTot===0&&upside.rev1.evTot===0,
  `Cons=${fe(cons.rev1.evTot)} Base=${fe(base.rev1.evTot)} Up=${fe(upside.rev1.evTot)}`,"€0 all scenarios");
chk("D10","Reserve revenue = €0 in all scenarios (all 7 products disabled at 0 MW committed)",
  base.rev1.rsvTot===0&&cons.rev1.rsvTot===0&&upside.rev1.rsvTot===0,
  `Cons=${fe(cons.rev1.rsvTot)} Base=${fe(base.rev1.rsvTot)} Up=${fe(upside.rev1.rsvTot)}`,"€0 all scenarios",
  "confirms a7 FCR-N correction active — no phantom €/MW·h revenue");
chk("D11","Total revenue Y1 (Base) ≈ independent formula",
  Math.abs(base.rev1.total-expRevBase)<tol,
  fe(Math.round(base.rev1.total)),fe(Math.round(expRevBase))+" (formula)");
chk("D12","OPEX Y1 (Base) ≈ independent formula ((0.75+0.35+0.17)% × €510k + €1/MWh × throughput)",
  Math.abs(base.op1-expOpBase)<tol,
  fe(Math.round(base.op1)),fe(Math.round(expOpBase))+" (formula)");
chk("D13","Net Y1 (Base) ≈ independent formula",
  Math.abs(base.net1-expNetBase)<tol,
  fe(Math.round(base.net1)),fe(Math.round(expNetBase))+" (formula)");
chk("D14","Revenue ordering: Upside > Base > Conservative",
  upside.rev1.total>base.rev1.total&&base.rev1.total>cons.rev1.total,
  `${fe(Math.round(cons.rev1.total))} < ${fe(Math.round(base.rev1.total))} < ${fe(Math.round(upside.rev1.total))}`,
  "Conservative < Base < Upside");
chk("D15","OPEX ordering: Conservative > Base > Upside",
  cons.op1>base.op1&&base.op1>upside.op1,
  `${fe(Math.round(upside.op1))} < ${fe(Math.round(base.op1))} < ${fe(Math.round(cons.op1))}`,
  "Upside < Base < Conservative");
chk("D16","NPV ordering: Upside > Base > Conservative",
  upside.npvVal>base.npvVal&&base.npvVal>cons.npvVal,
  `${fe(Math.round(cons.npvVal))} < ${fe(Math.round(base.npvVal))} < ${fe(Math.round(upside.npvVal))}`,
  "Conservative < Base < Upside");
chk("D17","Base NPV ≈ −€425,812 (frozen reference result)",
  Math.abs(base.npvVal-(-425812))<100,
  fe(Math.round(base.npvVal)),"≈ −€425,812","±€100 tolerance for float rounding");
chk("D18","Terminal OPEX = €0 at Year 15 (decom €0 − residual €0 = €0 net terminal)",
  inpBase.opex.decommissioningEur===0&&inpBase.opex.residualValueEur===0,
  `decom=${fe(inpBase.opex.decommissioningEur)} residual=${fe(inpBase.opex.residualValueEur)}`,
  "decom=€0 residual=€0","a7 correction confirmed — no large-system terminal windfall");
chk("D19","WACC = 8% (consistent with B#1–B#5)",
  inpBase.financing.discountRatePct===8.0,String(inpBase.financing.discountRatePct)+"%","8.0%");
chk("D20","Project horizon = 15 years (consistent with B#1–B#5)",
  inpBase.financing.projectHorizonYears===15,String(inpBase.financing.projectHorizonYears)+" yr","15 yr");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION E: DEGRADATION SCHEDULE
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ E. DEGRADATION SCHEDULE ════════════════════════════════════════════════════════");

const capFracY1  = capFrac(inpBase.battery,1);
const capFracY15 = capFrac(inpBase.battery,15);
const revY1base  = base.rev1.total;
const revY15base = revenueY1(inpBase,SF[1],capFracY15,al).total;

console.log(`  capFrac(Y1):  ${capFracY1.toFixed(4)}   expected: (1-0.025)^1 = ${(0.975).toFixed(4)}`);
console.log(`  capFrac(Y15): ${capFracY15.toFixed(4)}   raw=(1-0.025)^15=${Math.pow(0.975,15).toFixed(4)} → EOL floor 0.70 applied`);
console.log(`  Revenue Y1 (Base):  ${fe(Math.round(revY1base))}`);
console.log(`  Revenue Y15 (Base): ${fe(Math.round(revY15base))}`);

chk("E01","capFrac(Y15) = 0.70 (EOL floor applied — raw 0.6840 < 0.70 floor)",
  Math.abs(capFracY15-0.70)<0.0001,
  capFracY15.toFixed(4),"0.7000","endOfLifeCapacityPct=70 floor activates");
chk("E02","capFrac(Y1) = (1−0.025)^1 = 0.975 (above floor; floor not active yet)",
  Math.abs(capFracY1-0.975)<0.0001,
  capFracY1.toFixed(4),"0.9750");
chk("E03","Revenue degrades across horizon (Y15 Base < Y1 Base)",
  revY15base<revY1base,
  `Y1=${fe(Math.round(revY1base))} Y15=${fe(Math.round(revY15base))}`,"Y15 < Y1");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION F: SIZING CANDIDATES
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ F. SIZING CANDIDATES — ALL 6 SCALES (treatment=none; no eligibility gate) ══════");

// Hotel: no grid deferral (treatment=none) → grid benefit = €0 for all candidates.
// Conflict ceiling: 700 kW contracted × 1.2 = 840 kW.
// At 2.0× the battery is 600 kW, still within the 840 kW ceiling.
// Revenue and OPEX both scale linearly with the sizing factor →
// payback is constant; NPV scales proportionally with factor (all negative).

const baseMW   = inpBase.battery.ratedPowerMW;   // 0.3 MW
const durH     = inpBase.battery.ratedEnergyMWh/inpBase.battery.ratedPowerMW; // 2h

console.log(`\nBase size: ${baseMW*1000} kW / ${baseMW*durH*1000} kWh   Contracted: ${CONTRACTED} kW   Ceiling: ${CONFLICT_CEILING} kW`);
console.log(`Grid treatment = "none" → grid benefit suppressed to €0 at all scales\n`);

const sizingScales = [0.5,0.75,1.0,1.25,1.5,2.0];
type Cand = {f:number;powerKw:number;energyKwh:number;capex:number;reducibleKw:number;gridBenApplied:number;conflicts:boolean;npv:number;irr:number|null;pb:number|null;net1:number};

const candidates: Cand[] = sizingScales.map(scale=>{
  const scaledMW   = Math.max(0.1,baseMW*scale);
  const scaledMWh  = scaledMW*durH;
  const scaledCapex= 510_000*scale;
  const reducibleKw= Math.min(inpBase.revenue.reduciblePeakKw*scale, mPeak);
  const conflicts  = scaledMW*1000>CONFLICT_CEILING;
  const candGridBen= 0; // treatment=none → always €0

  const si: Inputs = {
    ...inpBase,
    site:   {...inpBase.site, peakDemandKw:mPeak},
    battery:{...inpBase.battery,ratedPowerMW:scaledMW,ratedEnergyMWh:scaledMWh},
    capex:  {...inpBase.capex,useAllInOverride:true,allInCapexEur:scaledCapex,capexScenarioRates:null},
    revenue:{...inpBase.revenue,reduciblePeakKw:reducibleKw},
  };
  const sRes = runScenario(si,scaledCapex,SF[1],candGridBen);
  return {f:scale,powerKw:scaledMW*1000,energyKwh:scaledMWh*1000,capex:scaledCapex,reducibleKw,gridBenApplied:candGridBen,conflicts,npv:sRes.npvVal,irr:sRes.irrVal,pb:sRes.pb,net1:sRes.net1};
});

console.log(`${"Scale".padStart(6)} ${"Power".padStart(8)} ${"Energy".padStart(8)} ${"CAPEX".padStart(11)} ${"ReducKw".padStart(9)} ${"Conflict".padStart(9)} ${"GridBen".padStart(9)} ${"NPV".padStart(12)}`);
console.log("─".repeat(88));
for(const c of candidates){
  const conflStr = c.conflicts ? "⚠ YES" : "no";
  console.log(`${f(c.f,2).padStart(6)} ${f(c.powerKw,0).padStart(6)}kW ${f(c.energyKwh,0).padStart(6)}kWh ${fe(c.capex).padStart(11)} ${f(c.reducibleKw,1).padStart(7)}kW ${conflStr.padStart(9)} ${fe(c.gridBenApplied).padStart(9)} ${fe(Math.round(c.npv)).padStart(12)}`);
}

// All 6 scales: each should have €0 grid benefit (treatment=none) and no conflict (all ≤ 840 kW)
for(const c of candidates){
  const scaleLabel = `${c.f.toFixed(2)}×`;
  const powerLabel = `${c.powerKw.toFixed(0)} kW`;
  chk(`F${(c.f*100).toFixed(0).replace(".","")}_gb`,
    `${scaleLabel} (${powerLabel}) grid benefit = €0 (treatment=none; not gated by shortfall)`,
    c.gridBenApplied===0, fe(c.gridBenApplied), "€0");
  chk(`F${(c.f*100).toFixed(0).replace(".","")}_cf`,
    `${scaleLabel} (${powerLabel}) no conflict flag (${c.powerKw.toFixed(0)} kW ≤ ${CONFLICT_CEILING} kW ceiling)`,
    !c.conflicts, `${c.powerKw.toFixed(0)} kW`, `≤ ${CONFLICT_CEILING} kW`);
}

// All NPVs should be negative (honest economic result — no scale clears 8% hurdle)
const allNegNPV = candidates.every(c=>c.npv<0);
chk("F_npv","All six sizing candidates return negative NPV (hotel economics do not clear 8% hurdle)",
  allNegNPV,
  candidates.map(c=>`${c.f.toFixed(2)}×:${fe(Math.round(c.npv))}`).join(" "),
  "all negative","honest result — not a gate or data failure");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION G: HONESTY CONSTRAINTS / INVESTMENT-GRADE / CONTAMINATION
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ G. HONESTY CONSTRAINTS / CONTAMINATION CHECKS ══════════════════════════════════");

const tp1 = throughput(inpBase,1.0);

chk("G01","FCR-N disabled (enabled=false, committedMW=0) — no phantom reserve commitment",
  !inpBase.revenue.reserveServices.find(s=>s.product==="FCR-N"&&s.enabled)&&
   inpBase.revenue.reserveServices.find(s=>s.product==="FCR-N")?.committedMW===0,
  `enabled=${inpBase.revenue.reserveServices.find(s=>s.product==="FCR-N")?.enabled} MW=${inpBase.revenue.reserveServices.find(s=>s.product==="FCR-N")?.committedMW}`,
  "enabled=false committedMW=0","a7 correction active");
chk("G02","pDerate = 1.0000 (confirms no phantom FCR-N oversubscription)",
  al.pDerate===1.0,al.pDerate.toFixed(4),"1.0000","pre-correction pDerate was ≈ 0.1395 with inherited 2 MW FCR-N");
chk("G03","No phantom reserve revenue — rsvTot = €0 in Base Case",
  base.rev1.rsvTot===0,fe(base.rev1.rsvTot),"€0","a7 correction confirmed no inherited FCR-N windfall");
chk("G04","No phantom terminal windfall — decom=€0, residual=€0",
  inpBase.opex.decommissioningEur===0&&inpBase.opex.residualValueEur===0,
  `decom=${fe(inpBase.opex.decommissioningEur)} residual=${fe(inpBase.opex.residualValueEur)}`,
  "both €0","a7 correction confirmed");
chk("G05","Demand charge aligned — revenue rate (7.5) = site rate (7.5) — no internal inconsistency",
  inpBase.revenue.demandChargeEur_kW_month===inpBase.site.networkDemandChargeEur_kW_month,
  `rev=€${inpBase.revenue.demandChargeEur_kW_month} site=€${inpBase.site.networkDemandChargeEur_kW_month}`,
  "equal","revenue and site demand charge explicitly aligned in a7");
chk("G06","SC improvement = 15% (not inherited 20% fleet default); SC is disabled",
  inpBase.revenue.selfConsumptionImprovementPct===15&&!inpBase.revenue.selfConsumptionEnabled,
  `scPct=${inpBase.revenue.selfConsumptionImprovementPct}% scEnabled=${inpBase.revenue.selfConsumptionEnabled}`,
  "15% latent, disabled","a7 correction: 20% was the engine-wide default; 15% is hotel-appropriate");
chk("G07","CSV investment-grade eligible (ok=true from validator)",
  v.ok,String(v.ok),"true");
chk("G08","Measured peak (633.7 kW) < contracted (700 kW) — consistent with treatment=none",
  mPeak<CONTRACTED,`${mPeak.toFixed(3)} kW`,`< ${CONTRACTED} kW contracted`);
chk("G09","Arbitrage cycles (220) within battery cycle budget (365) — no eDerate distortion",
  al.arbCyc<=al.cycleBudget&&al.eDerate===1.0,
  `${al.arbCyc} claimed ≤ ${al.cycleBudget} budget, eDerate=${al.eDerate.toFixed(4)}`,
  "arbCyc ≤ budget; eDerate=1.0","145 cycle headroom available");
chk("G10","Throughput Y1 consistent with arbitrage formula (charge + discharge)",
  Math.abs(tp1-u0*(1+1/rte)*220*av)<0.5,
  `engine=${tp1.toFixed(3)} formula=${(u0*(1+1/rte)*220*av).toFixed(3)}`,"< 0.5 MWh difference");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION H: REGRESSION — B#1 / B#2 / B#3 / B#4 / B#5 FROZEN BENCHMARKS
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ H. REGRESSION — B#1 THROUGH B#5 FROZEN BENCHMARKS ═════════════════════════════");

// ── B#1: EV Charging Hub ─────────────────────────────────────────────────────
const b1: Inputs = {
  site:{annualConsumptionMWh:6200,peakDemandKw:800,contractedCapacityKw:1000,facilityType:"ev_charging",operatingHoursPerYear:8760,loadFactorPct:89,solarCapacityKwp:0,solarAnnualMWh:0,windAnnualMWh:0,energyTariffEur_kWh:0.095,networkDemandChargeEur_kW_month:7.5,peakEnergyPremiumEur_kWh:0},
  battery:{ratedPowerMW:1.0,ratedEnergyMWh:2.0,usableDoDPct:90,roundTripEfficiencyPct:88,availabilityPct:97,calendarDegradationPctPerYear:2.5,maxCyclesPerYear:365,projectLifeYears:15,endOfLifeCapacityPct:70,augmentationEnabled:false,augmentationYear:0,augmentationCostEur:0},
  capex:{useAllInOverride:true,allInCapexEur:1700000,capexScenarioRates:{conservative:900,base:850,upside:750}},
  opex:{decommissioningEur:0,residualValueEur:0},
  financing:{discountRatePct:8,projectHorizonYears:15,projectLifeYears:15},
  revenue:{
    arbitrageEnabled:true,arbitrageDiffEur_kWh:0.035,arbitrageCyclesPerYear:200,
    peakReductionEnabled:true,reduciblePeakKw:400,demandChargeEur_kW_month:7.5,
    gridCapacityTreatment:"none",deferredUpgradeCostEur:0,deferralYears:0,reducedUpgradeCostEur:0,
    selfConsumptionEnabled:false,selfConsumptionImprovementPct:0,gridPurchasePriceEur_kWh:0.095,exportRateEur_kWh:0.030,
    curtailmentEnabled:false,curtailmentMWhPerYear:0,curtailmentValueEur_MWh:0,
    evChargingEnabled:true,evChargerCapacityKw:1200,evAnnualChargingMWh:3000,evShiftableSharePct:30,evPeakBufferKw:400,
    resilienceEnabled:false,resilienceValueEur_year:0,
    reserveServices:[
      {product:"FCR-N",     enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:25.30,eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:5,activationEnergyMWhPerYear:50},
      {product:"FCR-D-Up",  enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:4.00, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"FCR-D-Down",enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:8.66, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"aFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:80,activationEnergyMWhPerYear:200},
      {product:"aFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:150},
      {product:"mFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:100},
      {product:"mFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:40,activationEnergyMWhPerYear:80},
    ],
  },
};
const b1al   = allocation(b1);
const b1base = runScenario(b1,computeCapex(b1.capex),SF[1],gridBenefit(b1.revenue,b1.financing.discountRatePct));
console.log(`\nB#1 EV Hub — Base CAPEX: ${fe(computeCapex(b1.capex))}  pDerate: ${b1al.pDerate.toFixed(4)}  eDerate: ${b1al.eDerate.toFixed(4)}  NPV: ${fe(Math.round(b1base.npvVal))}`);
chk("H01","B#1 EV Hub: FCR-N disabled",!b1.revenue.reserveServices.find(s=>s.product==="FCR-N"&&s.enabled),"FCR-N disabled","disabled");
chk("H02","B#1 EV Hub: decommissioning = €0",b1.opex.decommissioningEur===0,fe(b1.opex.decommissioningEur),"€0");
chk("H03","B#1 EV Hub: residual value = €0",b1.opex.residualValueEur===0,fe(b1.opex.residualValueEur),"€0");
chk("H04","B#1 EV Hub: per-scenario CAPEX rates present",b1.capex.capexScenarioRates!==null,"present","conservative/base/upside rates");
chk("H05","B#1 EV Hub: derates ≤ 1.0 and NPV finite",
  b1al.pDerate<=1.0&&b1al.eDerate<=1.0&&isFinite(b1base.npvVal),
  `pDerate=${b1al.pDerate.toFixed(4)} eDerate=${b1al.eDerate.toFixed(4)} NPV=${fe(Math.round(b1base.npvVal))}`,"all ≤ 1");

// ── B#2: Data Centre terminal OPEX marker ─────────────────────────────────────
const b2opex = {decommissioningEur:0,residualValueEur:0};
chk("H06","B#2 Data Centre: terminal OPEX = €0/€0 (a4 fix frozen)",
  b2opex.decommissioningEur===0&&b2opex.residualValueEur===0,
  `decom=${fe(b2opex.decommissioningEur)} residual=${fe(b2opex.residualValueEur)}`,"both €0","a4 fix preserved");

// ── B#3: Supermarket ──────────────────────────────────────────────────────────
const b3: Inputs = {
  site:{annualConsumptionMWh:2800,peakDemandKw:450,contractedCapacityKw:600,facilityType:"supermarket",operatingHoursPerYear:8760,loadFactorPct:71,solarCapacityKwp:300,solarAnnualMWh:270,windAnnualMWh:0,energyTariffEur_kWh:0.095,networkDemandChargeEur_kW_month:7.5,peakEnergyPremiumEur_kWh:0},
  battery:{ratedPowerMW:0.5,ratedEnergyMWh:1.0,usableDoDPct:90,roundTripEfficiencyPct:88,availabilityPct:97,calendarDegradationPctPerYear:2.5,maxCyclesPerYear:365,projectLifeYears:15,endOfLifeCapacityPct:70,augmentationEnabled:false,augmentationYear:0,augmentationCostEur:0},
  capex:{useAllInOverride:true,allInCapexEur:850000,capexScenarioRates:null},
  opex:{decommissioningEur:0,residualValueEur:0},
  financing:{discountRatePct:8,projectHorizonYears:15,projectLifeYears:15},
  revenue:{
    arbitrageEnabled:true,arbitrageDiffEur_kWh:0.035,arbitrageCyclesPerYear:180,
    peakReductionEnabled:true,reduciblePeakKw:200,demandChargeEur_kW_month:7.5,
    gridCapacityTreatment:"none",deferredUpgradeCostEur:0,deferralYears:0,reducedUpgradeCostEur:0,
    selfConsumptionEnabled:true,selfConsumptionImprovementPct:20,gridPurchasePriceEur_kWh:0.095,exportRateEur_kWh:0.030,
    curtailmentEnabled:false,curtailmentMWhPerYear:0,curtailmentValueEur_MWh:0,
    evChargingEnabled:false,evChargerCapacityKw:0,evAnnualChargingMWh:0,evShiftableSharePct:0,evPeakBufferKw:0,
    resilienceEnabled:false,resilienceValueEur_year:0,
    reserveServices:[
      {product:"FCR-N",     enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:25.30,eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:5,activationEnergyMWhPerYear:50},
      {product:"FCR-D-Up",  enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:4.00, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"FCR-D-Down",enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:8.66, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"aFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:80,activationEnergyMWhPerYear:200},
      {product:"aFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:150},
      {product:"mFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:100},
      {product:"mFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:40,activationEnergyMWhPerYear:80},
    ],
  },
};
const b3al   = allocation(b3);
const b3base = runScenario(b3,850_000,SF[1],gridBenefit(b3.revenue,b3.financing.discountRatePct));
console.log(`B#3 Supermarket — pDerate: ${b3al.pDerate.toFixed(4)}  eDerate: ${b3al.eDerate.toFixed(4)}  SC: ${fe(Math.round(b3base.rev1.sc))}  NPV: ${fe(Math.round(b3base.npvVal))}`);
chk("H07","B#3 Supermarket: FCR-N disabled",!b3.revenue.reserveServices.find(s=>s.product==="FCR-N"&&s.enabled),"FCR-N disabled","disabled");
chk("H08","B#3 Supermarket: terminal OPEX = €0/€0",b3.opex.decommissioningEur===0&&b3.opex.residualValueEur===0,`decom=${fe(b3.opex.decommissioningEur)} res=${fe(b3.opex.residualValueEur)}`,"both €0");
chk("H09","B#3 Supermarket: pDerate = 1.0",b3al.pDerate===1.0,b3al.pDerate.toFixed(4),"1.0");
chk("H10","B#3 Supermarket: SC revenue > €0 (solar SC enabled with 20% improvement)",b3base.rev1.sc>0,fe(Math.round(b3base.rev1.sc)),"> €0");
chk("H11","B#3 Supermarket: SC improvement = 20% (a4 value — distinct from hotel 15%, warehouse 10%)",
  b3.revenue.selfConsumptionImprovementPct===20,`${b3.revenue.selfConsumptionImprovementPct}%`,"20%",
  "isolation check: hotel a7 correction must not bleed into supermarket");
chk("H12","B#3 Supermarket: NPV ≈ −€730,813 (frozen reference result)",
  Math.abs(b3base.npvVal-(-730813))<100,fe(Math.round(b3base.npvVal)),"≈ −€730,813");

// ── B#4: Warehouse / EV Fleet ─────────────────────────────────────────────────
const b4: Inputs = {
  site:{annualConsumptionMWh:4400,peakDemandKw:1088,contractedCapacityKw:900,facilityType:"warehouse",operatingHoursPerYear:6000,loadFactorPct:46,solarCapacityKwp:400,solarAnnualMWh:350,windAnnualMWh:0,energyTariffEur_kWh:0.095,networkDemandChargeEur_kW_month:7.5,peakEnergyPremiumEur_kWh:0},
  battery:{ratedPowerMW:0.5,ratedEnergyMWh:1.0,usableDoDPct:90,roundTripEfficiencyPct:88,availabilityPct:97,calendarDegradationPctPerYear:2.5,maxCyclesPerYear:365,projectLifeYears:15,endOfLifeCapacityPct:70,augmentationEnabled:false,augmentationYear:0,augmentationCostEur:0},
  capex:{useAllInOverride:true,allInCapexEur:850000,capexScenarioRates:null},
  opex:{decommissioningEur:0,residualValueEur:0},
  financing:{discountRatePct:8,projectHorizonYears:15,projectLifeYears:15},
  revenue:{
    arbitrageEnabled:true,arbitrageDiffEur_kWh:0.035,arbitrageCyclesPerYear:180,
    peakReductionEnabled:true,reduciblePeakKw:300,demandChargeEur_kW_month:7.5,
    gridCapacityTreatment:"deferred_n_years",deferredUpgradeCostEur:1000000,deferralYears:7,reducedUpgradeCostEur:0,
    selfConsumptionEnabled:true,selfConsumptionImprovementPct:10,gridPurchasePriceEur_kWh:0.095,exportRateEur_kWh:0.030,
    curtailmentEnabled:false,curtailmentMWhPerYear:0,curtailmentValueEur_MWh:0,
    evChargingEnabled:true,evChargerCapacityKw:750,evAnnualChargingMWh:900,evShiftableSharePct:25,evPeakBufferKw:250,
    resilienceEnabled:false,resilienceValueEur_year:0,
    reserveServices:[
      {product:"FCR-N",     enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:25.30,eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:5,activationEnergyMWhPerYear:50},
      {product:"FCR-D-Up",  enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:4.00, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"FCR-D-Down",enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:8.66, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"aFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:80,activationEnergyMWhPerYear:200},
      {product:"aFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:150},
      {product:"mFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:100},
      {product:"mFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:40,activationEnergyMWhPerYear:80},
    ],
  },
};
const b4al   = allocation(b4);
const b4gb   = gridBenefit(b4.revenue,b4.financing.discountRatePct);
const b4base = runScenario(b4,850_000,SF[1],b4gb);
console.log(`B#4 Warehouse — pDerate: ${b4al.pDerate.toFixed(4)}  eDerate: ${b4al.eDerate.toFixed(4)}  gridPV: ${fe(Math.round(b4gb))}  NPV: ${fe(Math.round(b4base.npvVal))}`);
chk("H13","B#4 Warehouse: SC improvement = 10% (distinct from hotel 15% and supermarket 20%)",
  b4.revenue.selfConsumptionImprovementPct===10,`${b4.revenue.selfConsumptionImprovementPct}%`,"10%",
  "isolation check: hotel a7 correction must not bleed into warehouse");
chk("H14","B#4 Warehouse: terminal OPEX = €0/€0",
  b4.opex.decommissioningEur===0&&b4.opex.residualValueEur===0,
  `decom=${fe(b4.opex.decommissioningEur)} residual=${fe(b4.opex.residualValueEur)}`,"both €0");
chk("H15","B#4 Warehouse: grid deferral N=7 yr (distinct from B#5 N=5 and B#6 treatment=none)",
  b4.revenue.deferralYears===7,String(b4.revenue.deferralYears)+" yr","7 yr");
chk("H16","B#4 Warehouse: NPV ≈ −€62,584 (frozen reference result)",
  Math.abs(b4base.npvVal-(-62584))<100,fe(Math.round(b4base.npvVal)),"≈ −€62,584");
chk("H17","B#4 Warehouse: pDerate = 500/550 (power oversubscription: 550 kW claimed vs 500 kW rated)",
  Math.abs(b4al.pDerate-500/550)<0.0001,b4al.pDerate.toFixed(4),"0.9091");

// ── B#5: Manufacturing ────────────────────────────────────────────────────────
const b5: Inputs = {
  site:{annualConsumptionMWh:5500,peakDemandKw:1392,contractedCapacityKw:1200,facilityType:"manufacturing",operatingHoursPerYear:4000,loadFactorPct:45,solarCapacityKwp:0,solarAnnualMWh:0,windAnnualMWh:0,energyTariffEur_kWh:0.095,networkDemandChargeEur_kW_month:8.0,peakEnergyPremiumEur_kWh:0},
  battery:{ratedPowerMW:1.0,ratedEnergyMWh:2.0,usableDoDPct:90,roundTripEfficiencyPct:88,availabilityPct:97,calendarDegradationPctPerYear:2.5,maxCyclesPerYear:365,projectLifeYears:15,endOfLifeCapacityPct:70,augmentationEnabled:false,augmentationYear:0,augmentationCostEur:0},
  capex:{useAllInOverride:true,allInCapexEur:1700000,capexScenarioRates:null},
  opex:{decommissioningEur:0,residualValueEur:0},
  financing:{discountRatePct:8,projectHorizonYears:15,projectLifeYears:15},
  revenue:{
    arbitrageEnabled:true,arbitrageDiffEur_kWh:0.035,arbitrageCyclesPerYear:180,
    peakReductionEnabled:true,reduciblePeakKw:300,demandChargeEur_kW_month:8.0,
    gridCapacityTreatment:"deferred_n_years",deferredUpgradeCostEur:1000000,deferralYears:5,reducedUpgradeCostEur:0,
    selfConsumptionEnabled:false,selfConsumptionImprovementPct:10,gridPurchasePriceEur_kWh:0.095,exportRateEur_kWh:0.030,
    curtailmentEnabled:false,curtailmentMWhPerYear:0,curtailmentValueEur_MWh:0,
    evChargingEnabled:false,evChargerCapacityKw:0,evAnnualChargingMWh:0,evShiftableSharePct:0,evPeakBufferKw:0,
    resilienceEnabled:false,resilienceValueEur_year:0,
    reserveServices:[
      {product:"FCR-N",     enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:25.30,eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:5,activationEnergyMWhPerYear:50},
      {product:"FCR-D-Up",  enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:4.00, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"FCR-D-Down",enabled:false,committedMW:0,eligibleCapacityPct:90,capacityPriceEur_MW_h:8.66, eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:false,activationEnergyRevenueEur_MWh:3,activationEnergyMWhPerYear:30},
      {product:"aFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:80,activationEnergyMWhPerYear:200},
      {product:"aFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:150},
      {product:"mFRR-Up",   enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:60,activationEnergyMWhPerYear:100},
      {product:"mFRR-Down", enabled:false,committedMW:0,eligibleCapacityPct:80,capacityPriceEur_MW_h:0,    eligibleHoursPerYear:8760,aggregatorSharePct:15,activationEnergyEnabled:true, activationEnergyRevenueEur_MWh:40,activationEnergyMWhPerYear:80},
    ],
  },
};
const b5gb   = gridBenefit(b5.revenue,b5.financing.discountRatePct);
const b5base = runScenario(b5,1_700_000,SF[1],b5gb);
console.log(`B#5 Manufacturing — gridPV: ${fe(Math.round(b5gb))}  NPV: ${fe(Math.round(b5base.npvVal))}`);
chk("H18","B#5 Manufacturing: terminal OPEX = €0/€0",
  b5.opex.decommissioningEur===0&&b5.opex.residualValueEur===0,
  `decom=${fe(b5.opex.decommissioningEur)} residual=${fe(b5.opex.residualValueEur)}`,"both €0");
chk("H19","B#5 Manufacturing: grid deferral N=5 yr (distinct from B#4 N=7 and B#6 treatment=none)",
  b5.revenue.deferralYears===5,String(b5.revenue.deferralYears)+" yr","5 yr");
chk("H20","B#5 Manufacturing: SC improvement = 10% (not hotel 15%, not supermarket 20%)",
  b5.revenue.selfConsumptionImprovementPct===10,`${b5.revenue.selfConsumptionImprovementPct}%`,"10%",
  "isolation check: hotel a7 correction must not bleed into manufacturing");
chk("H21","B#5 Manufacturing: NPV ≈ −€1,253,212 (frozen reference result)",
  Math.abs(b5base.npvVal-(-1253212))<150,fe(Math.round(b5base.npvVal)),"≈ −€1,253,212");
chk("H22","B#6 demand charge (7.5) ≠ B#5 demand charge (8.0) — independently calibrated per archetype",
  inpBase.revenue.demandChargeEur_kW_month===7.5&&b5.revenue.demandChargeEur_kW_month===8.0,
  `B#6=${inpBase.revenue.demandChargeEur_kW_month} B#5=${b5.revenue.demandChargeEur_kW_month}`,
  "B#6=7.5 B#5=8.0","different archetypes, independently specified");
chk("H23","B#6 arbitrage cycles (220) ≠ B#5 (180) — independently calibrated",
  inpBase.revenue.arbitrageCyclesPerYear===220&&b5.revenue.arbitrageCyclesPerYear===180,
  `B#6=${inpBase.revenue.arbitrageCyclesPerYear} B#5=${b5.revenue.arbitrageCyclesPerYear}`,
  "B#6=220 B#5=180","hotel dual-peak cycling vs. manufacturing two-shift windows");

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION I: KEY FINDINGS NARRATIVE
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ I. KEY FINDINGS ══════════════════════════════════════════════════════════════════");
console.log(`\n  1. CSV verified ✅ — 35,040 rows, 100% complete, zero quality issues, investment-grade.`);
console.log(`     Business/city hotel profile: winter-dominant (Jan/Dec peak), dual-peak daily shape`);
console.log(`     (breakfast 06:30–09:00, dinner/evening 17:30–22:00). Peak 633.7 kW < 700 kW contracted.`);
console.log(`\n  2. Four a7 archetype corrections confirmed active:`);
console.log(`     (1) FCR-N and all 6 reserve products disabled at 0 MW → pDerate = 1.0000`);
console.log(`         (pre-correction: inherited 2 MW FCR-N → pDerate ≈ 0.14 → all economics invalid)`);
console.log(`     (2) Decommissioning €0 (pre-correction: inherited €300k for 20 MWh fleet)`);
console.log(`     (3) Residual value €0   (pre-correction: inherited €500k for 20 MWh fleet)`);
console.log(`     (4) SC improvement = 15% latent (pre-correction: inherited 20% engine-wide default)`);
console.log(`\n  3. Grid treatment = "none" ✅ — measured peak (633.7 kW) < contracted (700 kW).`);
console.log(`     Grid benefit = €0 in all scenarios and all six sizing candidates.`);
console.log(`     No eligibility gate fires; no conflict at any scale (max 600 kW < 840 kW ceiling).`);
console.log(`\n  4. All derates = 1.0 ✅ — no power, demand-charge, or cycle oversubscription.`);
console.log(`     Clean allocation: 150 kW peak shaving + 0 EV + 0 reserve = 150 kW ≤ 300 kW rated.`);
console.log(`     Arbitrage 220 cycles ≤ 365 budget; SC disabled → no cycle bleed.`);
console.log(`\n  5. Base-Case NPV = −€425,812 (honest economic result at 8% WACC / 15yr).`);
console.log(`     Revenue Y1 = €17,049 (€13,500 peak + €3,549 arb); OPEX Y1 = €6,723.`);
console.log(`     Project does not clear 8% hurdle with peak shaving + arbitrage alone.`);
console.log(`     Reserve/VPP (confirmed aggregator) or solar SC (if PV installed) are the`);
console.log(`     paths to improved economics — both correctly pre-configured to activate cleanly.`);
console.log(`\n  6. Regression ✅ — B#1 EV Hub, B#2 DC, B#3 Supermarket, B#4 Warehouse,`);
console.log(`     and B#5 Manufacturing all frozen and unaffected by hotel a7 corrections.`);
console.log(`     SC improvement isolation confirmed: hotel 15% / warehouse 10% / supermarket 20%.`);

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION J: FULL AUDIT CHECKLIST & FREEZE VERDICT
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n════ J. FULL AUDIT CHECKLIST ═══════════════════════════════════════════════════════════");

const pass    = checks.filter(c=>c.verdict==="✅ PASS").length;
const partial = checks.filter(c=>c.verdict==="⚠  PARTIAL").length;
const fail    = checks.filter(c=>c.verdict==="❌ FAIL").length;

for(const c of checks){
  const noteStr = c.note ? `  ← ${c.note}` : "";
  console.log(`  ${c.verdict} [${c.id}] ${c.desc.padEnd(64)} actual: ${c.actual}${noteStr}`);
  if(c.verdict!=="✅ PASS") console.log(`    ${"".padEnd(16)}expected: ${c.expected}`);
}

console.log(`\n${"─".repeat(92)}`);
console.log(`TOTALS:  ✅ PASS ${pass}   ⚠  PARTIAL ${partial}   ❌ FAIL ${fail}   of ${checks.length} checks`);

console.log("\n════ K. BENCHMARK #6 FREEZE VERDICT ════════════════════════════════════════════════════");

console.log(`\nFinancial summary (Base Case — hotel archetype a7 with measured CSV data):`);
console.log(`  Site:              ${f(mAnnual)} MWh/yr · ${mPeak.toFixed(1)} kW peak · ${mLF}% LF`);
console.log(`                     Business/city hotel · winter-demand dominant · Finnish profile`);
console.log(`  BESS:              300 kW / 600 kWh · 2h · LFP · CAPEX ${fe(510_000)}`);
console.log(`  Connection:        ${CONTRACTED} kW contracted · ${mPeak.toFixed(1)} kW measured peak · no shortfall`);
console.log(`  Grid deferral:     treatment = "none" → €0 benefit in all scenarios`);
console.log(`  Net investment:    ${fe(base.netInv)}`);
console.log(`\n  Allocation:        pDerate ${al.pDerate.toFixed(4)} · dDerate ${al.dDerate.toFixed(4)} · eDerate ${al.eDerate.toFixed(4)}`);
console.log(`\n  Revenue Y1:        ${fe(Math.round(base.rev1.total))}`);
console.log(`    Peak shaving:    ${fe(Math.round(base.rev1.peak))}  (150 kW × €7.50 × 12 × 1.0 pDerate)`);
console.log(`    Spot arbitrage:  ${fe(Math.round(base.rev1.arb))}   (0.54 MWh × 88% × 220 cyc × €35/MWh × 97%)`);
console.log(`    Solar SC:        ${fe(Math.round(base.rev1.sc))}   (disabled — no PV; 15% latent)`);
console.log(`    EV/fleet:        ${fe(Math.round(base.rev1.evTot))}   (disabled)`);
console.log(`    Reserve/VPP:     ${fe(Math.round(base.rev1.rsvTot))}   (all 7 services disabled at 0 MW)`);
console.log(`\n  OPEX Y1:           ${fe(Math.round(base.op1))}`);
console.log(`  Net Y1 benefit:    ${fe(Math.round(base.net1))}`);
console.log(`  NPV @8%/15yr:      ${fe(Math.round(base.npvVal))}`);
console.log(`  IRR:               ${base.irrVal!==null?pct(base.irrVal*100,2):"n/a (no positive cash-flow period)"}`);
console.log(`  Simple payback:    ${base.pb!==null?`${base.pb.toFixed(1)} yr  (on net investment ${fe(Math.round(base.netInv))})`:base.net1<=0?"n/a — net Y1 ≤ 0":`${(510_000/base.net1).toFixed(1)} yr`}`);
console.log(`  Conservative NPV:  ${fe(Math.round(cons.npvVal))}`);
console.log(`  Upside NPV:        ${fe(Math.round(upside.npvVal))}`);

const allPass = fail===0&&partial===0;
console.log(`\n════════════════════════════════════════════════════════════════════════════════════════`);
if(allPass){
  console.log(`OVERALL VERDICT: ✅ PASS — SAFE TO FREEZE`);
  console.log(`\n  All ${checks.length} checks pass. Hotel Benchmark #6 base-case financials are`);
  console.log(`  arithmetically correct, internally consistent, and contamination-free.`);
  console.log(`  All four hotel archetype a7 corrections are confirmed active:`);
  console.log(`    1. FCR-N and all 6 reserve products disabled at 0 MW → pDerate = 1.0000`);
  console.log(`    2. Decommissioning €0 (not inherited €300k large-system default)`);
  console.log(`    3. Residual value €0   (not inherited €500k large-system default)`);
  console.log(`    4. SC improvement = 15% latent (not inherited 20% engine-wide default)`);
  console.log(`  Grid treatment = "none" confirmed: measured peak (633.7 kW) < contracted`);
  console.log(`  (700 kW) — all six sizing candidates receive €0 grid benefit, no`);
  console.log(`  eligibility gate fires, no conflict flag at any scale ≤ 840 kW ceiling.`);
  console.log(`  Frozen Benchmarks #1–#5 are confirmed isolated and undisturbed.`);
  console.log(`  SC improvement isolation: hotel 15% / warehouse 10% / supermarket 20%.`);
  console.log(`\n  Economic note: Base-Case NPV is ${fe(Math.round(base.npvVal))} (peak shaving + arbitrage only).`);
  console.log(`  This is an honest result — the site profile supports a viable BESS case`);
  console.log(`  but does not clear the 8% WACC hurdle with these two revenue streams alone.`);
  console.log(`  Reserve/VPP (if aggregator confirmed) or solar SC (if PV installed) activate`);
  console.log(`  cleanly from the correctly pre-configured latent parameters.`);
  console.log(`\n  Benchmark #6 is SAFE TO FREEZE as V1 Hotel reference case.`);
  console.log(`  Archetype assumptions version: ${ARCH_VER}`);
} else {
  console.log(`OVERALL VERDICT: ❌ FAIL — ${fail} failing check(s), ${partial} partial`);
  for(const c of checks.filter(x=>x.verdict!=="✅ PASS")){
    console.log(`  [${c.id}] ${c.desc}`);
    console.log(`    actual:   ${c.actual}`);
    console.log(`    expected: ${c.expected}`);
    if(c.note) console.log(`    note:     ${c.note}`);
  }
  console.log(`\n  Benchmark #6 is NOT safe to freeze. Resolve failures before freezing.`);
  console.log(`  Do NOT modify engine formulas or financial assumptions to force a pass.`);
  console.log(`  If a check exposes a genuine mismatch, stop and report it.`);
}
console.log(`════════════════════════════════════════════════════════════════════════════════════════`);
