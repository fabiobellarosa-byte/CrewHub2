import {
  daysInMonth,
  dowOf,
  isItalianHoliday,
  MNF,
  wkendOf,
  wkOf,
  wsOf,
} from './holidays';
import type {
  AvoidConstraint,
  CoverageMatrix,
  DayMode,
  ModeRequest,
  ModeRules,
  Person,
  WorkRequest,
} from './types';

export const TM: Record<string, string[]> = {
  F1: ['9:00–13:00', '14:00–18:00'],
  F2: ['9:00–13:30', '14:30–18:00'],
  F3: ['9:00–14:00', '15:00–18:00'],
  F4: ['10:00–14:00', '15:30–19:30'],
  F5: ['10:30–14:30', '16:00–20:00'],
  F6: ['11:30–14:30', '16:00–21:00'],
  S1: ['9:00–13:00', '14:00–18:00'],
  S2: ['10:00–13:30', '14:30–19:00'],
  S3: ['17:00–21:00'],
  D1: ['10:30–14:00', '15:00–20:00'],
};

export const H: Record<string, number> = {
  F1: 8, F2: 8, F3: 8, F4: 8, F5: 8, F6: 8,
  S1: 8, S2: 8, S3: 4, D1: 8.5,
};

export const ST: Record<string, string> = {
  FER: 'Ferie',
  REC: 'Recupero',
  RIP: 'Riposo',
  '—': 'Non lavorativo',
  FES: 'Festivo',
  PER: 'Permesso',
  IND: 'Indisponibile',
};

export const OPT = [...Object.keys(H), 'FER', 'REC', 'RIP', 'PER', 'IND', '—', 'FES'];

export const needShifts = (y: number, m0: number, d: number): string[] =>
  isItalianHoliday(y, m0, d)
    ? []
    : dowOf(y, m0, d) === 0
      ? ['D1']
      : dowOf(y, m0, d) === 6
        ? ['S1', 'S2', 'S3']
        : ['F1', 'F2', 'F3', 'F4', 'F5', 'F6'];

export const dtypeOf = (y: number, m0: number, d: number): 'F' | 'S' | 'D' =>
  dowOf(y, m0, d) === 0 ? 'D' : dowOf(y, m0, d) === 6 ? 'S' : 'F';

export const clsOf = (c: string): string =>
  /^[FSD]\d/.test(c) ? c[0] : c === 'FER' || c === 'FES' ? c : '';

export const txOf = (c: string): string => (TM[c] ? TM[c].join(' / ') : ST[c] || c);

export const kindOf = (c: string): string =>
  /^F/.test(c) ? 'Feriale' : /^S/.test(c) ? 'Sabato' : 'Domenica';

export const cellHtml = (c: string): string =>
  TM[c]
    ? TM[c].map((t) => `<b>${t}</b>`).join('')
    : `<span class="st">${ST[c] || c}</span>`;

export const toMin = (s: string): number => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

export const shiftParts = (c: string): number[][] =>
  (TM[c] || []).map((x) => x.split('–').map(toMin));

export function defaultProfile(t: 'F' | 'S' | 'D'): number[] {
  const e = Array(24).fill(0);
  const list = t === 'F' ? ['F1', 'F2', 'F3', 'F4', 'F5', 'F6'] : t === 'S' ? ['S1', 'S2', 'S3'] : ['D1'];
  list.forEach((c) =>
    shiftParts(c).forEach(([a, b]) => {
      for (let k = 0; k < 24; k++) {
        const m = 540 + 30 * k;
        if (m >= a && m < b) e[k]++;
      }
    })
  );
  return e;
}

export function covDay(
  y: number,
  m0: number,
  d: number,
  R: Record<number, string[]>,
  people: Person[],
  FB: CoverageMatrix | null
): { act: number[]; exp: number[]; who: string[][] } {
  const act = Array(24).fill(0);
  const exp = Array(24).fill(0);
  const who: string[][] = Array.from({ length: 24 }, () => []);
  const row = R[d] || [];
  row.forEach((c, i) =>
    shiftParts(c).forEach(([a, b]) => {
      for (let k = 0; k < 24; k++) {
        const m = 540 + 30 * k;
        if (m >= a && m < b) {
          act[k]++;
          if (people[i]) who[k].push(people[i].n.split(' ')[0]);
        }
      }
    })
  );
  const ns = needShifts(y, m0, d);
  if (FB && ns.length) {
    FB[dtypeOf(y, m0, d)].forEach((x, k) => {
      exp[k] = x;
    });
  } else {
    ns.forEach((c) =>
      shiftParts(c).forEach(([a, b]) => {
        for (let k = 0; k < 24; k++) {
          const m = 540 + 30 * k;
          if (m >= a && m < b) exp[k]++;
        }
      })
    );
  }
  return { act, exp, who };
}

export function gapHForDay(
  y: number,
  m0: number,
  d: number,
  R: Record<number, string[]>,
  people: Person[],
  FB: CoverageMatrix | null
): number {
  const c = covDay(y, m0, d, R, people, FB);
  return c.act.reduce((n, x, k) => n + (x < c.exp[k] ? 1 : 0), 0) / 2;
}

export function monthGapTotal(
  y: number,
  m0: number,
  R: Record<number, string[]>,
  people: Person[],
  FB: CoverageMatrix | null
): number {
  const nd = daysInMonth(y, m0);
  let s = 0;
  for (let d = 1; d <= nd; d++) {
    if (!isItalianHoliday(y, m0, d)) s += gapHForDay(y, m0, d, R, people, FB);
  }
  return s;
}

export interface PersonStat {
  cnt: number;
  sa: number;
  su: number;
  we: number;
  o: number;
  tot: number;
}

export function computeStats(
  y: number,
  m0: number,
  R: Record<number, string[]>,
  people: Person[]
): PersonStat[] {
  const nd = daysInMonth(y, m0);
  return people.map((p, idx) => {
    let cnt = 0;
    let sa = 0;
    let su = 0;
    let o = 0;
    let x = 0;
    for (let d = 1; d <= nd; d++) {
      const c = (R[d] && R[d][idx]) || '—';
      if (H[c]) {
        cnt++;
        o += H[c];
        if (dowOf(y, m0, d) === 6) sa++;
        else if (dowOf(y, m0, d) === 0) su++;
      } else if ((c === 'FER' || c === 'REC') && !wkendOf(y, m0, d)) {
        x += 8;
      }
    }
    return { cnt, sa, su, we: sa + su, o, tot: o + x };
  });
}

export function buildAbsMaps(
  y: number,
  m0: number,
  people: Person[],
  requests: WorkRequest[]
): {
  FE: Set<number>[];
  UV: Map<number, string>[];
  TG: Record<string, string>;
} {
  const FE = people.map(() => new Set<number>());
  const UV = people.map(() => new Map<number, string>());
  const TG: Record<string, string> = {};
  const nd = daysInMonth(y, m0);
  const mk = `${y}-${String(m0 + 1).padStart(2, '0')}`;
  const mStart = `${mk}-01`;
  const mEnd = `${mk}-${String(nd).padStart(2, '0')}`;

  const findIdx = (r: WorkRequest): number => {
    const byId = people.findIndex((p) => p.id === r.personId);
    return byId >= 0 ? byId : r.p;
  };

  requests.forEach((r) => {
    if (r.status !== 'approvata') return;
    const pIdx = findIdx(r);
    if (pIdx < 0 || pIdx >= people.length) return;

    if (r.kind === 'bo' || r.kind === 'straord' || r.kind === 'recup') {
      if (r.startDate.slice(0, 7) === mk) {
        const d = Number(r.startDate.slice(8, 10));
        if (!isItalianHoliday(y, m0, d)) {
          TG[`${d}-${pIdx}`] =
            r.kind === 'straord'
              ? `Ore in più ${r.hours} h`
              : r.kind === 'recup'
                ? `Recupero ${r.hours} h`
                : r.note || `Saldo ${r.hours} h`;
        }
      }
      return;
    }

    if (r.kind === 'cambio' || r.kind === 'modo' || r.kind === 'disp') {
      if (r.kind === 'disp' && r.dispKind === 'no' && !r.oa && r.startDate.slice(0, 7) === mk) {
        const a = Number(r.startDate.slice(8, 10));
        const b = Number(r.endDate.slice(8, 10));
        for (let d = a; d <= b; d++) {
          if (!isItalianHoliday(y, m0, d)) UV[pIdx].set(d, 'IND');
        }
      } else if (r.kind === 'disp' && r.oa && r.startDate.slice(0, 7) === mk) {
        const a = Number(r.startDate.slice(8, 10));
        const b = Number(r.endDate.slice(8, 10));
        for (let d = a; d <= b; d++) {
          if (!isItalianHoliday(y, m0, d)) {
            TG[`${d}-${pIdx}`] = `${r.dispKind === 'no' ? 'Non disponibile' : 'Preferisce non lavorare'} ${r.oa}–${r.ob}`;
          }
        }
      }
      return;
    }

    if (r.endDate < mStart || r.startDate > mEnd) return;
    const fromD = r.startDate < mStart ? 1 : Number(r.startDate.slice(8, 10));
    const toD = r.endDate > mEnd ? nd : Number(r.endDate.slice(8, 10));

    for (let d = fromD; d <= toD; d++) {
      if (isItalianHoliday(y, m0, d)) continue;
      if (r.kind === 'ferie') {
        if (wkendOf(y, m0, d)) continue;
        if (r.hours >= 8) {
          FE[pIdx].add(d);
        } else {
          TG[`${d}-${pIdx}`] = `Ferie ${r.oa ? `${r.oa}–${r.ob}` : `${r.hours} h`}`;
        }
      } else if (r.kind === 'permesso') {
        if (r.hours < 8) {
          TG[`${d}-${pIdx}`] = `Permesso ${r.oa ? `${r.oa}–${r.ob}` : `${r.hours} h`}`;
        } else {
          UV[pIdx].set(d, 'PER');
        }
      } else if (r.kind === 'indisp') {
        UV[pIdx].set(d, 'IND');
      }
    }
  });

  return { FE, UV, TG };
}

export function fixMode(p: Person, m: DayMode): DayMode {
  if (p.mo === 'office') return 'U';
  if (p.mo === 'smart') return 'S';
  return m;
}

const fmodeFor = (mreq: ModeRequest[], d: number, pIdx: number): 'U' | 'S' | null => {
  const e = mreq.find((x) => x.p === pIdx && d >= x.a && d <= x.b);
  return e ? e.m : null;
};

export function assignModesForDay(
  y: number,
  m0: number,
  d: number,
  R: Record<number, string[]>,
  MOD: Record<number, (DayMode | null)[]>,
  people: Person[],
  MR: ModeRules,
  mreq: ModeRequest[],
  ofCount: number[],
  mhCount: number[]
): void {
  const row = R[d];
  const r = MR[dtypeOf(y, m0, d)];
  const working = people.filter((p, i) => p.act && H[row[i]]);
  MOD[d] = people.map(() => null);

  const g = (c: string) => (/^F[123]$/.test(c) || c === 'S1' ? 'm' : /^F[56]$/.test(c) || c === 'S3' ? 's' : 'c');
  const ok = working.filter((p, i) => p.mo !== 'smart' && fmodeFor(mreq, d, i) !== 'S');
  const off: Person[] = [];

  const pick = (list: Person[]) =>
    list
      .filter((p) => !off.includes(p))
      .sort((a, b) => {
        const ai = people.indexOf(a);
        const bi = people.indexOf(b);
        return (ofCount[ai] / Math.max(1, mhCount[ai])) - (ofCount[bi] / Math.max(1, mhCount[bi])) || ai - bi;
      })[0];

  working
    .filter((p, i) => (p.mo === 'office' || fmodeFor(mreq, d, i) === 'U') && fmodeFor(mreq, d, i) !== 'S' && p.mo !== 'smart')
    .slice(0, r.u)
    .forEach((p) => off.push(p));

  (['m', 's'] as const).forEach((k) => {
    if (off.length < r.u && !off.some((p) => g(row[people.indexOf(p)]) === k)) {
      const c = pick(ok.filter((p) => g(row[people.indexOf(p)]) === k));
      if (c) off.push(c);
    }
  });

  while (off.length < r.u) {
    const c = pick(ok);
    if (!c) break;
    off.push(c);
  }

  working.forEach((p) => {
    const i = people.indexOf(p);
    MOD[d][i] = off.includes(p) ? 'U' : 'S';
    if (off.includes(p)) ofCount[i]++;
  });
}

export function rebalanceDayMode(
  y: number,
  m0: number,
  d: number,
  R: Record<number, string[]>,
  MOD: Record<number, (DayMode | null)[]>,
  people: Person[],
  MR: ModeRules,
  mreq: ModeRequest[]
): void {
  const r = MR[dtypeOf(y, m0, d)];
  if (!MOD[d] || isItalianHoliday(y, m0, d)) return;
  const nd = daysInMonth(y, m0);
  const working = people.filter((p, i) => p.act && H[R[d][i]]);
  const countU = (idx: number) => {
    let n = 0;
    for (let k = 1; k <= nd; k++) if (MOD[k] && MOD[k][idx] === 'U') n++;
    return n;
  };
  let u = working.filter((p) => MOD[d][people.indexOf(p)] === 'U').length;
  while (u < r.u) {
    const c = working
      .filter((p) => {
        const idx = people.indexOf(p);
        return MOD[d][idx] === 'S' && p.mo !== 'smart' && fmodeFor(mreq, d, idx) !== 'S';
      })
      .sort((a, b) => {
        const ai = people.indexOf(a);
        const bi = people.indexOf(b);
        return countU(ai) - countU(bi) || ai - bi;
      })[0];
    if (!c) break;
    MOD[d][people.indexOf(c)] = 'U';
    u++;
  }
}

export function generateMonthSchedule(params: {
  y: number;
  m0: number;
  people: Person[];
  requests: WorkRequest[];
  nomod: AvoidConstraint[];
  MR: ModeRules;
  mreq: ModeRequest[];
}): {
  R: Record<number, string[]>;
  MOD: Record<number, (DayMode | null)[]>;
  TG: Record<string, string>;
} {
  const { y, m0, people, requests, nomod, MR, mreq } = params;
  const nd = daysInMonth(y, m0);
  const mk = `${y}-${String(m0 + 1).padStart(2, '0')}`;
  const { FE, UV, TG } = buildAbsMaps(y, m0, people, requests);
  const R: Record<number, string[]> = {};
  const MOD: Record<number, (DayMode | null)[]> = {};

  const ofCount = people.map(() => 0);
  const wh = people.map(() => ({} as Record<number, number>));
  const mh = people.map(() => 0);
  const we = people.map(() => 0);
  const mc = people.map(() => ({} as Record<string, number>));
  const lw = people.map(() => -99);

  for (let d = 1; d <= nd; d++) {
    if (isItalianHoliday(y, m0, d)) {
      R[d] = people.map(() => 'FES');
      MOD[d] = people.map(() => null);
      continue;
    }
    R[d] = people.map(() => '—');
    const ms = needShifts(y, m0, d);
    const w = wkOf(y, m0, d);
    const wd = wkendOf(y, m0, d);
    const sun = dowOf(y, m0, d) === 0;
    const dw = dowOf(y, m0, d);

    const av = people
      .map((p, idx) => ({ p, idx }))
      .filter(({ p, idx }) => p.act && !FE[idx].has(d) && !UV[idx].has(d) && p.days.includes(dw));

    const keys = new Map<number, number[]>();
    av.forEach(({ p, idx }) => {
      const h = wh[idx][w] || 0;
      const cp = p.pt && !sun && w % 2 === 1 ? Math.max(0, p.cap - 8) : p.cap;
      const hasPref = requests.some(
        (a) =>
          a.monthKey === mk &&
          a.personId === p.id &&
          a.kind === 'disp' &&
          a.status === 'approvata' &&
          (a.dispKind === 'pref' || Boolean(a.oa)) &&
          Number(a.startDate.slice(8, 10)) <= d &&
          Number(a.endDate.slice(8, 10)) >= d
      );
      keys.set(idx, [(h + 8 > cp ? 1 : 0) + (hasPref ? 1 : 0), wd ? we[idx] - (sun && p.pt ? 9 : 0) : 0, h, mh[idx]]);
    });

    av.sort((a, b) => {
      const ka = keys.get(a.idx)!;
      const kb = keys.get(b.idx)!;
      for (let i = 0; i < 4; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
      return a.idx - b.idx;
    });

    let left = av.slice(0, ms.length);
    [...ms]
      .sort((a, b) => (b === 'F6' ? 1 : 0) - (a === 'F6' ? 1 : 0))
      .forEach((m) => {
        const ok = left.filter(
          ({ p, idx }) => !nomod.some((k) => (k.personId ? k.personId === p.id : k.p === idx) && k.m === m && k.days.includes(d))
        );
        const pool = ok.length ? ok : left;
        const chosen = [...pool].sort((a, b) => (mc[a.idx][m] || 0) - (mc[b.idx][m] || 0) || a.idx - b.idx)[0];
        if (!chosen) return;
        R[d][chosen.idx] = m;
        left = left.filter((x) => x !== chosen);
      });

    people.forEach((p, idx) => {
      const c = R[d][idx];
      if (H[c]) {
        wh[idx][w] = (wh[idx][w] || 0) + H[c];
        mh[idx] += H[c];
        mc[idx][c] = (mc[idx][c] || 0) + 1;
        if (wd) {
          we[idx]++;
          lw[idx] = d;
        }
        return;
      }
      R[d][idx] = !p.act
        ? '—'
        : FE[idx].has(d)
          ? 'FER'
          : UV[idx].has(d)
            ? UV[idx].get(d)!
            : !p.days.includes(dw) || wd
              ? '—'
              : d - lw[idx] <= 7
                ? 'REC'
                : 'RIP';
    });

    assignModesForDay(y, m0, d, R, MOD, people, MR, mreq, ofCount, mh);
  }

  return { R, MOD, TG };
}

export function checkMonth(params: {
  y: number;
  m0: number;
  gd: boolean;
  R: Record<number, string[]>;
  MOD: Record<number, (DayMode | null)[]>;
  people: Person[];
  requests: WorkRequest[];
  nomod: AvoidConstraint[];
  MR: ModeRules;
  FB: CoverageMatrix | null;
}): string[] {
  const { y, m0, gd, R, MOD, people, requests, nomod, MR, FB } = params;
  const w: string[] = [];
  const nd = daysInMonth(y, m0);
  const mn3 = MNF[m0].slice(0, 3).toLowerCase();
  const { FE, UV } = buildAbsMaps(y, m0, people, requests);

  for (let d = 1; d <= nd; d++) {
    const row = R[d] || [];
    const cnt: Record<string, number> = {};
    row.forEach((c) => {
      if (H[c]) cnt[c] = (cnt[c] || 0) + 1;
    });
    const ms = needShifts(y, m0, d);
    ms.forEach((m) => {
      if (cnt[m] !== 1) {
        w.push(`${d} ${mn3}: turno ${txOf(m)} ${cnt[m] ? `assegnato ${cnt[m]} volte` : 'scoperto'}`);
      }
    });
    Object.keys(cnt).forEach((m) => {
      if (!ms.includes(m)) w.push(`${d} ${mn3}: turno ${txOf(m)} non previsto in questo giorno`);
    });
    row.forEach((c, i) => {
      if (!people[i]) return;
      if (H[c] && (FE[i].has(d) || UV[i].has(d))) {
        w.push(`${d} ${mn3}: ${people[i].n} ha un’assenza registrata ma risulta in turno`);
      }
      nomod.forEach((k) => {
        const matchP = k.personId ? k.personId === people[i].id : k.p === i;
        if (matchP && k.m === c && k.days.includes(d)) {
          w.push(`${d} ${mn3}: ${people[i].n} non dovrebbe fare il turno ${txOf(c)}`);
        }
      });
    });
  }

  people.forEach((p, i) => {
    if (!p.act) return;
    const h: Record<number, number> = {};
    for (let d = 1; d <= nd; d++) {
      const c = R[d] && R[d][i];
      if (c && H[c]) h[wkOf(y, m0, d)] = (h[wkOf(y, m0, d)] || 0) + H[c];
    }
    Object.entries(h).forEach(([k, v]) => {
      if (v > p.cap + 0.5) {
        w.push(`${p.n}: ${v} ore nella settimana dal ${Math.max(1, wsOf(y, m0, Number(k)))} ${mn3}, oltre il contratto`);
      }
    });
  });

  if (gd) {
    for (let d = 1; d <= nd; d++) {
      if (isItalianHoliday(y, m0, d) || !MOD[d]) continue;
      const t = needShifts(y, m0, d).length;
      const r = MR[dtypeOf(y, m0, d)];
      const ws = (R[d] || []).map((c, i) => (H[c] ? i : -1)).filter((i) => i >= 0);
      if (ws.length !== t) continue;
      const u = ws.filter((i) => MOD[d][i] === 'U').length;
      const sm = ws.filter((i) => MOD[d][i] === 'S').length;
      if (u !== r.u || sm !== r.s) {
        w.push(`${d} ${mn3}: in ufficio ${u} su ${r.u}, in smart working ${sm} su ${r.s}`);
      }
    }
  }

  if (FB && gd) {
    for (let d = 1; d <= nd; d++) {
      if (isItalianHoliday(y, m0, d)) continue;
      const c = covDay(y, m0, d, R, people, FB);
      const g = c.act.reduce((n, x, k) => n + (x < c.exp[k] ? 1 : 0), 0);
      if (g) w.push(`${d} ${mn3}: ${g / 2} h sotto il fabbisogno minimo`);
    }
  }

  return w;
}
