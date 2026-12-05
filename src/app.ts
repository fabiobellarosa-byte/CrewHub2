import {
  BOOTSTRAP_ADMIN_EMAIL,
  checkIsAdmin,
  loginWithEmail,
  logoutFirebase,
  provisionFirebaseUser,
  registerWithEmail,
  reloadAuthUser,
  resendVerificationEmail,
  sendResetEmail,
  watchAuth,
  type Unsubscribe,
  type User,
} from './firebase';
import {
  createNotificationInFirestore,
  createRequestInFirestore,
  deleteAdminFromFirestore,
  deleteRequestInFirestore,
  fetchAttachmentUrl,
  markNotificationsReadInFirestore,
  saveAdminToFirestore,
  saveClientToFirestore,
  saveMonthConfigOnly,
  saveMonthToFirestore,
  savePersonShiftInFirestore,
  savePersonToFirestore,
  saveWorkRulesToFirestore,
  seedFirestoreSampleData,
  startFirebaseSubscriptions,
  updateMyContactsInFirestore,
  updateRequestInFirestore,
  uploadAttachmentToFirestore,
} from './firestoreSync';
import {
  daysInMonth,
  DL,
  DN,
  dowOf,
  fd,
  isoFromDate,
  isoYMD,
  isItalianHoliday,
  MNF,
  monthKeyOf,
  parseYMD,
  wkendOf,
  wkOf,
  workingDaysBetween,
  workingHoursInMonth,
  wsOf,
} from './holidays';
import {
  assignModesForDay,
  buildAbsMaps,
  cellHtml,
  checkMonth,
  clsOf,
  computeStats,
  covDay,
  defaultProfile,
  dtypeOf,
  fixMode,
  gapHForDay,
  generateMonthSchedule,
  H,
  kindOf,
  monthGapTotal,
  needShifts,
  OPT,
  rebalanceDayMode,
  ST,
  TM,
  toMin,
  txOf,
} from './scheduler';
import { DEFAULT_MR, DKEYS, makeDetails } from './seedData';
import type {
  AdminEntry,
  AppUser,
  AvoidConstraint,
  ClientContact,
  ClientRecord,
  CoverageMatrix,
  DayMode,
  DirectoryEntry,
  ModeRequest,
  ModeRules,
  MonthState,
  NotificationItem,
  Person,
  PersonDetails,
  RequestKind,
  WorkRequest,
} from './types';

import { applyAppUpdate, getPwaState, promptInstallApp } from './pwa';

const LOGO = '/assets/logo.png';
const IOS_ICON = '/apple-touch-icon.png';

type ThemeMode = 'light' | 'dark';
const THEME_KEY = 'crewhub-theme';

function isDarkActive(): boolean {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark') return true;
  if (explicit === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function applySavedTheme(): void {
  try {
    const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch {
    // ignore storage access issues
  }
}

function toggleTheme(): void {
  const next: ThemeMode = isDarkActive() ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // ignore
  }
}

const SVG_ICONS: Record<string, string> = {
  dash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  pian: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  ass: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  saldi: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  rep: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
  kpi: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 4 3 5-6"/></svg>',
  staff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  cli: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>',
  prof: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg>',
  bell: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  pwa: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>',
  share: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
  wifioff: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="M19 12.86a10 10 0 0 0-2.16-1.56"/><path d="M12 20h.01"/></svg>',
  chevD: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
  chevR: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
  reset: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
  office: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2"/><path d="M9 7.5h1.5M13.5 7.5H15M9 11.5h1.5M13.5 11.5H15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 21v-4.5h4V21" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  smart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.5 10.5 12 3l8.5 7.5V20a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-9.5z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 21v-6h5v6" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
};

const svgIcon = (key: string): string => SVG_ICONS[key] || SVG_ICONS.dash;


const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

const nf = (n: number): string => String(n).replace('.', ',');

// Current selected Year & Month (unlocked for any year and all 12 months)
const NOW = new Date();
let Y = NOW.getFullYear();
let M = NOW.getMonth();
let ND = daysInMonth(Y, M);

const todayOf = (y: number, m0: number): number =>
  NOW.getFullYear() === y && NOW.getMonth() === m0 ? NOW.getDate() : 1;

const isNow = (): boolean => NOW.getFullYear() === Y && NOW.getMonth() === M;
let TODAY = todayOf(Y, M);

// Application State
let appMode: 'none' | 'firebase' = 'none';
let user: AppUser | null = null;
let pendingAuthUser: User | null = null;
let authReady = false;
let authTab: 'login' | 'register' = 'login';
let authBusy = false;
let fbUnsubs: Unsubscribe[] = [];

let ADMINS: AdminEntry[] = [];
let P: Person[] = [];
let DIR: DirectoryEntry[] = [];
let CL: ClientRecord[] = [];
let reqs: WorkRequest[] = [];
let NT: NotificationItem[] = [];
let MR: ModeRules = structuredClone(DEFAULT_MR);
let FB: CoverageMatrix | null = null;
let PFMAX = 2;

// Month states keyed by YYYY-MM
let MS: Record<string, MonthState> = {};
let curMK = monthKeyOf(Y, M);
let R: Record<number, string[]> = {};
let MOD: Record<number, (DayMode | null)[]> = {};
let TG: Record<string, string> = {};
let nomod: AvoidConstraint[] = [];
let mreq: ModeRequest[] = [];
let gd = false;
let PUBM: Record<string, boolean> = {};

// UI View State
let page = '';
let wsel = 0;
let ptab: 'vinc' | 'turni' | 'cop' = 'turni';
let atab: 'req' | 'piano' = 'req';
let ft: RequestKind = 'ferie';
let err = '';
let authMsg = '';
let staffAdminMsg = '';
let staffAdminErr = '';
let ferr = '';
let pferr = '';
let mferr = '';
let nopen = false;
let cdSel: number | null = null;
let pre: {
  p?: number;
  d1?: string;
  d2?: string;
  oa?: string;
  ob?: string;
  h?: number;
  tp?: string;
  n?: string;
} | null = null;
let ae: { id: string } | null = null;
let adelc: string | null = null;
let ed: number | null = null;
let nw = false;
let cle: string | null = null;
let clv: string | null = null;
let cn: string | null = null;
let cte = false;
let pdfv = false;
let clerr = '';
let sheet: string | null = null;
let pday: number | null = null;

interface UndoStep {
  o: Record<number, string[]>;
  mo: Record<number, (DayMode | null)[]>;
  rq: [string, WorkRequest['status']][];
}
let UNDO: UndoStep[] = [];
let WKP: { i: number; j: number; s: number; t: number } | null = null;
let plnote = '';
let DR: [number, number] | null = null;

// Dashboard widgets order, span (1 = side-by-side, 2 = full row) & Sidebar groups
const DW0 = ['todo', 'oggi', 'sett', 'ass14'];
const DASH_LAYOUT_KEY = 'crewhub-dash-layout';
let DW = [...DW0];
let DWW: Record<string, 1 | 2> = {};

function loadDashLayout(): void {
  try {
    const raw = localStorage.getItem(DASH_LAYOUT_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { order?: string[]; span?: Record<string, number> };
    if (Array.isArray(parsed.order)) {
      const valid = parsed.order.filter((id) => DW0.includes(id));
      DW0.forEach((id) => {
        if (!valid.includes(id)) valid.push(id);
      });
      DW = valid;
    }
    if (parsed.span && typeof parsed.span === 'object') {
      const nextSpan: Record<string, 1 | 2> = {};
      DW0.forEach((id) => {
        if (parsed.span?.[id] === 2) nextSpan[id] = 2;
      });
      DWW = nextSpan;
    }
  } catch {
    // ignore invalid stored layout
  }
}

function saveDashLayout(): void {
  try {
    localStorage.setItem(DASH_LAYOUT_KEY, JSON.stringify({ order: DW, span: DWW }));
  } catch {
    // ignore storage errors
  }
}

let iosGuideOpen = false;

interface NavGroup {
  id: string;
  label: string;
  icon: string;
  items: string[];
}
const GR0: { a: NavGroup[]; c: NavGroup[] } = {
  a: [
    { id: 'g1', label: 'Dashboard', icon: 'dash', items: ['dash'] },
    { id: 'g2', label: 'Pianificazione', icon: 'pian', items: ['pian'] },
    { id: 'g3', label: 'Assenze e richieste', icon: 'ass', items: ['ass'] },
    { id: 'g4', label: 'Ore e saldi', icon: 'saldi', items: ['saldi'] },
    { id: 'g5', label: 'Report', icon: 'rep', items: ['rep', 'kpi'] },
    { id: 'g6', label: 'Anagrafica', icon: 'staff', items: ['staff', 'cli'] },
  ],
  c: [
    { id: 'c1', label: 'Calendario', icon: 'cal', items: ['cal'] },
    { id: 'c2', label: 'Assenze e richieste', icon: 'ass', items: ['ass'] },
    { id: 'c3', label: 'Ore e saldi', icon: 'saldi', items: ['saldi'] },
    { id: 'c4', label: 'Profilo', icon: 'prof', items: ['prof'] },
  ],
};
let GR = structuredClone(GR0);
let OPEN: Record<string, boolean> = {};
let MD: { t: 'i' | 'g'; id: string } | null = null;

// Attachment local preview cache
const ATT_URL_CACHE: Record<string, string> = {};

function emptyMonthState(y: number, m0: number): MonthState {
  const mk = monthKeyOf(y, m0);
  const nd = daysInMonth(y, m0);
  const r: Record<number, string[]> = {};
  const mod: Record<number, (DayMode | null)[]> = {};
  for (let d = 1; d <= nd; d++) {
    r[d] = P.map(() => (isItalianHoliday(y, m0, d) ? 'FES' : '—'));
    mod[d] = P.map(() => null);
  }
  return {
    monthKey: mk,
    R: r,
    MOD: mod,
    TG: {},
    nomod: [],
    mreq: [],
    gd: false,
    pub: Boolean(PUBM[mk]),
  };
}

function saveCurrentMonthIntoCache(): void {
  MS[curMK] = {
    monthKey: curMK,
    R,
    MOD,
    TG,
    nomod,
    mreq,
    gd,
    pub: Boolean(PUBM[curMK]),
  };
}

function ensureMonthLoaded(y: number, m0: number): void {
  const mk = monthKeyOf(y, m0);
  if (!MS[mk]) {
    MS[mk] = emptyMonthState(y, m0);
  }
  const s = MS[mk];
  R = s.R;
  MOD = s.MOD;
  TG = s.TG;
  nomod = s.nomod;
  mreq = s.mreq;
  gd = s.gd;
  if (s.pub) PUBM[mk] = true;

  const nd = daysInMonth(y, m0);
  for (let d = 1; d <= nd; d++) {
    if (!R[d]) R[d] = P.map(() => (isItalianHoliday(y, m0, d) ? 'FES' : '—'));
    if (!MOD[d]) MOD[d] = P.map(() => null);
    P.forEach((_, idx) => {
      if (R[d][idx] === undefined) R[d][idx] = isItalianHoliday(y, m0, d) ? 'FES' : '—';
      if (MOD[d][idx] === undefined) MOD[d][idx] = null;
    });
  }
}

function useMonth(y: number, m0: number): void {
  saveCurrentMonthIntoCache();
  Y = y;
  M = m0;
  ND = daysInMonth(Y, M);
  TODAY = todayOf(Y, M);
  curMK = monthKeyOf(Y, M);
  ensureMonthLoaded(Y, M);
  rb();
}

function rb(): void {
  const { TG: absTags } = buildAbsMaps(Y, M, P, reqs);
  TG = { ...absTags };
}

function resetFirebaseState(): void {
  ADMINS = [];
  P = [];
  DIR = [];
  CL = [];
  reqs = [];
  NT = [];
  MR = structuredClone(DEFAULT_MR);
  FB = null;
  PFMAX = 2;
  MS = {};
  PUBM = {};
  UNDO = [];
  WKP = null;
  plnote = '';
  staffAdminMsg = '';
  staffAdminErr = '';
  const now = new Date();
  Y = now.getFullYear();
  M = now.getMonth();
  ND = daysInMonth(Y, M);
  TODAY = todayOf(Y, M);
  curMK = monthKeyOf(Y, M);
  ensureMonthLoaded(Y, M);
}

const pn = (idx: number): string => P[idx]?.n || DIR[idx]?.n || 'Collega';
const personNameById = (pid: string, fallbackIdx?: number): string =>
  P.find((x) => x.id === pid)?.n ||
  DIR.find((x) => x.id === pid)?.n ||
  (fallbackIdx !== undefined ? pn(fallbackIdx) : 'Collega');

function resolveReqIndices(): void {
  reqs = reqs.map((r) => {
    const pIdx = P.findIndex((x) => x.id === r.personId);
    const qIdx = DIR.findIndex((x) => x.id === r.targetPersonId);
    return {
      ...r,
      p: pIdx >= 0 ? pIdx : r.p,
      q: qIdx >= 0 ? qIdx : r.q,
    };
  });
}

function stopFirebaseSync(): void {
  fbUnsubs.forEach((u) => u());
  fbUnsubs = [];
}

function startFirebaseSyncForUser(u: AppUser): void {
  stopFirebaseSync();
  resetFirebaseState();
  fbUnsubs = startFirebaseSubscriptions(u.isAdmin, u.e, {
    onAdmins: (admins) => {
      ADMINS = admins;
      render();
    },
    onPeople: (people) => {
      P = people;
      if (!u.isAdmin && P.length) {
        u.i = 0;
        u.personId = P[0].id;
        u.n = P[0].n;
      }
      resolveReqIndices();
      ensureMonthLoaded(Y, M);
      rb();
      render();
    },
    onDirectory: (entries) => {
      DIR = entries;
      resolveReqIndices();
      render();
    },
    onRequests: (list) => {
      reqs = list.map((r) => ({
        ...r,
        p: P.findIndex((x) => x.id === r.personId),
        q: DIR.findIndex((x) => x.id === r.targetPersonId),
      }));
      rb();
      render();
    },
    onClients: (clients) => {
      CL = clients;
      render();
    },
    onSettings: (s) => {
      MR = s.mr;
      FB = s.fb;
      PFMAX = s.pfmax;
      render();
    },
    onMonthConfigs: (cfgs) => {
      Object.entries(cfgs).forEach(([mk, cfg]) => {
        const [sy, sm] = mk.split('-').map(Number);
        if (!MS[mk]) MS[mk] = emptyMonthState(sy, sm - 1);
        MS[mk].gd = cfg.gd;
        MS[mk].pub = cfg.pub;
        MS[mk].nomod = cfg.nomod || [];
        MS[mk].mreq = cfg.mreq || [];
        if (cfg.pub) PUBM[mk] = true;
        else delete PUBM[mk];
      });
      ensureMonthLoaded(Y, M);
      rb();
      render();
    },
    onShifts: (docs) => {
      // Group shifts by monthKey
      const byMonth = new Map<string, typeof docs>();
      docs.forEach((d) => {
        const arr = byMonth.get(d.monthKey) || [];
        arr.push(d);
        byMonth.set(d.monthKey, arr);
      });

      // Clear published flags for colleague months not present anymore
      if (!u.isAdmin) {
        Object.keys(PUBM).forEach((mk) => {
          if (!byMonth.has(mk)) delete PUBM[mk];
        });
      }

      byMonth.forEach((list, mk) => {
        const [sy, sm] = mk.split('-').map(Number);
        const nd = daysInMonth(sy, sm - 1);
        if (!MS[mk]) MS[mk] = emptyMonthState(sy, sm - 1);
        const st = MS[mk];
        const anyPub = list.some((s) => s.pub);
        if (list.length) {
          st.gd = true;
        }
        if (anyPub) {
          st.pub = true;
          PUBM[mk] = true;
        }
        list.forEach((s) => {
          const pIdx = P.findIndex((p) => p.id === s.personId || p.email === s.email);
          if (pIdx < 0) return;
          for (let d = 1; d <= nd; d++) {
            const k = String(d);
            if (!st.R[d]) st.R[d] = P.map(() => '—');
            if (!st.MOD[d]) st.MOD[d] = P.map(() => null);
            st.R[d][pIdx] = s.codes[k] || '—';
            st.MOD[d][pIdx] = (s.modes[k] as DayMode) || null;
            if (s.tags[k]) st.TG[`${d}-${pIdx}`] = s.tags[k];
          }
        });
      });

      ensureMonthLoaded(Y, M);
      rb();
      render();
    },
    onNotifications: (notifs) => {
      NT = notifs;
      render();
    },
  });
}

// ---------- Core Operations (Demo + Firebase) ----------

function pushNotify(toEmail: string, text: string, go = 'ass'): void {
  const timeLabel = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  if (appMode === 'firebase') {
    void createNotificationInFirestore({ toEmail, text, go, timeLabel });
    return;
  }
  NT.unshift({
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    toEmail: toEmail === '__ADMIN__' ? '__ADMIN__' : toEmail.toLowerCase(),
    text,
    go,
    read: false,
    timeLabel,
  });
}

function runGen(persist = true): void {
  const out = generateMonthSchedule({ y: Y, m0: M, people: P, requests: reqs, nomod, MR, mreq });
  R = out.R;
  MOD = out.MOD;
  TG = out.TG;
  gd = true;
  delete PUBM[curMK];
  UNDO = [];
  WKP = null;
  plnote = '';
  saveCurrentMonthIntoCache();
  if (persist && appMode === 'firebase') {
    void saveMonthToFirestore({
      monthKey: curMK,
      nd: ND,
      people: P,
      R,
      MOD,
      TG,
      gd: true,
      pub: false,
      nomod,
      mreq,
    });
  }
}

function setPublished(pub: boolean): void {
  if (pub) PUBM[curMK] = true;
  else delete PUBM[curMK];
  saveCurrentMonthIntoCache();
  if (pub) {
    P.filter((p) => p.act).forEach((p) =>
      pushNotify(p.email, `Turni di ${MNF[M].toLowerCase()} ${Y} pubblicati`, 'cal')
    );
  }
  if (appMode === 'firebase') {
    void saveMonthToFirestore({
      monthKey: curMK,
      nd: ND,
      people: P,
      R,
      MOD,
      TG,
      gd,
      pub,
      nomod,
      mreq,
    });
  }
}

function ensureMode(d: number, pIdx: number): void {
  if (!MOD[d]) MOD[d] = P.map(() => null);
  if (!H[R[d][pIdx]]) {
    MOD[d][pIdx] = null;
    return;
  }
  if (MOD[d][pIdx]) return;
  const r = MR[dtypeOf(Y, M, d)];
  const uc = MOD[d].filter((x) => x === 'U').length;
  MOD[d][pIdx] = fixMode(P[pIdx], uc < r.u ? 'U' : 'S');
}

function setCell(d: number, pIdx: number, v: string): void {
  if (!R[d]) R[d] = P.map(() => (isItalianHoliday(Y, M, d) ? 'FES' : '—'));
  if (!MOD[d]) MOD[d] = P.map(() => null);
  if (R[d][pIdx] !== v) {
    UNDO.push({
      o: { [d]: R[d].slice() },
      mo: { [d]: MOD[d].slice() },
      rq: [],
    });
  }
  R[d][pIdx] = v;
  ensureMode(d, pIdx);
  saveCurrentMonthIntoCache();
  if (appMode === 'firebase' && P[pIdx]) {
    void savePersonShiftInFirestore({
      monthKey: curMK,
      nd: ND,
      person: P[pIdx],
      idx: pIdx,
      R,
      MOD,
      TG,
      pub: Boolean(PUBM[curMK]),
    });
  }
}

function dropCheck(s: number, i: number, t: number, j: number): { ok: boolean; swap?: boolean; act?: string; msg: string } {
  const a = R[s]?.[i];
  const b = R[t]?.[j];
  if (s === t && i === j) return { ok: false, msg: '' };
  if (!a || !H[a]) return { ok: false, msg: 'Si possono trascinare solo i turni.' };
  if (dtypeOf(Y, M, s) !== dtypeOf(Y, M, t)) {
    return {
      ok: false,
      msg: `Il turno ${txOf(a)} non è previsto di ${DL[dowOf(Y, M, t)]}: si sposta solo su giorni dello stesso tipo.`,
    };
  }
  if (b && ['FER', 'IND', 'PER', 'FES'].includes(b)) {
    return { ok: false, msg: `Spostamento bloccato: ${pn(j)} ha ${ST[b].toLowerCase()} il ${t} ${MNF[M].slice(0, 3).toLowerCase()}.` };
  }
  if (b && H[b]) {
    if (i !== j && s !== t) {
      return { ok: false, msg: 'Per scambiare due turni scegli lo stesso giorno o lo stesso collega.' };
    }
    return { ok: true, swap: true, act: 'scambiare i due turni', msg: '' };
  }
  if (P[j] && !P[j].days.includes(dowOf(Y, M, t))) {
    return { ok: false, msg: `${pn(j)} non lavora di ${DL[dowOf(Y, M, t)]} secondo l’anagrafica.` };
  }
  return { ok: true, act: 'spostare il turno', msg: '' };
}

function doDrop(s: number, i: number, t: number, j: number): void {
  const v = dropCheck(s, i, t, j);
  if (!v.ok) return;
  const a = R[s][i];
  const b = R[t][j];
  const notes: string[] = [];
  const aff = reqs.filter(
    (r) =>
      r.kind === 'cambio' &&
      r.monthKey === curMK &&
      (r.status === 'attesa collega' || r.status === 'attesa admin') &&
      (Number(r.startDate.slice(8, 10)) === s || Number(r.startDate.slice(8, 10)) === t) &&
      [P[i]?.id, P[j]?.id].some((pid) => pid && (pid === r.personId || pid === r.targetPersonId))
  );

  UNDO.push({
    o: { [s]: R[s].slice(), [t]: R[t].slice() },
    mo: { [s]: (MOD[s] || []).slice(), [t]: (MOD[t] || []).slice() },
    rq: aff.map((r) => [r.id, r.status]),
  });

  if (v.swap) {
    R[s][i] = b;
    R[t][j] = a;
  } else {
    const m0 = (MOD[s] && MOD[s][i]) || null;
    R[t][j] = a;
    R[s][i] = wkendOf(Y, M, s) ? '—' : 'RIP';
    if (!MOD[s]) MOD[s] = P.map(() => null);
    if (!MOD[t]) MOD[t] = P.map(() => null);
    MOD[t][j] = m0 && P[j] ? fixMode(P[j], m0) : null;
    MOD[s][i] = null;
  }

  (v.swap ? [[s, i], [t, j]] : [[t, j]]).forEach(([d, p]) => {
    if (TG[`${d}-${p}`]) {
      notes.push(`${pn(p)} ha «${TG[`${d}-${p}`]}» il ${d} ${MNF[M].slice(0, 3).toLowerCase()}: controlla la sovrapposizione con l’orario del turno.`);
    }
  });

  aff.forEach((r) => {
    r.status = 'non valida';
    if (appMode === 'firebase') void updateRequestInFirestore(r.id, { status: 'non valida' });
    pushNotify(r.authorEmail, 'La richiesta di cambio turno non è più valida: i turni sono stati modificati');
  });
  if (aff.length) notes.push(`${aff.length} richiesta/e di cambio turno non più valida/e.`);
  WKP = !v.swap && i !== j && wkendOf(Y, M, t) ? { i, j, s, t } : null;
  plnote = notes.join(' ');
  saveCurrentMonthIntoCache();

  if (appMode === 'firebase') {
    [i, j].forEach((idx) => {
      if (P[idx]) {
        void savePersonShiftInFirestore({
          monthKey: curMK,
          nd: ND,
          person: P[idx],
          idx,
          R,
          MOD,
          TG,
          pub: Boolean(PUBM[curMK]),
        });
      }
    });
  }
}

function undoMove(): void {
  const u = UNDO.pop();
  if (!u) return;
  Object.entries(u.o).forEach(([d, row]) => {
    R[Number(d)] = row;
  });
  Object.entries(u.mo || {}).forEach(([d, row]) => {
    MOD[Number(d)] = row;
  });
  (u.rq || []).forEach(([id, st]) => {
    const r = reqs.find((x) => x.id === id);
    if (r) {
      r.status = st;
      if (appMode === 'firebase') void updateRequestInFirestore(r.id, { status: st });
    }
  });
  WKP = null;
  plnote = '';
  saveCurrentMonthIntoCache();
  if (appMode === 'firebase') {
    void saveMonthToFirestore({
      monthKey: curMK,
      nd: ND,
      people: P,
      R,
      MOD,
      TG,
      gd,
      pub: Boolean(PUBM[curMK]),
      nomod,
      mreq,
    });
  }
}

function adjRec(pIdx: number, d: number, dl: number): number {
  for (let k = d + 1; k <= Math.min(ND, d + 7); k++) {
    if (wkendOf(Y, M, k) || isItalianHoliday(Y, M, k)) continue;
    const c = R[k][pIdx];
    if (dl > 0 && c === 'RIP') {
      UNDO.push({ o: { [k]: R[k].slice() }, mo: {}, rq: [] });
      R[k][pIdx] = 'REC';
      return k;
    }
    if (dl < 0 && c === 'REC') {
      UNDO.push({ o: { [k]: R[k].slice() }, mo: {}, rq: [] });
      R[k][pIdx] = 'RIP';
      return k;
    }
  }
  return 0;
}

function wkYes(): void {
  if (!WKP) return;
  const w = WKP;
  const x = adjRec(w.i, w.s, -1);
  const y = adjRec(w.j, w.t, 1);
  plnote =
    (x ? `${pn(w.i)}: recupero del ${x} tolto. ` : '') +
    (y ? `${pn(w.j)}: recupero assegnato il ${y}. ` : '') +
    (!x && !y ? 'Nessun giorno adatto trovato entro 7 giorni: sistemare a mano.' : '');
  WKP = null;
  saveCurrentMonthIntoCache();
  if (appMode === 'firebase') {
    [w.i, w.j].forEach((idx) => {
      if (P[idx]) {
        void savePersonShiftInFirestore({
          monthKey: curMK,
          nd: ND,
          person: P[idx],
          idx,
          R,
          MOD,
          TG,
          pub: Boolean(PUBM[curMK]),
        });
      }
    });
  }
}

function paintRequestInMonth(r: WorkRequest): void {
  const prevY = Y;
  const prevM = M;
  const start = parseYMD(r.startDate);
  const end = parseYMD(r.endDate);

  // Paint every affected month
  let cy = start.y;
  let cm = start.m;
  while (cy < end.y || (cy === end.y && cm <= end.m)) {
    useMonth(cy, cm);
    const pIdx = P.findIndex((p) => p.id === r.personId);
    if (pIdx >= 0) {
      const mStart = isoYMD(cy, cm, 1);
      const mEnd = isoYMD(cy, cm, daysInMonth(cy, cm));
      const d1 = r.startDate < mStart ? 1 : Number(r.startDate.slice(8, 10));
      const d2 = r.endDate > mEnd ? daysInMonth(cy, cm) : Number(r.endDate.slice(8, 10));
      for (let d = d1; d <= d2; d++) {
        if (isItalianHoliday(cy, cm, d)) continue;
        if (r.kind === 'ferie' && r.hours >= 8 && !wkendOf(cy, cm, d)) {
          R[d][pIdx] = 'FER';
          if (MOD[d]) MOD[d][pIdx] = null;
        } else if (r.kind === 'permesso' && r.hours >= 8) {
          R[d][pIdx] = 'PER';
          if (MOD[d]) MOD[d][pIdx] = null;
        } else if (r.kind === 'indisp' || (r.kind === 'disp' && r.dispKind === 'no' && !r.oa)) {
          R[d][pIdx] = 'IND';
          if (MOD[d]) MOD[d][pIdx] = null;
        }
      }
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase' && gd) {
        void savePersonShiftInFirestore({
          monthKey: curMK,
          nd: ND,
          person: P[pIdx],
          idx: pIdx,
          R,
          MOD,
          TG,
          pub: Boolean(PUBM[curMK]),
        });
      }
    }
    cm++;
    if (cm > 11) {
      cm = 0;
      cy++;
    }
  }
  useMonth(prevY, prevM);
}

function decideRequest(id: string, ok: boolean): void {
  const r = reqs.find((x) => x.id === id);
  if (!r) return;

  if (r.status === 'attesa collega') {
    r.status = ok ? 'attesa admin' : 'rifiutata';
    if (appMode === 'firebase') void updateRequestInFirestore(r.id, { status: r.status });
    pushNotify(
      ok ? '__ADMIN__' : r.authorEmail,
      ok
        ? `${r.targetName} ha accettato lo scambio proposto da ${r.authorName}`
        : `${r.targetName} ha rifiutato lo scambio proposto`
    );
    return;
  }

  if (!ok) {
    r.status = 'rifiutata';
    if (appMode === 'firebase') void updateRequestInFirestore(r.id, { status: 'rifiutata' });
    pushNotify(r.authorEmail, `Richiesta rifiutata: ${rdesc(r)}`);
    return;
  }

  const prevY = Y;
  const prevM = M;
  const pIdx = P.findIndex((p) => p.id === r.personId);
  const qIdx = P.findIndex((p) => p.id === r.targetPersonId);
  const { y: ry, m: rm, d: rd } = parseYMD(r.startDate);

  if (r.kind === 'modo') {
    useMonth(ry, rm);
    const a = pIdx >= 0 ? MOD[rd]?.[pIdx] : null;
    const b = qIdx >= 0 ? MOD[rd]?.[qIdx] : null;
    if (a && b && a !== b) {
      MOD[rd][pIdx] = b;
      MOD[rd][qIdx] = a;
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase') {
        [pIdx, qIdx].forEach((idx) => {
          if (P[idx]) {
            void savePersonShiftInFirestore({
              monthKey: curMK,
              nd: ND,
              person: P[idx],
              idx,
              R,
              MOD,
              TG,
              pub: Boolean(PUBM[curMK]),
            });
          }
        });
      }
    } else {
      r.status = 'non valida';
      if (appMode === 'firebase') void updateRequestInFirestore(r.id, { status: 'non valida' });
      pushNotify(
        r.authorEmail,
        `Cambio modalità non applicabile: i due colleghi non hanno modalità diverse il ${rd} ${MNF[rm].toLowerCase()}`
      );
      useMonth(prevY, prevM);
      return;
    }
    useMonth(prevY, prevM);
  } else if (r.kind === 'straord' || r.kind === 'recup') {
    if (pIdx >= 0) {
      P[pIdx].bo += r.kind === 'straord' ? r.hours : -r.hours;
      if (appMode === 'firebase') void savePersonToFirestore(P[pIdx]);
    }
  } else if (r.kind === 'cambio') {
    useMonth(ry, rm);
    const sp = (c: string) =>
      TM[c] ? [TM[c][0].split('–')[0], TM[c][TM[c].length - 1].split('–')[1]] : null;
    const nm = (t: string) => (t || '').replace(/^0/, '');
    const s1 = pIdx >= 0 ? sp(R[rd]?.[pIdx] || '') : null;
    if (pIdx >= 0 && qIdx >= 0) {
      if (r.oa && s1 && !(nm(r.oa) === s1[0] && nm(r.ob) === s1[1])) {
        // Partial interval swap recorded as tag note
        TG[`${rd}-${pIdx}`] = `Cambio ${r.oa}–${r.ob} con ${r.targetName}`;
        TG[`${rd}-${qIdx}`] = `Cambio ${r.oa}–${r.ob} con ${r.authorName}`;
      } else {
        const tmp = R[rd][pIdx];
        R[rd][pIdx] = R[rd][qIdx];
        R[rd][qIdx] = tmp;
      }
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase') {
        [pIdx, qIdx].forEach((idx) => {
          if (P[idx]) {
            void savePersonShiftInFirestore({
              monthKey: curMK,
              nd: ND,
              person: P[idx],
              idx,
              R,
              MOD,
              TG,
              pub: Boolean(PUBM[curMK]),
            });
          }
        });
      }
    }
    useMonth(prevY, prevM);
  } else if (r.kind === 'ferie') {
    const wdCount = workingDaysBetween(r.startDate, r.endDate).length;
    const dd = (r.hours || 8) * wdCount;
    r.ded = dd;
    if (pIdx >= 0) {
      P[pIdx].fer -= dd;
      if (appMode === 'firebase') void savePersonToFirestore(P[pIdx]);
    }
    paintRequestInMonth(r);
  } else if (r.kind === 'permesso') {
    let dd = 0;
    const wds = workingDaysBetween(r.startDate, r.endDate);
    dd = (r.hours || 8) * wds.length;
    r.ded = dd;
    if (pIdx >= 0) {
      P[pIdx].per -= dd;
      if (appMode === 'firebase') void savePersonToFirestore(P[pIdx]);
    }
    paintRequestInMonth(r);
  } else if (r.kind === 'indisp' || r.kind === 'disp') {
    paintRequestInMonth(r);
  }

  r.status = 'approvata';
  if (appMode === 'firebase') void updateRequestInFirestore(r.id, { status: 'approvata', ded: r.ded });
  rb();
  pushNotify(r.authorEmail, `Richiesta approvata: ${rdesc(r)}`);
  if ((r.kind === 'cambio' || r.kind === 'modo') && r.targetEmail) {
    pushNotify(
      r.targetEmail,
      `Scambio approvato con ${r.authorName}: il ${rd} ${MNF[rm].toLowerCase()}${r.oa ? `, dalle ${r.oa} alle ${r.ob}` : ''}`
    );
  }
}

function undoEntry(id: string, silent = false): WorkRequest | null {
  const idx = reqs.findIndex((x) => x.id === id);
  if (idx < 0) return null;
  const r = reqs[idx];
  reqs.splice(idx, 1);
  if (appMode === 'firebase') void deleteRequestInFirestore(r.id);

  const pIdx = P.findIndex((p) => p.id === r.personId);
  if (r.status === 'approvata' && pIdx >= 0) {
    if (r.kind === 'ferie') {
      P[pIdx].fer += r.ded || (r.hours || 8) * workingDaysBetween(r.startDate, r.endDate).length;
      if (appMode === 'firebase') void savePersonToFirestore(P[pIdx]);
      // Restore calendar days
      const prevY = Y;
      const prevM = M;
      workingDaysBetween(r.startDate, r.endDate).forEach((s) => {
        const { y: sy, m: sm, d: sd } = parseYMD(s);
        useMonth(sy, sm);
        if (R[sd] && R[sd][pIdx] === 'FER') R[sd][pIdx] = wkendOf(sy, sm, sd) ? '—' : 'RIP';
        if (MOD[sd]) MOD[sd][pIdx] = null;
        saveCurrentMonthIntoCache();
        if (appMode === 'firebase' && gd) {
          void savePersonShiftInFirestore({
            monthKey: curMK,
            nd: ND,
            person: P[pIdx],
            idx: pIdx,
            R,
            MOD,
            TG,
            pub: Boolean(PUBM[curMK]),
          });
        }
      });
      useMonth(prevY, prevM);
    } else if (r.kind === 'permesso') {
      P[pIdx].per += r.ded || (r.hours || 8) * workingDaysBetween(r.startDate, r.endDate).length;
      if (appMode === 'firebase') void savePersonToFirestore(P[pIdx]);
      const prevY = Y;
      const prevM = M;
      const { y: sy, m: sm } = parseYMD(r.startDate);
      useMonth(sy, sm);
      const d1 = Number(r.startDate.slice(8, 10));
      const d2 = Number(r.endDate.slice(8, 10));
      for (let d = d1; d <= d2; d++) {
        if (R[d] && R[d][pIdx] === 'PER') R[d][pIdx] = wkendOf(sy, sm, d) ? '—' : 'RIP';
        if (MOD[d] && R[d] && !H[R[d][pIdx]]) MOD[d][pIdx] = null;
      }
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase' && gd) {
        void savePersonShiftInFirestore({
          monthKey: curMK,
          nd: ND,
          person: P[pIdx],
          idx: pIdx,
          R,
          MOD,
          TG,
          pub: Boolean(PUBM[curMK]),
        });
      }
      useMonth(prevY, prevM);
    } else if (r.kind === 'recup' || r.kind === 'straord') {
      P[pIdx].bo += r.kind === 'recup' ? r.hours : -r.hours;
      if (appMode === 'firebase') void savePersonToFirestore(P[pIdx]);
    } else if (r.kind === 'indisp') {
      const prevY = Y;
      const prevM = M;
      const { y: sy, m: sm } = parseYMD(r.startDate);
      useMonth(sy, sm);
      const d1 = Number(r.startDate.slice(8, 10));
      const d2 = Number(r.endDate.slice(8, 10));
      for (let d = d1; d <= d2; d++) {
        if (R[d] && R[d][pIdx] === 'IND') R[d][pIdx] = wkendOf(sy, sm, d) ? '—' : 'RIP';
      }
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase' && gd) {
        void savePersonShiftInFirestore({
          monthKey: curMK,
          nd: ND,
          person: P[pIdx],
          idx: pIdx,
          R,
          MOD,
          TG,
          pub: Boolean(PUBM[curMK]),
        });
      }
      useMonth(prevY, prevM);
    }
    if (!silent) pushNotify(r.authorEmail, `Registrazione annullata: ${rdesc(r)}`, 'ass');
  }

  rb();
  return r;
}

// ---------- Helpers & Formatting ----------

const BD: Record<WorkRequest['status'], [string, string]> = {
  'attesa admin': ['In attesa di approvazione', 'wa'],
  'attesa collega': ['In attesa del collega', 'wa'],
  approvata: ['Approvata', 'ok'],
  rifiutata: ['Rifiutata', 'er'],
  'non valida': ['Non più valida', 'er'],
};

const pend = (r: WorkRequest): boolean =>
  !user
    ? false
    : user.isAdmin
      ? r.status === 'attesa admin'
      : r.status === 'attesa collega' && (r.targetPersonId === user.personId || r.targetEmail === user.e);

const npend = (): number => reqs.filter(pend).length;

function rdesc(r: WorkRequest): string {
  const { m, d } = parseYMD(r.startDate);
  const mo = MNF[m]?.toLowerCase() || '';
  if (r.kind === 'modo') {
    return `Cambio modalità (ufficio e smart working) il ${d} ${mo} con ${r.targetName || personNameById(r.targetPersonId, r.q)}`;
  }
  if (r.kind === 'straord') return `Ore in più il ${d} ${mo}: ${nf(r.hours)} h`;
  if (r.kind === 'recup') return `Recupero di ${nf(r.hours)} ${r.hours === 1 ? 'ora' : 'ore'} il ${d} ${mo}`;
  if (r.kind === 'cambio') {
    return `Cambio turno del ${d} ${mo}${r.oa ? `, dalle ${r.oa} alle ${r.ob}` : ''} con ${r.targetName || personNameById(r.targetPersonId, r.q)}`;
  }
  if (r.kind === 'disp') {
    return `${r.dispKind === 'no' ? 'Non può lavorare' : 'Preferisce non lavorare'} ${r.startDate === r.endDate ? `il ${fd(r.startDate)}` : `dal ${fd(r.startDate)} al ${fd(r.endDate)}`}${r.oa ? ` dalle ${r.oa} alle ${r.ob}` : ''}`;
  }
  if (r.kind === 'indisp') {
    return `Indisponibilità ${r.startDate === r.endDate ? `il ${fd(r.startDate)}` : `dal ${fd(r.startDate)} al ${fd(r.endDate)}`}`;
  }
  if (r.kind === 'ferie') {
    const g = workingDaysBetween(r.startDate, r.endDate).length;
    return `Ferie ${r.startDate === r.endDate ? `il ${fd(r.startDate)}` : `dal ${fd(r.startDate)} al ${fd(r.endDate)}`} (${g} ${g === 1 ? 'giorno lavorativo' : 'giorni lavorativi'})${r.oa ? `, dalle ${r.oa} alle ${r.ob}` : ''}`;
  }
  return `Permesso${r.permType ? ` (${r.permType})` : ''} ${r.startDate === r.endDate ? `il ${fd(r.startDate)}` : `dal ${fd(r.startDate)} al ${fd(r.endDate)}`}, ${nf(r.hours)} ${r.hours === 1 ? 'ora' : 'ore'}${r.startDate !== r.endDate ? ' al giorno' : ''}${r.oa ? ` (dalle ${r.oa} alle ${r.ob})` : ''}`;
}

const mdOf = (d: number, idx: number): DayMode | null => (MOD[d] && MOD[d][idx]) || null;

const mlab = (d: number, idx: number): string => {
  const m = mdOf(d, idx);
  if (!m) return '';
  const txt = m === 'U' ? 'In ufficio' : 'Smart working';
  return `<span class='md ${m}' title='${txt}' aria-label='${txt}'>${svgIcon(m === 'U' ? 'office' : 'smart')}</span>`;
};

const mb = (d: number, idx: number, edMode: boolean): string => {
  const m = mdOf(d, idx);
  if (!m || !H[R[d]?.[idx] || '']) return '';
  const ic = svgIcon(m === 'U' ? 'office' : 'smart');
  const txt = m === 'U' ? 'In ufficio' : 'Smart working';
  return edMode
    ? `<button type='button' class='md ${m}' data-mt='${d}-${idx}' title='${txt} (clicca per cambiare)' aria-label='${txt}'>${ic}</button>`
    : `<span class='md ${m}' title='${txt}' aria-label='${txt}'>${ic}</span>`;
};

function cell(d: number, idx: number, edMode = false): string {
  const c = R[d]?.[idx] || '—';
  const t = TG[`${d}-${idx}`];
  return `<div class="c ${clsOf(c)}${edMode ? ' dd' : ''}"${edMode ? ` data-dd="${d}-${idx}"${H[c] ? ' draggable="true"' : ''}` : ''}>${cellHtml(c)}${mb(d, idx, edMode)}${t ? `<em>${esc(t)}</em>` : ''}${edMode ? `<select data-d="${d}" data-p="${idx}" aria-label="${esc(pn(idx))}, ${d} ${MNF[M].toLowerCase()}">${OPT.map((o) => `<option value="${o}" ${o === c ? 'selected' : ''}>${H[o] ? `${kindOf(o)} ${txOf(o)}` : ST[o]}</option>`).join('')}</select><span class="ch">▾</span>` : ''}</div>`;
}

// ---------- Views ----------

function emptySeedBanner(): string {
  if (appMode !== 'firebase' || !user?.isAdmin || P.length > 0) return '';
  return `<div class='warn'><b>Database Firestore pronto e vuoto.</b> Carica i colleghi di esempio e il cliente Compass Mediobanca per iniziare subito. <div style='margin-top:8px'><button class='pr' data-act='seedfb'>Carica squadra e cliente di esempio su Firestore</button></div></div>`;
}

function warnBox(): string {
  if (!P.length) return emptySeedBanner();
  if (!gd) {
    return '<div class="warn bad"><b>Turni non ancora generati.</b> Inserisci prima ferie, permessi e vincoli in «Vincoli», poi premi «Genera i turni».</div>';
  }
  const W = checkMonth({ y: Y, m0: M, gd, R, MOD, people: P, requests: reqs, nomod, MR, FB });
  return `<div class="warn ${W.length ? 'bad' : ''}">${W.length ? `<b>${W.length} avvisi sulla pianificazione</b><ul>${W.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${W.length > 5 ? `<span class="mu">… e altri ${W.length - 5}</span>` : ''}` : 'Pianificazione completa: nessun avviso.'}</div>`;
}

function plPanel(): string {
  return `<div class='bar'><button class='sm' data-act='undo' ${UNDO.length ? '' : 'disabled'}>Annulla ultima modifica</button><span id='ddm' class='mu'>Trascina un turno per spostarlo o scambiarlo; usa ▾ per cambiarlo.</span><span class='sp'></span><span class='md-leg mu'><span class='md U' aria-hidden='true'>${svgIcon('office')}</span>Ufficio</span><span class='md-leg mu'><span class='md S' aria-hidden='true'>${svgIcon('smart')}</span>Smart</span></div>${plnote ? `<div class='warn'>${esc(plnote)}</div>` : ''}${WKP ? `<div class='warn bad'><b>Fine settimana coinvolto.</b> ${esc(pn(WKP.i))} perde un turno e ${esc(pn(WKP.j))} ne guadagna uno di ${DL[dowOf(Y, M, WKP.t)]}. Aggiornare i recuperi?<div style='margin-top:6px'><button class='sm ok' data-act='wk1'>Sì, aggiorna i recuperi</button><button class='sm' data-act='wk0'>No, lascia così</button></div></div>` : ''}`;
}

function dayView(): string {
  const d = Math.min(ND, Math.max(1, pday || TODAY));
  const t = needShifts(Y, M, d).length;
  const n = P.filter((p, i) => p.act && H[R[d]?.[i] || '']).length;
  return `<div class='only-m'><div class='bar' style='justify-content:space-between'><button class='sm' data-pd='-1' aria-label='Giorno precedente'>‹</button><div style='text-align:center'><b>${DL[dowOf(Y, M, d)]} ${d} ${MNF[M].toLowerCase()}</b><div><span class='bd ${!t ? '' : n >= t ? 'ok' : 'er'}'>${t ? `${n}/${t}` : 'Festivo'}</span></div></div><button class='sm' data-pd='1' aria-label='Giorno successivo'>›</button></div>${P.filter((p) => p.act).map((p) => `<div class='rq' style='padding:8px 12px'><div><b>${esc(p.n)}</b></div>${cell(d, p.i, true)}</div>`).join('')}<p class='mu'>Tocca ▾ per cambiare il turno.</p></div>`;
}

function vPlan(): string {
  if (!P.length) return emptySeedBanner();
  const a = Math.max(1, wsOf(Y, M, wsel));
  const b = Math.min(ND, wsOf(Y, M, wsel) + 6);
  const ds: number[] = [];
  for (let d = a; d <= b; d++) ds.push(d);
  return `<div class="bar only-d"><button class="sm" data-w="-1" aria-label="Settimana precedente">‹</button><b>Dal ${a} al ${b} ${MNF[M].toLowerCase()} ${Y}</b><button class="sm" data-w="1" aria-label="Settimana successiva">›</button></div>${warnBox()}${plPanel()}${dayView()}<div class="tw only-d"><table class="g"><thead><tr><th>Collega</th>${ds.map((d) => `<th class="${wkendOf(Y, M, d) ? 'we' : ''}">${DN[dowOf(Y, M, d)]} ${d}</th>`).join('')}</tr></thead><tbody>${P.filter((p) => p.act).map((p) => `<tr><th>${esc(p.n)}<small>${p.pt ? 'Part-time verticale' : 'Full-time'} · ${p.cap} h</small></th>${ds.map((d) => `<td>${cell(d, p.i, true)}</td>`).join('')}</tr>`).join('')}<tr><th>Copertura</th>${ds.map((d) => { const n = (R[d] || []).filter((c) => H[c]).length; const t = needShifts(Y, M, d).length; return `<td><span class="bd ${n === t ? 'ok' : 'er'}">${n}/${t}</span></td>`; }).join('')}</tr></tbody></table></div>`;
}

function mrForm(): string {
  return `<h2 style='margin-top:0'>Modalità di lavoro: ufficio e smart working</h2><form class='f' data-f='mrule'>${[['F', 'Feriali'], ['S', 'Sabato'], ['D', 'Domenica']].map(([k, l]) => `<div style='display:flex;gap:10px;align-items:end;flex-wrap:wrap;width:100%'><b style='min-width:90px'>${l}</b><label>In ufficio<input type='number' name='${k}u' min='0' max='12' value='${MR[k as keyof ModeRules].u}'></label><label>In smart working<input type='number' name='${k}s' min='0' max='12' value='${MR[k as keyof ModeRules].s}'></label></div>`).join('')}<button class='pr'>Salva le regole</button></form><p class='mu'>Numero di persone per modalità nei giorni di quel tipo. Le regole valgono alla prossima generazione dei turni; gli avvisi si aggiornano subito.</p>`;
}

function mreqBox(): string {
  const po = P.filter((p) => p.act).map((p) => `<option value='${p.i}'>${esc(p.n)}</option>`).join('');
  return `<h2>Richieste di smart working</h2><form class='f' data-f='mreq'><label>Collega<select class='in' name='p'>${po}</select></label><label>Modalità richiesta<select class='in' name='md'><option value='S'>Smart working</option><option value='U'>In ufficio</option></select></label><label>Dal giorno<input type='date' name='a' required></label><label>Al giorno<input type='date' name='b'></label><label>Note<input name='n' placeholder='facoltative'></label><button class='pr'>Aggiungi</button></form>${mferr ? `<div class='err' style='margin:-6px 0 10px'>${esc(mferr)}</div>` : ''}${mreq.map((e, k) => `<div class='rq'><div><b>${esc(personNameById(e.personId || '', e.p))}</b> · ${e.m === 'S' ? 'Smart working' : 'In ufficio'} ${e.a === e.b ? `il ${e.a}` : `dal ${e.a} al ${e.b}`} ${MNF[M].slice(0, 3).toLowerCase()}${e.n ? `<div class='mu'>${esc(e.n)}</div>` : ''}</div><button class='sm no' data-delmr='${k}'>Rimuovi</button></div>`).join('') || `<p class='mu'>Nessuna richiesta di modalità per questo mese.</p>`}<p class='mu'>Le richieste valgono per il generatore e si applicano subito ai turni già generati: se serve, un altro collega passa in ufficio per mantenere la regola.</p>`;
}

function pVinc(): string {
  const mo = MNF[M].toLowerCase();
  const monthAbs = reqs.filter(
    (r) =>
      r.status === 'approvata' &&
      ['ferie', 'permesso', 'indisp'].includes(r.kind) &&
      r.endDate >= isoYMD(Y, M, 1) &&
      r.startDate <= isoYMD(Y, M, ND)
  );
  return `${emptySeedBanner()}<p class='mu'>Vincoli di ${mo} ${Y} che il generatore rispetta. Le assenze si registrano o si approvano in «Assenze e richieste».</p>${mrForm()}${mreqBox()}<div class='bar' style='margin:20px 0 10px'><h2 style='margin:0'>Assenze del mese</h2><span class='sp'></span><button class='sm' data-go='ass'>Gestisci in Assenze e richieste</button></div>${monthAbs.map((r) => `<div class='rq'><div><b>${esc(r.authorName)}</b> · ${rdesc(r)}</div></div>`).join('') || `<p class='mu'>Nessuna assenza registrata.</p>`}<h2>Turni da evitare</h2><form class='f' data-f='mod'><label>Collega<select class='in' name='p'>${P.filter((p) => p.act).map((p) => `<option value='${p.i}'>${esc(p.n)}</option>`).join('')}</select></label><label>Non assegnare<select class='in' name='m'>${Object.keys(H).map((m) => `<option value='${m}'>${kindOf(m)} ${txOf(m)}</option>`).join('')}</select></label><label>Nei giorni<input name='days' placeholder='es. 5, 9, 12' required></label><button class='pr'>Aggiungi vincolo</button></form>${nomod.map((k, j) => `<div class='rq'><div>${esc(personNameById(k.personId || '', k.p))}: non assegnare il turno ${txOf(k.m)} nei giorni ${k.days.join(', ')}</div><button class='sm no' data-delm='${j}'>Rimuovi</button></div>`).join('')}`;
}

function vCov(): string {
  if (!gd) return '<div class="warn bad"><b>Turni non ancora generati.</b> La mappa si compila dopo la generazione dei turni.</div>';
  const a = Math.max(1, wsOf(Y, M, wsel));
  const b = Math.min(ND, wsOf(Y, M, wsel) + 6);
  const ds: number[] = [];
  const C: Record<number, ReturnType<typeof covDay>> = {};
  for (let d = 1; d <= ND; d++) C[d] = covDay(Y, M, d, R, P, FB);
  for (let d = a; d <= b; d++) ds.push(d);
  const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const gap = (d: number) => C[d].act.reduce((n, x, k) => n + (x < C[d].exp[k] ? 1 : 0), 0);
  const days: number[] = [];
  for (let d = 1; d <= ND; d++) if (gap(d)) days.push(d);
  const tot = days.reduce((n, d) => n + gap(d), 0);
  const mn3 = MNF[M].slice(0, 3).toLowerCase();

  let rows = '';
  for (let k = 0; k < 24; k++) {
    const m = 540 + 30 * k;
    rows += `<tr><th>${hm(m)}</th>${ds.map((d) => { const c = C[d]; const x = c.act[k]; const e = c.exp[k]; const st = !e && !x ? '' : x < e ? 'er' : x > e ? 'hi' : 'ok'; return `<td>${st ? `<span class='cv ${st}' title='${esc(c.who[k].join(', ') || 'nessuno')}'>${x}${x < e ? `/${e}` : ''}</span>` : '<span class="mu">—</span>'}</td>`; }).join('')}</tr>`;
  }

  return `<div class='bar'><button class='sm' data-w='-1' aria-label='Settimana precedente'>‹</button><b>Dal ${a} al ${b} ${MNF[M].toLowerCase()} ${Y}</b><button class='sm' data-w='1' aria-label='Settimana successiva'>›</button><span class='sp'></span><span class='lg mu'><i style='--c:var(--fe)'></i>Come previsto<i style='--c:var(--fs)'></i>Sotto il fabbisogno (presenti/attesi)<i style='--c:var(--f)'></i>Sopra</span></div>
  <div class='cards'><div class='card'><h3>Giorni con scoperture nel mese</h3><div class='big'>${days.length}</div></div><div class='card'><h3>Mezz’ore sotto il fabbisogno</h3><div class='big'>${tot}</div><div class='mu'>${tot / 2} ore di servizio scoperte</div></div></div>
  ${days.length ? `<div class='warn bad'><b>Scoperture:</b> ${days.map((d) => `${d} ${mn3} (${gap(d) / 2} h)`).join(', ')}</div>` : `<div class='warn'>Nessuna scopertura: ogni fascia ha almeno le persone previste dai modelli di turno.</div>`}
  <div class='tw'><table class='hm'><thead><tr><th>Ora</th>${ds.map((d) => `<th>${DN[dowOf(Y, M, d)]} ${d}</th>`).join('')}</tr></thead><tbody>${rows}<tr><th>Scoperte</th>${ds.map((d) => `<td>${gap(d) ? `<span class='bd er'>${gap(d) / 2} h</span>` : '<span class="bd ok">0</span>'}</td>`).join('')}</tr></tbody></table></div><p class='mu'>Ogni cella indica quante persone sono presenti in quella mezz’ora, pause escluse. ${FB ? 'Il fabbisogno minimo si imposta nella scheda «Fabbisogno minimo per fascia», qui sotto.' : 'Senza un fabbisogno impostato si usano i modelli di turno del giorno.'}</p>`;
}

function vFab(): string {
  const pm: CoverageMatrix = { F: defaultProfile('F'), S: defaultProfile('S'), D: defaultProfile('D') };
  const cu = FB || pm;
  const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  let gp = '';
  if (gd) {
    let g = 0;
    for (let d = 1; d <= ND; d++) {
      if (isItalianHoliday(Y, M, d)) continue;
      const c = covDay(Y, M, d, R, P, FB);
      g += c.act.reduce((n, x, k) => n + (x < c.exp[k] ? 1 : 0), 0);
    }
    gp = `<div class='warn ${g ? 'bad' : ''}'>${g ? `Con i turni di ${MNF[M].toLowerCase()} risultano <b>${g / 2} ore</b> sotto il fabbisogno.` : `I turni di ${MNF[M].toLowerCase()} rispettano il fabbisogno in ogni fascia.`}</div>`;
  }
  const rows = [...Array(24)]
    .map((_, i) => `<tr><th>${hm(540 + 30 * i)}</th>${(['F', 'S', 'D'] as const).map((t) => `<td><input type='number' name='${t}${i}' min='0' max='12' value='${cu[t][i]}' title='Previsto dai modelli di turno: ${pm[t][i]}'></td>`).join('')}</tr>`)
    .join('');

  return `<p class='mu'>Indica quante persone devono essere presenti, come minimo, in ogni mezz’ora.</p>${FB ? `<div class='warn'>Fabbisogno personalizzato attivo.</div>` : `<div class='warn'>In uso il profilo ricavato dai modelli di turno.</div>`}${gp}
  <form class='f' data-f='fabr'><label>Giorni<select class='in' name='t'><option value='X'>Tutti</option><option value='F'>Feriali</option><option value='S'>Sabato</option><option value='D'>Domenica</option></select></label><label>Dalle<input type='time' name='da' value='09:00'></label><label>Alle<input type='time' name='a' value='21:00'></label><label>Minimo di persone<input type='number' name='mn' min='0' max='12' value='2'></label><button class='sm'>Applica all’intervallo</button><button class='sm' type='button' data-act='fabreset'>Ripristina dai modelli</button></form>
  <form data-f='fab'><div class='tw'><table class='hm'><thead><tr><th>Fascia</th><th>Feriali</th><th>Sabato</th><th>Domenica</th></tr></thead><tbody>${rows}</tbody></table></div><div class='bar' style='margin-top:12px'><button class='pr'>Salva il fabbisogno</button></div></form>`;
}

function pCop(): string {
  return `${vCov()}<details style='margin-top:14px'><summary><b>Fabbisogno minimo per fascia</b> (modifica)</summary>${vFab()}</details>`;
}

function vPian(): string {
  const tabs: [typeof ptab, string][] = [['vinc', '1 · Vincoli'], ['turni', '2 · Turni'], ['cop', '3 · Copertura']];
  const pub = Boolean(PUBM[curMK]);
  return `<div class='bar'><nav style='margin:0;flex:1'>${tabs.map((x) => `<button data-pt='${x[0]}' class='${x[0] === ptab ? 'on' : ''}'>${x[1]}</button>`).join('')}</nav>${gd ? `<button class='sm' data-act='${pub ? 'unpub' : 'pub'}'>${pub ? 'Ritira dalla pubblicazione' : 'Pubblica ai colleghi'}</button>` : ''}<button class='pr' data-act='gen'>${gd ? 'Rigenera' : 'Genera'} i turni</button></div>${ptab === 'vinc' ? pVinc() : ptab === 'cop' ? pCop() : vPlan()}`;
}

// ---------- Assenze & Richieste ----------

function pfOver(): [string, number][] {
  const c: Record<string, Set<string>> = {};
  reqs
    .filter((e) => e.kind === 'ferie' && e.status !== 'rifiutata' && e.status !== 'non valida')
    .forEach((e) =>
      workingDaysBetween(e.startDate, e.endDate).forEach((s) => {
        (c[s] = c[s] || new Set()).add(e.personId);
      })
    );
  return Object.entries(c)
    .filter(([, v]) => v.size > PFMAX)
    .map(([s, v]) => [s, v.size] as [string, number])
    .sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

function pfHeat(): string {
  const ov = pfOver();
  const mons = [...Array(12)].map((_, k) => {
    const totM = Y * 12 + M + k;
    return [Math.floor(totM / 12), totM % 12] as [number, number];
  });
  const cnt = (personId: string, y: number, m0: number) =>
    reqs
      .filter((e) => e.kind === 'ferie' && e.personId === personId && e.status !== 'rifiutata' && e.status !== 'non valida')
      .reduce(
        (n, e) =>
          n +
          workingDaysBetween(e.startDate, e.endDate).filter(
            (s) => Number(s.slice(0, 4)) === y && Number(s.slice(5, 7)) === m0 + 1
          ).length,
        0
      );

  return `<form class='f' data-f='pfmax'><label>Massimo di persone in ferie nello stesso giorno<input type='number' name='mx' min='1' max='12' value='${PFMAX}'></label><button class='sm'>Aggiorna</button></form><div class='tw'><table class='hm'><thead><tr><th>Collega</th>${mons.map(([y, m]) => `<th>${MNF[m].slice(0, 3)} ${String(y).slice(2)}</th>`).join('')}</tr></thead><tbody>${P.filter((p) => p.act).map((p) => `<tr><td><b>${esc(p.n)}</b></td>${mons.map(([y, m]) => { const n = cnt(p.id, y, m); return `<td>${n ? `<span class='bd wa'>${n}</span>` : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><div class='warn ${ov.length ? 'bad' : ''}' style='margin-top:12px'>${ov.length ? `<b>${ov.length} giorni con più di ${PFMAX} persone in ferie</b><div class='mu'>${ov.slice(0, 10).map(([s, n]) => `${fd(s).slice(0, 5)} (${n})`).join(', ')}${ov.length > 10 ? ' …' : ''}</div>` : 'Nessuna sovrapposizione oltre il limite.'}</div>`;
}

function absForm(): string {
  const adm = Boolean(user?.isAdmin);
  const pr = pre || {};
  const TY: [RequestKind, string][] = adm
    ? [['ferie', 'Ferie'], ['permesso', 'Permesso'], ['indisp', 'Indisponibilità'], ['recup', 'Recupero']]
    : [['ferie', 'Ferie'], ['permesso', 'Permesso'], ['cambio', 'Cambio turno'], ['modo', 'Cambio modalità'], ['disp', 'Disponibilità'], ['straord', 'Ore in più'], ['recup', 'Recupero ore']];

  if (!TY.some((x) => x[0] === ft)) ft = TY[0][0];
  const one = ['cambio', 'modo', 'straord', 'recup'].includes(ft);
  const oth = (DIR.length ? DIR : P.map((p) => ({ id: p.id, idx: p.i, n: p.n, act: p.act, pt: p.pt, mo: p.mo })))
    .filter((p) => p.act && p.id !== user?.personId);

  const hint = {
    ferie: 'Le ferie si contano in giornate lavorative (escluse festività italiane e Pasquetta). Con Dalle/Alle ore chiedi solo una parte della giornata.',
    permesso: 'Un permesso copre un solo mese. Senza orari vale l’intera giornata (8 ore).',
    cambio: 'Indica l’intervallo orario da scambiare con il collega.',
    modo: 'Scambi con un collega la modalità (ufficio o smart working) di quel giorno.',
    disp: 'Il responsabile le valuterà prima di generare i turni. Senza orari vale per l’intera giornata.',
    indisp: 'Il collega non verrà assegnato in quei giorni.',
    recup: 'Il recupero scala le ore dal saldo della banca ore del collega.',
    straord: 'Segnala ore extra lavorate da accreditare in banca ore.',
    bo: '',
  }[ft];

  const maxAttachMsg = appMode === 'firebase' ? 'max 600 KB per Firestore' : 'max 5 MB';

  return `${ae ? `<div class='warn'>Stai modificando una registrazione: salvando, la precedente viene sostituita.</div>` : ''}<form class='f' data-f='ass'>${adm ? `<label>Collega<select class='in' name='p'>${P.filter((p) => p.act).map((p) => `<option value='${p.i}' ${p.i === pr.p ? 'selected' : ''}>${esc(p.n)}</option>`).join('')}</select></label>` : ''}<label>Tipo<select class='in' name='t'>${TY.map((x) => `<option value='${x[0]}' ${x[0] === ft ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label><label>${one ? 'Giorno' : 'Dal'}<input type='date' name='a' value='${pr.d1 || ''}' required></label>${one ? '' : `<label>Al<input type='date' name='b' value='${pr.d2 || pr.d1 || ''}'></label>`}${['ferie', 'permesso', 'disp', 'cambio'].includes(ft) ? `<label>Dalle ore<input type='time' name='oa' value='${pr.oa || ''}' ${ft === 'cambio' ? 'required' : ''}></label><label>Alle ore<input type='time' name='ob' value='${pr.ob || ''}' ${ft === 'cambio' ? 'required' : ''}></label>` : ''}${ft === 'cambio' || ft === 'modo' ? `<label>Scambia con<select class='in' name='q'>${oth.map((p) => `<option value='${esc(p.id)}'>${esc(p.n)}</option>`).join('')}</select></label>` : ''}${ft === 'permesso' ? `<label>Tipo di permesso<select class='in' name='tp'>${['ROL', 'Visita medica', 'Motivi familiari', 'Altro'].map((x) => `<option ${x === pr.tp ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Allegato (PDF o immagine, ${maxAttachMsg})<input type='file' name='f' accept='.pdf,image/*'></label>` : ''}${ft === 'disp' ? `<label>Indicazione<select class='in' name='k'><option value='no'>Non posso lavorare</option><option value='pref'>Preferisco non lavorare</option></select></label>` : ''}${ft === 'straord' || ft === 'recup' ? `<label>Ore<input type='number' name='h' min='1' max='8' value='${pr.h || 1}'></label>` : ''}<label>Note<input name='n' placeholder='facoltative' value='${esc(pr.n || '')}'></label><button class='pr'>${ae ? 'Salva modifiche' : adm ? 'Registra' : 'Invia richiesta'}</button>${ae ? `<button type='button' class='sm' data-act='aecancel'>Annulla modifica</button>` : ''}</form>${ferr ? `<div class='err' style='margin:-6px 0 10px'>${esc(ferr)}</div>` : ''}${pferr ? `<div class='mu' style='margin:-6px 0 10px'>${esc(pferr)}</div>` : ''}${hint ? `<p class='mu'>${hint}</p>` : ''}`;
}

function admBtns(r: WorkRequest): string {
  const canDel = ['ferie', 'permesso', 'recup', 'straord', 'indisp'].includes(r.kind);
  const canEdit = r.status === 'approvata' && ['ferie', 'permesso', 'recup'].includes(r.kind);
  if (!user?.isAdmin || !canDel) return '';
  if (adelc === r.id) {
    return `<div style='flex:1 1 100%'><span class='mu'>Eliminare questa registrazione? Saldi e calendario vengono ripristinati.</span> <button class='sm no' data-adelok='${esc(r.id)}'>Conferma eliminazione</button><button class='sm' data-adelno='1'>Annulla</button></div>`;
  }
  return `<div>${canEdit ? `<button class='sm' data-aed='${esc(r.id)}'>Modifica</button>` : ''}<button class='sm no' data-adel='${esc(r.id)}'>Elimina</button></div>`;
}

function attHtml(r: WorkRequest): string {
  if (!r.attachmentName) return '';
  const url = r.attachmentUrl || (r.attachmentId ? ATT_URL_CACHE[r.attachmentId] : '');
  const kb = Math.max(1, Math.round((r.attachmentSize || 0) / 1024));
  return `<div class="mu" style="margin-top:4px">Allegato: ${esc(r.attachmentName)} · ${kb} KB ${r.attachmentId && !url ? `<button type="button" class="sm" data-attopen="${esc(r.attachmentId)}">Carica anteprima</button>` : ''}</div>${url && r.attachmentType.startsWith('image/') ? `<img src="${url}" alt="Anteprima di ${esc(r.attachmentName)}" style="max-width:170px;max-height:120px;border-radius:6px;margin-top:6px;border:1px solid var(--ln)">` : url && r.attachmentType === 'application/pdf' ? `<div style="margin-top:4px"><a class="sm" href="${url}" download="${esc(r.attachmentName)}">Scarica PDF</a></div>` : ''}`;
}

function vAss(): string {
  const adm = Boolean(user?.isAdmin);
  if (!adm && !P.length) {
    return `<div class='warn bad'>Nessuna scheda collega associata all’email <b>${esc(user?.e)}</b>. Chiedi al responsabile di aggiungerla in Anagrafica.</div>`;
  }
  let h = '';
  if (adm) {
    h += `<nav>${[['req', 'Richieste e assenze'], ['piano', 'Piano ferie']].map((x) => `<button data-at='${x[0]}' class='${x[0] === atab ? 'on' : ''}'>${x[1]}${x[0] === 'req' && npend() ? ` (${npend()})` : ''}</button>`).join('')}</nav>`;
  }
  if (adm && atab === 'piano') return h + pfHeat();

  const feed = [...reqs]
    .reverse()
    .sort((a, b) => (/^attesa/.test(a.status) ? 0 : 1) - (/^attesa/.test(b.status) ? 0 : 1));

  return (
    h +
    absForm() +
    `<h2>${adm ? 'Richieste e assenze' : 'Le mie richieste'}</h2>` +
    (feed
      .map((r) => {
        const act = pend(r);
        const lab = r.status === 'attesa collega' ? 'Accetta' : 'Approva';
        return `<div class='rq'><div><b>${esc(r.authorName || personNameById(r.personId, r.p))}</b> · ${esc(rdesc(r))}${r.note ? `<div class='mu'>${esc(r.note)}</div>` : ''}${attHtml(r)}</div><span class='bd ${BD[r.status][1]}'>${BD[r.status][0]}</span>${act ? `<div><button class='sm ok' data-ok='1' data-id='${esc(r.id)}'>${lab}</button><button class='sm no' data-ok='0' data-id='${esc(r.id)}'>Rifiuta</button></div>` : ''}${admBtns(r)}</div>`;
      })
      .join('') || `<p class='mu'>Nessuna richiesta.</p>`)
  );
}

// ---------- Colleague Calendar & Profile ----------

function calPanel(pIdx: number): string {
  if (cdSel === null) return '';
  const c = R[cdSel]?.[pIdx] || '—';
  return `<div class='card calp' style='margin-bottom:12px'><h3>${DL[dowOf(Y, M, cdSel)]} ${cdSel} ${MNF[M].toLowerCase()} ${Y}</h3><div style='display:flex;gap:12px;flex-wrap:wrap;align-items:center'><div class='c ${clsOf(c)}' style='min-width:150px'>${cellHtml(c)}</div><div class='bar' style='margin:0'>${H[c] ? `<button class='sm' data-cr='cambio'>Cambio turno</button>` : ''}<button class='sm' data-cr='permesso'>Permesso</button><button class='sm' data-cr='ferie'>Ferie</button><button class='sm' data-cr='disp'>Non posso lavorare</button><button class='sm' data-cr='x'>Chiudi</button></div></div></div>`;
}

function goReq(t: string): void {
  if (t === 'x' || cdSel === null) {
    cdSel = null;
    return;
  }
  const d = cdSel;
  const iso = isoYMD(Y, M, d);
  const pIdx = user?.i ?? 0;
  const c = R[d]?.[pIdx] || '—';
  const z = (s: string) => s.replace(/^(\d):/, '0$1:');
  pre = { d1: iso, d2: iso };
  if (t === 'cambio' && TM[c]) {
    pre.oa = z(TM[c][0].split('–')[0]);
    pre.ob = z(TM[c][TM[c].length - 1].split('–')[1]);
  }
  ft = t as RequestKind;
  page = 'ass';
  cdSel = null;
}

function agendaHtml(pIdx: number): string {
  let a = '';
  for (let d = 1; d <= ND; d++) {
    a += `<div class='ag ${d === TODAY ? 'td' : ''}${d === cdSel ? ' sel' : ''}' data-cd='${d}' role='button' tabindex='0'><div class='agd'><b>${d}</b><span>${DN[dowOf(Y, M, d)]}</span></div>${cell(d, pIdx)}</div>`;
  }
  return `<div class='agenda only-m'>${a}</div>`;
}

function vCal(): string {
  const p = P[user?.i ?? -1];
  if (!p) {
    return `<div class='warn bad'>Nessuna scheda collega associata all’email <b>${esc(user?.e)}</b>. Contatta il responsabile per farti aggiungere in anagrafica.${user?.uid ? `<div class='mu' style='margin-top:6px'>UID Firebase: <code>${esc(user.uid)}</code></div>` : ''}</div>`;
  }
  const isPublished = Boolean(PUBM[curMK] || MS[curMK]?.pub);
  const balances = `<div class='cards'><div class='card'><h3>Ferie residue</h3><div class='big'>${p.fer} h</div></div><div class='card'><h3>Permessi residui</h3><div class='big'>${p.per} h</div></div></div>`;

  if (!isPublished) {
    return `${balances}<div class='warn'><b>Turni non ancora pubblicati.</b> I turni di ${MNF[M].toLowerCase()} ${Y} saranno visibili qui non appena il responsabile li pubblicherà. Puoi comunque inviare richieste di ferie o permessi dalla sezione «Assenze e richieste».</div><div class='bar'><button class='pr' data-go='ass'>Apri assenze e richieste</button></div>`;
  }

  const off = (dowOf(Y, M, 1) + 6) % 7;
  const S = computeStats(Y, M, R, P)[p.i];
  const c0 = R[TODAY]?.[p.i] || '—';

  let h = `<div class='cards'><div class='card'><h3>${isNow() ? 'Oggi' : 'Giorno'}, ${TODAY} ${MNF[M].toLowerCase()}</h3><div class='c ${clsOf(c0)}'>${cellHtml(c0)}</div></div><div class='card'><h3>Ore in turno</h3><div class='big'>${S.o} h</div><div class='mu'>${S.cnt} turni: ${S.sa} sabati e ${S.su} domeniche</div></div><div class='card'><h3>Ferie residue</h3><div class='big'>${p.fer} h</div></div><div class='card'><h3>Permessi residui</h3><div class='big'>${p.per} h</div></div></div>${calPanel(p.i)}<p class='mu'>Tocca un giorno per chiedere un cambio turno, un permesso o le ferie.</p><div class='cal only-d'>${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map((x) => `<div class='h'>${x}</div>`).join('')}${'<div></div>'.repeat(off)}`;
  for (let d = 1; d <= ND; d++) {
    h += `<div class='day ${d === TODAY ? 'td' : ''}${d === cdSel ? ' sel' : ''}' data-cd='${d}' tabindex='0' role='button' aria-label='${d} ${MNF[M].toLowerCase()}'><i>${d}</i>${cell(d, p.i)}</div>`;
  }
  return `${h}</div>${agendaHtml(p.i)}`;
}

function vProf(): string {
  const p = P[user?.i ?? -1];
  if (!p) {
    return `<div class='warn bad'>Nessuna scheda collega associata all’email <b>${esc(user?.e)}</b>. Contatta il responsabile.${user?.uid ? `<div class='mu' style='margin-top:6px'>UID Firebase: <code>${esc(user.uid)}</code></div>` : ''}</div>`;
  }
  const d = p.d;
  const v = (k: keyof PersonDetails) => esc(d[k] || '');
  const inp = (k: keyof PersonDetails, l: string, t = 'text') =>
    `<label>${l}<input name='${k}' type='${t}' value='${v(k)}'></label>`;
  const ro = (l: string, s: string) => `<div><div class='mu'>${l}</div><b>${s ? esc(s) : '—'}</b></div>`;
  return `<div class='card' style='margin-bottom:14px'><h3>Dati anagrafici e contrattuali</h3><div class='cards' style='margin:0'>${ro('Nome e cognome', `${p.nome} ${p.cognome}`)}${ro('Matricola', d.mat)}${ro('Codice fiscale', d.cf)}${ro('Data di nascita', d.nasc ? fd(d.nasc) : '')}${ro('Qualifica', d.qual)}${ro('Contratto', d.ctr)}${ro('Data di assunzione', d.ass ? fd(d.ass) : '')}${ro('Reparto', d.rep)}${ro('Ore settimanali', `${p.cap} h`)}</div><p class='mu'>Per correggere questi dati rivolgiti al responsabile.</p>${user?.uid ? `<div class='mu' style='margin-top:8px'>Account Firebase: <b>${esc(user.e)}</b> · UID: <code>${esc(user.uid)}</code></div>` : ''}</div><h2>I tuoi contatti</h2><form class='f' data-f='prof'>${inp('cell', 'Cellulare', 'tel')}${inp('tel', 'Telefono fisso o interno', 'tel')}${inp('emailP', 'Email personale', 'email')}${inp('via', 'Indirizzo di residenza')}${inp('cp', 'CAP')}${inp('citta', 'Città')}${inp('prov', 'Provincia')}${inp('emNome', 'Contatto di emergenza')}${inp('emRel', 'Parentela')}${inp('emTel', 'Telefono di emergenza', 'tel')}<button class='pr'>Salva i contatti</button></form>`;
}

// ---------- Saldi, Report, Analytics ----------

function annualBalances(): { sal: number }[] {
  const rs = P.map(() => ({ sal: 0 }));
  const prevY = Y;
  const prevM = M;
  for (let m = 0; m < 12; m++) {
    const mk = monthKeyOf(prevY, m);
    const st = MS[mk];
    if (!st || !st.gd) continue;
    useMonth(prevY, m);
    const S = computeStats(prevY, m, R, P);
    const D = workingHoursInMonth(prevY, m);
    P.forEach((p, i) => {
      if (p.pt) return;
      rs[i].sal += S[i].tot - D;
    });
  }
  useMonth(prevY, prevM);
  return rs;
}

function vSaldi(): string {
  const adm = Boolean(user?.isAdmin);
  if (!adm && !P.length) return `<div class='warn bad'>Scheda collega non trovata.</div>`;
  const A = annualBalances();
  const S = computeStats(Y, M, R, P);
  const f = (n: number) => `${n > 0 ? '+' : ''}${n}`;
  const rows = (adm ? P : [P[user!.i]]).filter((p) => p && p.act);
  const rc = (idx: number) => {
    let n = 0;
    for (let d = 1; d <= ND; d++) if (R[d]?.[idx] === 'REC') n++;
    return n;
  };
  return `${adm ? '' : `<div class='bar'><button class='pr' data-new='recup'>Richiedi recupero ore</button><button class='sm' data-new='straord'>Segnala ore in più</button></div>`}<div class='tw'><table><thead><tr><th>Collega</th><th>Ferie spettanti</th><th>Godute</th><th>Residue</th><th>Permessi residui</th><th>Saldo ore iniziale</th><th>Differenza dei mesi (${Y})</th><th>Rettifiche</th><th>Saldo ore</th><th>Recuperi maturati / fruiti (${MNF[M]})</th>${adm ? '<th></th>' : ''}</tr></thead><tbody>${rows.map((p) => { const a = A[p.i] || { sal: 0 }; const g = Math.max(0, p.fm - p.fer); const pt = p.pt; const x = (v: string) => (pt ? '—' : v); return `<tr><td><b>${esc(p.n)}</b></td><td>${p.fm} h</td><td>${g} h</td><td>${p.fer} h</td><td>${p.per} h</td><td>${x(`${f(p.s0)} h`)}</td><td>${x(`${f(a.sal)} h`)}</td><td>${x(`${f(p.bo)} h`)}</td><td><b>${x(`${f(p.s0 + a.sal + p.bo)} h`)}</b></td><td>${S[p.i].sa + S[p.i].su} / ${rc(p.i)}</td>${adm ? `<td><button class='sm' data-ed='${p.i}'>Modifica</button></td>` : ''}</tr>`; }).join('')}</tbody></table></div><p class='mu'>Il saldo ore somma il saldo iniziale, le differenze dei mesi generati nell’anno ${Y} e le rettifiche approvate.</p>`;
}

function vRep(): string {
  if (!P.length) return emptySeedBanner();
  const S = computeStats(Y, M, R, P);
  const D = workingHoursInMonth(Y, M);
  const mo = MNF[M];
  const mStart = isoYMD(Y, M, 1);
  const mEnd = isoYMD(Y, M, ND);

  const ex = P.map((p, i) => {
    let fe = 0;
    let pe = 0;
    let rc = 0;
    let uf = 0;
    let sm = 0;
    reqs
      .filter((r) => r.status === 'approvata' && r.personId === p.id && r.endDate >= mStart && r.startDate <= mEnd)
      .forEach((r) => {
        const d1 = r.startDate < mStart ? 1 : Number(r.startDate.slice(8, 10));
        const d2 = r.endDate > mEnd ? ND : Number(r.endDate.slice(8, 10));
        for (let d = d1; d <= d2; d++) {
          if (isItalianHoliday(Y, M, d)) continue;
          if (r.kind === 'ferie' && !wkendOf(Y, M, d)) fe += r.hours;
          else if (r.kind === 'permesso') pe += r.hours;
        }
      });
    for (let d = 1; d <= ND; d++) {
      if (R[d]?.[i] === 'REC') rc++;
      if (mdOf(d, i) === 'U') uf++;
      if (mdOf(d, i) === 'S') sm++;
    }
    return { fe, pe, rc, uf, sm };
  });

  const tot = (k: 'cnt' | 'sa' | 'su' | 'o') => S.reduce((a, x) => a + x[k], 0);
  const W = gd ? checkMonth({ y: Y, m0: M, gd, R, MOD, people: P, requests: reqs, nomod, MR, FB }) : [];
  const monthReqs = reqs.filter((r) => r.monthKey === curMK || (r.startDate <= mEnd && r.endDate >= mStart));

  return `<div class='bar noprint'><button class='pr' data-act='print'>Stampa riepilogo</button><span class='mu'>Se la stampa non si apre, usa Ctrl+P (Cmd+P su Mac).</span></div>
  <h2>Riepilogo di ${mo} ${Y}</h2><p class='mu'>Giorni lavorativi: ${D / 8} · Ore dovute per un full-time: ${D} h · Avvisi di pianificazione: ${gd ? W.length : 'turni non ancora generati'}</p>
  <div class='tw'><table><thead><tr><th>Collega</th><th>Contratto</th><th>Turni</th><th>Sabati</th><th>Domeniche</th><th>Giorni in ufficio</th><th>Giorni in smart</th><th>Ore in turno</th><th>Ferie (h)</th><th>Permessi (h)</th><th>Recuperi (gg)</th><th>Diff. su ${D} h</th></tr></thead><tbody>${P.filter((p) => p.act).map((p) => { const i = p.i; return `<tr><td><b>${esc(p.n)}</b></td><td>${p.pt ? 'Part-time' : 'Full-time'} · ${p.cap} h</td><td>${S[i].cnt}</td><td>${S[i].sa}</td><td>${S[i].su}</td><td>${ex[i].uf}</td><td>${ex[i].sm}</td><td>${S[i].o}</td><td>${ex[i].fe}</td><td>${ex[i].pe}</td><td>${ex[i].rc}</td><td>${p.pt ? '—' : `${S[i].tot - D > 0 ? '+' : ''}${S[i].tot - D} h`}</td></tr>`; }).join('')}<tr><td><b>Totale</b></td><td></td><td><b>${tot('cnt')}</b></td><td><b>${tot('sa')}</b></td><td><b>${tot('su')}</b></td><td><b>${ex.reduce((n, x) => n + x.uf, 0)}</b></td><td><b>${ex.reduce((n, x) => n + x.sm, 0)}</b></td><td><b>${tot('o')}</b></td><td colspan='4'></td></tr></tbody></table></div>
  <h2>Richieste del mese</h2>${monthReqs.map((r) => `<div class='rq'><div><b>${esc(r.authorName)}</b> · ${esc(rdesc(r))}</div><span class='bd ${BD[r.status][1]}'>${BD[r.status][0]}</span></div>`).join('') || `<p class='mu'>Nessuna richiesta nel mese.</p>`}`;
}

function hbar(rows: { l: string; p: { v: number; c: string; t: string }[] }[], fmt?: (r: { l: string; p: { v: number; c: string; t: string }[] }, t: number) => string): string {
  const mx = Math.max(1, ...rows.map((r) => r.p.reduce((n, x) => n + x.v, 0)));
  return `<div>${rows.map((r) => { const t = r.p.reduce((n, x) => n + x.v, 0); return `<div class='hr'><div class='hl' title='${esc(r.l)}'>${esc(r.l)}</div><div class='ht'>${r.p.map((x) => (x.v ? `<span class='hs' style='width:${(x.v / mx) * 100}%;--c:${x.c}' title='${esc(x.t)}: ${x.v}'></span>` : '')).join('')}</div><div class='hv'>${fmt ? fmt(r, t) : t}</div></div>`; }).join('')}</div>`;
}

const lgd = (a: [string, string][]) =>
  `<div class='lg2'>${a.map(([t, c]) => `<span><i style='--c:${c}'></i>${t}</span>`).join('')}</div>`;

function analyt() {
  const prevY = Y;
  const prevM = M;
  const out: {
    m: number;
    per: { fer: number; pe: number; ind: number; rec: number; uf: number; sm: number; sa: number; su: number; o: number; ex: number }[];
    gap: number;
    worst: { d: number; g: number };
    wd: number;
  }[] = [];

  for (let m = 0; m < 12; m++) {
    const mk = monthKeyOf(prevY, m);
    if (!MS[mk] || !MS[mk].gd) continue;
    useMonth(prevY, m);
    const S = computeStats(prevY, m, R, P);
    let gap = 0;
    let worst = { d: 0, g: 0 };
    for (let d = 1; d <= ND; d++) {
      const cc = covDay(prevY, m, d, R, P, FB);
      const g = cc.act.reduce((n, x, k) => n + (x < cc.exp[k] ? 1 : 0), 0);
      gap += g;
      if (g > worst.g) worst = { d, g };
    }
    const per = P.map((p, i) => {
      let fer = 0;
      let pe = 0;
      let ind = 0;
      let rec = 0;
      let uf = 0;
      let sm = 0;
      for (let d = 1; d <= ND; d++) {
        const x = R[d]?.[i];
        if (mdOf(d, i) === 'U') uf++;
        else if (mdOf(d, i) === 'S') sm++;
        if (x === 'FER') fer++;
        else if (x === 'PER') pe++;
        else if (x === 'IND') ind++;
        else if (x === 'REC') rec++;
      }
      const ex = reqs
        .filter((r) => r.kind === 'straord' && r.status === 'approvata' && r.monthKey === mk && r.personId === p.id)
        .reduce((n, r) => n + r.hours, 0);
      return { fer, pe, ind, rec, uf, sm, sa: S[i].sa, su: S[i].su, o: S[i].o, ex };
    });
    out.push({ m, per, gap, worst, wd: workingHoursInMonth(prevY, m) / 8 });
  }

  useMonth(prevY, prevM);
  return out;
}

function vAnal(): string {
  const A = analyt();
  if (!A.length) {
    return `${emptySeedBanner()}<div class='warn bad'><b>Nessun mese generato nel ${Y}.</b> Il cruscotto si compila dopo la generazione dei turni.</div>`;
  }
  const act = P.filter((p) => p.act);
  if (!act.length) return emptySeedBanner();
  const sel = A.find((x) => x.m === M) || A[A.length - 1];
  const mo = MNF[sel.m];
  const m3 = mo.slice(0, 3).toLowerCase();
  const ass = (p: Person) => sel.per[p.i].fer + sel.per[p.i].pe + sel.per[p.i].ind;
  const totA = act.reduce((n, p) => n + ass(p), 0);
  const rate = Math.round((1000 * totA) / Math.max(1, act.length * sel.wd)) / 10;
  const cum = (p: Person) => ({
    sa: A.reduce((n, x) => n + x.per[p.i].sa, 0),
    su: A.reduce((n, x) => n + x.per[p.i].su, 0),
    ex: A.reduce((n, x) => n + x.per[p.i].ex, 0),
  });
  const ftList = act.filter((p) => !p.pt).sort((a, b) => cum(b).sa + cum(b).su - cum(a).sa - cum(a).su);
  const spread = ftList.length
    ? cum(ftList[0]).sa + cum(ftList[0]).su - cum(ftList[ftList.length - 1]).sa - cum(ftList[ftList.length - 1]).su
    : 0;
  const sum = (k: 'o' | 'fer' | 'pe' | 'ind' | 'sa' | 'su', x: typeof sel) =>
    act.reduce((n, p) => n + x.per[p.i][k], 0);
  const tot = (x: typeof sel) => ({
    o: sum('o', x),
    a: sum('fer', x) + sum('pe', x) + sum('ind', x),
    w: sum('sa', x) + sum('su', x),
    g: x.gap / 2,
  });
  const top = act.slice().sort((a, b) => ass(b) - ass(a))[0];
  const T = A.map(tot);
  const exT = act.reduce((n, p) => n + cum(p).ex, 0);
  const obs: string[] = [];
  if (ftList.length) {
    obs.push(`<b>Weekend (${Y}):</b> ${esc(ftList[0].n)} ne ha lavorati di più (${cum(ftList[0]).sa + cum(ftList[0]).su}), ${esc(ftList[ftList.length - 1].n)} di meno (${cum(ftList[ftList.length - 1]).sa + cum(ftList[ftList.length - 1]).su}), a tempo pieno. Scarto: ${spread}${spread > 2 ? ': valutare un riequilibrio' : ''}.`);
  }
  obs.push(`<b>Assenze di ${mo.toLowerCase()}:</b> ${totA} giornate in totale (${rate}% dei giorni lavorabili)${top && ass(top) ? `; il valore più alto è di ${esc(top.n)} (${ass(top)} gg)` : ''}.`);
  obs.push(`<b>Copertura:</b> ${sel.gap / 2} ore di servizio sotto il fabbisogno${sel.worst.d ? `; giorno più critico: ${sel.worst.d} ${m3} (${sel.worst.g / 2} h)` : ''}.`);
  if (A.length > 1) {
    obs.push(`<b>Andamento:</b> da ${MNF[A[A.length - 2].m].toLowerCase()} a ${MNF[A[A.length - 1].m].toLowerCase()} le giornate di assenza passano da ${T[T.length - 2].a} a ${T[T.length - 1].a} e le ore scoperte da ${T[T.length - 2].g} a ${T[T.length - 1].g}.`);
  }

  const card = (t: string, b: string, n?: string) =>
    `<div class='card'><h3>${t}</h3>${b}${n ? `<p class='mu' style='margin:8px 0 0'>${n}</p>` : ''}</div>`;

  return `<div class='cards'><div class='card'><h3>Tasso di assenza, ${mo.toLowerCase()}</h3><div class='big'>${rate}%</div><div class='mu'>${totA} giornate</div></div><div class='card'><h3>Ore in turno</h3><div class='big'>${tot(sel).o} h</div></div><div class='card'><h3>Turni nel fine settimana</h3><div class='big'>${tot(sel).w}</div></div><div class='card'><h3>Ore di servizio scoperte</h3><div class='big'>${tot(sel).g} h</div></div></div>
  <ul class='ins'>${obs.map((o) => `<li>${o}</li>`).join('')}</ul>
  <div class='cards' style='grid-template-columns:repeat(auto-fit,minmax(320px,1fr))'>
  ${card(`Assenze di ${mo.toLowerCase()} (giornate)`, lgd([['Ferie', 'var(--fe)'], ['Permessi', 'var(--s)'], ['Indisponibilità', 'var(--r)']]) + hbar(act.map((p) => ({ l: p.n, p: [{ v: sel.per[p.i].fer, c: 'var(--fe)', t: 'Ferie' }, { v: sel.per[p.i].pe, c: 'var(--s)', t: 'Permessi' }, { v: sel.per[p.i].ind, c: 'var(--r)', t: 'Indisponibilità' }] })), (_r, t) => `${t} gg`), 'I giorni di recupero non sono contati come assenze.')}
  ${card(`Equità dei weekend (${A.map((x) => MNF[x.m].slice(0, 3)).join(' + ')})`, lgd([['Sabati', 'var(--lb)'], ['Domeniche', 'var(--d)']]) + hbar(act.map((p) => ({ l: `${p.n}${p.pt ? ' (PT)' : ''}`, p: [{ v: cum(p).sa, c: 'var(--lb)', t: 'Sabati' }, { v: cum(p).su, c: 'var(--d)', t: 'Domeniche' }] })), (r) => `${r.p[0].v} + ${r.p[1].v}`), `Scarto tra chi lavora di più e di meno nel fine settimana (tempo pieno): <b>${spread}</b>.`)}
  ${card(`Ufficio e smart working (${mo})`, lgd([['Ufficio', 'var(--ac)'], ['Smart working', 'var(--r)']]) + hbar(act.map((p) => ({ l: p.n, p: [{ v: sel.per[p.i].uf, c: 'var(--ac)', t: 'Ufficio' }, { v: sel.per[p.i].sm, c: 'var(--r)', t: 'Smart working' }] })), (r) => `${r.p[0].v} uff. + ${r.p[1].v} smart`), 'Giorni lavorati nel mese per modalità.')}
  ${card('Ore in più approvate', exT ? hbar(act.map((p) => ({ l: p.n, p: [{ v: cum(p).ex, c: 'var(--f)', t: 'Ore in più' }] })), (_r, t) => `${t} h`) : '<p class="mu">Nessuna ora in più approvata finora.</p>')}
  ${card(`Andamento ${Y}: ore in turno`, hbar(A.map((x, k) => ({ l: MNF[x.m], p: [{ v: T[k].o, c: 'var(--f)', t: 'Ore in turno' }] })), (_r, t) => `${t} h`))}
  ${card(`Andamento ${Y}: giornate di assenza`, hbar(A.map((x, k) => ({ l: MNF[x.m], p: [{ v: T[k].a, c: 'var(--fe)', t: 'Assenze' }] })), (_r, t) => `${t} gg`))}
  </div>`;
}

// ---------- Staff & Clients ----------

function editForm2(): string {
  if (ed === null) return '';
  const p = P[ed];
  if (!p) return '';
  const d = p.d;
  const v = (k: keyof PersonDetails) => esc(d[k] || '');
  const inp = (k: keyof PersonDetails, l: string, t = 'text') =>
    `<label>${l}<input name='${k}' type='${t}' value='${v(k)}'></label>`;
  const sec = (t: string, b: string) => `<fieldset class='fs'><legend>${t}</legend>${b}</fieldset>`;
  const ct = ['', 'Tempo indeterminato', 'Tempo determinato', 'Apprendistato', 'Altro']
    .map((o) => `<option value='${o}' ${o === d.ctr ? 'selected' : ''}>${o || 'Non indicato'}</option>`)
    .join('');

  return `<form class='f' data-f='staff' style='flex-direction:column;align-items:stretch'><b>Scheda anagrafica: ${esc(p.n)}</b>
  ${sec('Dati personali', `<label>Nome<input name='nome' value='${esc(p.nome)}' required></label><label>Cognome<input name='cognome' value='${esc(p.cognome)}'></label>${inp('cf', 'Codice fiscale')}${inp('nasc', 'Data di nascita', 'date')}${inp('luogoN', 'Luogo di nascita')}`)}
  ${sec('Contatti', `${inp('cell', 'Cellulare', 'tel')}${inp('tel', 'Telefono fisso o interno', 'tel')}${inp('emailP', 'Email personale', 'email')}<label>Email aziendale (per l’accesso)<input name='e' type='email' value='${esc(p.email)}' required></label>`)}
  ${sec('Residenza', `${inp('via', 'Indirizzo')}${inp('cp', 'CAP')}${inp('citta', 'Città')}${inp('prov', 'Provincia')}`)}
  ${sec('Contatto di emergenza', `${inp('emNome', 'Nome e cognome')}${inp('emRel', 'Parentela')}${inp('emTel', 'Telefono', 'tel')}`)}
  ${sec('Rapporto di lavoro', `${inp('mat', 'Matricola')}${inp('ass', 'Data di assunzione', 'date')}<label>Tipo di contratto<select class='in' name='ctr'>${ct}</select></label>${inp('scad', 'Fine contratto', 'date')}${inp('qual', 'Qualifica')}${inp('liv', 'Livello CCNL')}${inp('sede', 'Sede')}${inp('rep', 'Reparto o servizio')}`)}
  ${sec('Turni, ore e saldi', `<label>Orario<select class='in' name='pt'><option value='0' ${p.pt ? '' : 'selected'}>Full-time</option><option value='1' ${p.pt ? 'selected' : ''}>Part-time verticale</option></select></label><label>Modalità consentite<select class='in' name='mo'>${[['both', 'Ufficio e smart working'], ['office', 'Solo ufficio'], ['smart', 'Solo smart working']].map(([val, l]) => `<option value='${val}' ${val === (p.mo || 'both') ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>Ore a settimana<input type='number' name='cap' min='4' max='48' value='${p.cap}'></label><label>Ferie residue (h)<input type='number' name='fer' min='0' value='${p.fer}'></label><label>Permessi residui (h)<input type='number' name='per' min='0' value='${p.per}'></label><label>Monte ferie annuo (h)<input type='number' name='fm' min='0' value='${p.fm}'></label><label>Monte permessi annuo (h)<input type='number' name='pm' min='0' value='${p.pm}'></label><label>Saldo ore iniziale (h)<input type='number' step='0.5' name='s0' value='${p.s0}'></label><div style='width:100%'><div class='mu' style='margin-bottom:4px'>Giorni in cui può lavorare</div>${[1, 2, 3, 4, 5, 6, 0].map((x) => `<label style='display:inline-flex;flex-direction:row;align-items:center;gap:4px;margin-right:12px;color:var(--ink)'><input type='checkbox' style='width:auto;padding:0' name='d${x}' ${p.days.includes(x) ? 'checked' : ''}>${DN[x]}</label>`).join('')}</div>`)}
  ${sec('Accesso e note', `<label>Password iniziale Firebase (facoltativa)<input type='password' name='fbpw' minlength='6' autocomplete='new-password' placeholder='Min. 6 car. per creare subito l’account'></label><label style='flex:1;min-width:240px'>Note interne<input name='note' value='${v('note')}'></label>`)}
  <div><button class='pr'>Salva</button> <button type='button' class='sm' data-act='cancel'>Annulla</button></div></form>`;
}

function adminBoxHtml(): string {
  const extraAdmins = ADMINS.filter((a) => a.email !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase());
  return `<div class='card' style='margin-top:20px'>
    <div class='bar' style='margin:0 0 10px'><h3 style='margin:0'>Amministratori (Responsabili)</h3><span class='bd ok'>Firebase attivo</span></div>
    <p class='mu' style='margin:0 0 12px'>Gli utenti elencati qui accedono all’app con ruolo <b>Responsabile (ADMIN)</b> su dati reali Firebase.</p>
    <div class='tw' style='margin-bottom:14px'><table><thead><tr><th>Email</th><th>Ruolo</th><th>UID Firebase</th><th></th></tr></thead><tbody>
      <tr><td><b>${esc(BOOTSTRAP_ADMIN_EMAIL)}</b></td><td><span class='bd ok'>Admin principale</span></td><td><code>bootstrap</code></td><td><span class='mu'>Predefinito</span></td></tr>
      ${extraAdmins.map((a) => `<tr><td><b>${esc(a.email)}</b></td><td><span class='bd ok'>Responsabile (Admin)</span></td><td><code>${esc(a.uid)}</code></td><td>${a.uid === user?.uid ? `<span class='mu'>Tu (sessione attiva)</span>` : `<button type='button' class='sm no' data-deladm='${esc(a.uid)}'>Rimuovi Admin</button>`}</td></tr>`).join('')}
    </tbody></table></div>
    ${staffAdminErr ? `<div class='err' style='margin-bottom:10px'>${esc(staffAdminErr)}</div>` : ''}
    ${staffAdminMsg ? `<div class='auth-note ok'>${esc(staffAdminMsg)}</div>` : ''}
    <form class='f' data-f='newadmin' style='margin-bottom:0'>
      <div style='width:100%'><b>Crea nuovo utente ADMIN (Responsabile)</b></div>
      <label>Nome e cognome<input name='name' required placeholder='es. Mario Rossi'></label>
      <label>Email reale<input type='email' name='e' required placeholder='responsabile@tuaazienda.it'></label>
      <label>Password iniziale (min. 6 car.)<input type='password' name='pw' minlength='6' autocomplete='new-password' required placeholder='••••••••'></label>
      <button class='pr' ${authBusy ? 'disabled' : ''}>${authBusy ? 'Creazione…' : 'Crea utente Admin'}</button>
    </form>
  </div>`;
}

function vStaff(): string {
  const dt = (s: string) => (s ? fd(s) : '—');
  const x = (s: string) => (s ? esc(s) : '—');
  return `${emptySeedBanner()}${editForm2()}<div class="bar"><button class="pr" data-act="add">Aggiungi collega</button></div><div class='tw'><table><thead><tr><th>Collega</th><th>Matricola</th><th>Cellulare</th><th>Tel./interno</th><th>Email aziendale</th><th>Contratto</th><th>Qualifica</th><th>Assunzione</th><th>Emergenza</th><th></th></tr></thead><tbody>${P.map((p, i) => `<tr><td><b>${esc(`${p.nome} ${p.cognome}`)}</b>${p.act ? '' : ' <span class="bd er">Non attivo</span>'}</td><td>${x(p.d.mat)}</td><td>${x(p.d.cell)}</td><td>${x(p.d.tel)}</td><td>${esc(p.email)}</td><td>${x(p.d.ctr)} · ${p.pt ? 'Part-time' : 'Full-time'} ${p.cap} h${p.mo && p.mo !== 'both' ? ` · ${p.mo === 'office' ? 'solo ufficio' : 'solo smart working'}` : ''}</td><td>${x(p.d.qual)}${p.d.liv ? ` · ${esc(p.d.liv)}` : ''}</td><td>${dt(p.d.ass)}</td><td>${p.d.emNome ? esc(p.d.emNome) + (p.d.emTel ? ` · ${esc(p.d.emTel)}` : '') : '—'}</td><td><button class='sm' data-edit='${i}'>Scheda</button><button class='sm' data-tog='${i}'>${p.act ? 'Disattiva' : 'Riattiva'}</button></td></tr>`).join('') || `<tr><td colspan='10' class='mu'>Nessun collega inserito.</td></tr>`}</tbody></table></div><p class="mu">L’email aziendale collega l’accesso Firebase del dipendente alla sua scheda personale.</p>${adminBoxHtml()}`;
}

const bdS = (s: string) => (s === 'Attivo' ? 'ok' : s === 'Prospect' ? 'wa' : 'er');
const dtl = (s?: string): number | null =>
  s ? Math.ceil((new Date(`${s}T12:00:00`).getTime() - Date.now()) / 864e5) : null;

const CTL: Record<string, string> = {
  contr: 'Numero contratto', ctipo: 'Tipologia', cstato: 'Stato del contratto', cogg: 'Oggetto e servizi inclusi',
  cstip: 'Data di stipula', ci: 'Decorrenza', cfn: 'Scadenza', cdur: 'Durata (mesi)', rinn: 'Rinnovo',
  cprea: 'Preavviso di disdetta (giorni)', cdisd: 'Termine ultimo per la disdetta', cimp: 'Corrispettivo (€)',
  cfatt: 'Fatturazione', cpag: 'Modalità di pagamento', cterm: 'Termini di pagamento (giorni)', cpen: 'Penali',
  sla: 'Livello di servizio (SLA)', ckpi: 'Indicatori (KPI)', orari: 'Orari di servizio', cvol: 'Volumi e capacità',
  csede: 'Sede di esecuzione', cmod: 'Modalità di lavoro (ufficio e smart working)', crefc: 'Referente contrattuale del cliente',
  ref: 'Referente interno', cclau: 'Clausole particolari', cnote: 'Note sul contratto',
};
const CTKEYS = Object.keys(CTL) as (keyof ClientRecord)[];
const CKEYS: (keyof ClientRecord)[] = [
  'rs', 'nc', 'piva', 'cfs', 'sdi', 'pec', 'sett', 'tipo', 'stato',
  'via', 'cp', 'citta', 'prov', 'naz', 'tel', 'email', 'web', 'note',
];

function pdfCard(c: ClientRecord): string {
  const url = c.pdfUrl || (c.pdfAttachmentId ? ATT_URL_CACHE[c.pdfAttachmentId] : '');
  const sz = c.pdfSize ? (c.pdfSize > 1e6 ? `${(c.pdfSize / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(c.pdfSize / 1024))} KB`) : '';
  const maxPdf = appMode === 'firebase' ? 'max 600 KB per Firestore' : 'max 10 MB';
  return `<div style='margin-top:16px;padding-top:12px;border-top:1px solid var(--ln)'><b>Documento del contratto (PDF)</b>${c.pdfName ? `<div><b>${esc(c.pdfName)}</b> <span class='mu'>· ${sz} · caricato il ${fd(c.pdfDate || '')}</span></div><div class='bar' style='margin:10px 0 0'><button class='sm' data-act='pdfshow'>${pdfv ? 'Nascondi anteprima' : 'Mostra anteprima'}</button><button class='sm no' data-act='pdfdel'>Rimuovi</button></div>${pdfv ? (url ? `<object data='${url}' type='application/pdf' style='width:100%;height:560px;margin-top:10px;border-radius:12px'><a class='sm' href='${url}' download='${esc(c.pdfName)}'>Scarica PDF</a></object>` : `<p class='mu'>Caricamento anteprima…</p>`) : ''}` : `<p class='mu' style='margin:0 0 8px'>Nessun contratto allegato.</p>`}<form class='f' data-f='clpdf' style='margin:12px 0 0'><label>${c.pdfName ? 'Sostituisci con un nuovo PDF' : `Carica il contratto (PDF, ${maxPdf})`}<input type='file' name='pdf' accept='application/pdf,.pdf' required></label><button class='pr'>${c.pdfName ? 'Sostituisci' : 'Carica'}</button></form>${clerr ? `<div class='err' style='margin-top:6px'>${esc(clerr)}</div>` : ''}</div>`;
}

function contrForm(c: ClientRecord): string {
  const i = (k: keyof ClientRecord, t = 'text', x = '') =>
    `<label>${CTL[k]}<input name='${k}' type='${t}' ${x} value='${esc(c[k] || '')}'></label>`;
  const sl = (k: keyof ClientRecord, a: string[]) =>
    `<label>${CTL[k]}<select class='in' name='${k}'>${a.map((v) => `<option value='${v}' ${v === (c[k] || '') ? 'selected' : ''}>${v || 'Non indicato'}</option>`).join('')}</select></label>`;
  const ta = (k: keyof ClientRecord) =>
    `<label style='flex:1 1 100%'>${CTL[k]}<textarea name='${k}' rows='3'>${esc(c[k] || '')}</textarea></label>`;
  const sec = (t: string, b: string) => `<fieldset class='fs'><legend>${t}</legend>${b}</fieldset>`;
  return `<form class='f' data-f='ctr' style='flex-direction:column;align-items:stretch;margin:8px 0 0'>${sec('Dati generali', i('contr') + sl('ctipo', ['', 'Contratto quadro', 'Commessa', 'Appalto di servizi', 'Accordo di servizio', 'Altro']) + sl('cstato', ['', 'Bozza', 'Attivo', 'In scadenza', 'Scaduto', 'Cessato']) + i('cstip', 'date') + ta('cogg'))}${sec('Durata e rinnovo', i('ci', 'date') + i('cfn', 'date') + i('cdur', 'number', "min='0'") + sl('rinn', ['', 'Tacito', 'Da rinnovare', 'Non rinnovabile']) + i('cprea', 'number', "min='0'") + i('cdisd', 'date'))}${sec('Condizioni economiche', i('cimp', 'number', "min='0' step='0.01'") + sl('cfatt', ['', 'Mensile', 'Bimestrale', 'Trimestrale', 'Semestrale', 'Annuale', 'A consuntivo']) + i('cpag') + i('cterm', 'number', "min='0'") + ta('cpen'))}${sec('Servizio e livelli', ta('sla') + ta('ckpi') + i('orari') + i('cvol') + i('csede') + ta('cmod'))}${sec('Referenti', i('crefc') + i('ref'))}${sec('Clausole e note', ta('cclau') + ta('cnote'))}<div><button class='pr'>Salva il contratto</button> <button type='button' class='sm' data-act='ctcancel'>Annulla</button></div></form>`;
}

function contrBox(c: ClientRecord): string {
  const ro = (k: keyof ClientRecord) => `<div><div class='mu'>${CTL[k]}</div><b>${c[k] ? esc(c[k]) : '—'}</b></div>`;
  const dt = (k: keyof ClientRecord) => `<div><div class='mu'>${CTL[k]}</div><b>${c[k] ? fd(String(c[k])) : '—'}</b></div>`;
  const lg = (k: keyof ClientRecord) => `<div style='grid-column:1/-1'><div class='mu'>${CTL[k]}</div><div style='white-space:pre-wrap'>${c[k] ? esc(c[k]) : '—'}</div></div>`;
  const eur = `<div><div class='mu'>${CTL.cimp}</div><b>${c.cimp && !isNaN(+c.cimp) ? (+c.cimp).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }) : '—'}</b></div>`;
  const sec = (t: string, b: string) => `<div class='mu' style='margin:16px 0 6px;font-weight:600'>${t}</div><div class='cards' style='margin:0'>${b}</div>`;
  const dc = dtl(c.cfn);
  const dd = dtl(c.cdisd);
  const al: [string, string][] = [];
  if (dc !== null) {
    if (dc < 0) al.push(['Scaduto', 'er']);
    else if (dc <= 90) al.push([`Scade tra ${dc} giorni`, 'wa']);
  }
  if (dd !== null && dd >= 0 && dd <= 60) al.push([`Disdetta entro ${dd} giorni`, 'wa']);
  return `<div class='card' style='margin-bottom:14px'><div class='bar' style='margin:0 0 4px'><h3 style='margin:0'>Contratto</h3>${c.cstato ? `<span class='bd ${c.cstato === 'Attivo' ? 'ok' : c.cstato === 'Bozza' || c.cstato === 'In scadenza' ? 'wa' : 'er'}'>${esc(c.cstato)}</span>` : ''}${al.map((a) => `<span class='bd ${a[1]}'>${a[0]}</span>`).join('')}<span class='sp'></span>${cte ? '' : `<button class='pr' data-act='ctedit'>Modifica contratto</button>`}</div>${cte ? contrForm(c) : `${sec('Dati generali', ro('contr') + ro('ctipo') + ro('cstato') + dt('cstip') + lg('cogg'))}${sec('Durata e rinnovo', dt('ci') + dt('cfn') + ro('cdur') + ro('rinn') + ro('cprea') + dt('cdisd'))}${sec('Condizioni economiche', eur + ro('cfatt') + ro('cpag') + ro('cterm') + lg('cpen'))}${sec('Servizio e livelli', lg('sla') + lg('ckpi') + ro('orari') + ro('cvol') + ro('csede') + lg('cmod'))}${sec('Referenti', ro('crefc') + ro('ref'))}${sec('Clausole e note', lg('cclau') + lg('cnote'))}`}${pdfCard(c)}</div>`;
}

function cnForm(c: ClientRecord): string {
  const edCn = cn !== null && cn !== 'new';
  const o: Partial<ClientContact> = edCn ? c.contatti.find((x) => x.id === cn) || {} : {};
  const i = (k: keyof ClientContact, l: string, t = 'text', r = false) =>
    `<label>${l}<input name='${k}' type='${t}' value='${esc(o[k] || '')}' ${r ? 'required' : ''}></label>`;
  return `<form class='f' data-f='cnt'><div style='width:100%'><b>${edCn ? 'Modifica persona di riferimento' : 'Aggiungi persona di riferimento'}</b></div>${i('nome', 'Nome', 'text', true)}${i('cognome', 'Cognome')}${i('ruolo', 'Ruolo')}${i('reparto', 'Reparto')}<label>Area<select class='in' name='area'>${['', 'Commerciale', 'Operativo', 'Amministrativo', 'Tecnico', 'Legale', 'Direzione'].map((v) => `<option value='${v}' ${v === (o.area || '') ? 'selected' : ''}>${v || 'Non indicata'}</option>`).join('')}</select></label>${i('email', 'Email', 'email')}${i('cell', 'Cellulare', 'tel')}${i('tel', 'Telefono fisso o interno', 'tel')}${i('note', 'Note')}<label style='flex-direction:row;gap:6px;color:var(--ink)'><input type='checkbox' style='width:auto;padding:0' name='princ' ${o.princ ? 'checked' : ''}>Referente principale</label><button class='pr'>${edCn ? 'Salva modifiche' : 'Aggiungi'}</button>${edCn ? `<button type='button' class='sm' data-act='cncancel'>Annulla</button>` : ''}</form>`;
}

function cliForm(): string {
  const c: Partial<ClientRecord> =
    cle === 'new' ? { stato: 'Attivo', tipo: 'Azienda', naz: 'Italia' } : CL.find((x) => x.id === cle) || {};
  const i = (k: keyof ClientRecord, l: string, t = 'text', r = false) =>
    `<label>${l}<input name='${k}' type='${t}' value='${esc(c[k] || '')}' ${r ? 'required' : ''}></label>`;
  const sl = (k: keyof ClientRecord, l: string, a: string[]) =>
    `<label>${l}<select class='in' name='${k}'>${a.map((x) => `<option value='${x}' ${x === (c[k] || '') ? 'selected' : ''}>${x || 'Non indicato'}</option>`).join('')}</select></label>`;
  const sec = (t: string, b: string) => `<fieldset class='fs'><legend>${t}</legend>${b}</fieldset>`;
  return `<form class='f' data-f='cli' style='flex-direction:column;align-items:stretch'><b>${cle === 'new' ? 'Nuovo cliente' : `Scheda cliente: ${esc(c.rs)}`}</b>
  ${sec('Dati aziendali', i('rs', 'Ragione sociale', 'text', true) + i('nc', 'Nome commerciale') + i('piva', 'Partita IVA') + i('cfs', 'Codice fiscale') + i('sdi', 'Codice SDI') + i('pec', 'PEC', 'email') + i('sett', 'Settore') + sl('tipo', 'Tipo', ['Azienda', 'Ente pubblico', 'Altro']) + sl('stato', 'Stato', ['Attivo', 'Prospect', 'Sospeso', 'Cessato']))}
  ${sec('Sede', i('via', 'Indirizzo') + i('cp', 'CAP') + i('citta', 'Città') + i('prov', 'Provincia') + i('naz', 'Nazione'))}
  ${sec('Contatti generali', i('tel', 'Telefono', 'tel') + i('email', 'Email', 'email') + i('web', 'Sito web'))}
  ${sec('Note', `<label style='flex:1;min-width:260px'>Note interne<input name='note' value='${esc(c.note || '')}'></label>`)}
  <div><button class='pr'>Salva</button> <button type='button' class='sm' data-act='clcancel'>Annulla</button></div></form>`;
}

function vCli(): string {
  if (cle !== null) return cliForm();
  const c0 = clv !== null ? CL.find((x) => x.id === clv) : null;
  if (c0) {
    const ro = (l: string, s: string) => `<div><div class='mu'>${l}</div><b>${s ? esc(s) : '—'}</b></div>`;
    const sec = (t: string, b: string) => `<div class='card' style='margin-bottom:14px'><h3>${t}</h3><div class='cards' style='margin:0'>${b}</div></div>`;
    return `<div class='bar'><button class='sm' data-act='clclose'>‹ Tutti i clienti</button><span class='sp'></span><button class='pr' data-act='cledit'>Modifica cliente</button></div><h2 style='margin-top:0'>${esc(c0.rs)} <span class='bd ${bdS(c0.stato)}'>${esc(c0.stato || '—')}</span></h2>
    ${sec('Dati aziendali', ro('Ragione sociale', c0.rs) + ro('Nome commerciale', c0.nc) + ro('Partita IVA', c0.piva) + ro('Codice fiscale', c0.cfs) + ro('Codice SDI', c0.sdi) + ro('PEC', c0.pec) + ro('Settore', c0.sett) + ro('Tipo', c0.tipo))}
    ${sec('Sede', ro('Indirizzo', c0.via) + ro('CAP', c0.cp) + ro('Città', c0.citta) + ro('Provincia', c0.prov) + ro('Nazione', c0.naz))}
    ${sec('Contatti generali', ro('Telefono', c0.tel) + ro('Email', c0.email) + ro('Sito web', c0.web))}
    ${contrBox(c0)}
    ${c0.note ? `<div class='card' style='margin-bottom:14px'><h3>Note</h3>${esc(c0.note)}</div>` : ''}
    <h2>Persone di riferimento</h2>${cnForm(c0)}
    <div class='tw'><table><thead><tr><th>Nome</th><th>Ruolo</th><th>Reparto</th><th>Area</th><th>Email</th><th>Cellulare</th><th>Tel. o interno</th><th></th></tr></thead><tbody>${c0.contatti.map((p) => `<tr><td><b>${esc(p.nome)} ${esc(p.cognome)}</b>${p.princ ? ' <span class="bd ok">Principale</span>' : ''}</td><td>${esc(p.ruolo) || '—'}</td><td>${esc(p.reparto) || '—'}</td><td>${esc(p.area) || '—'}</td><td>${esc(p.email) || '—'}</td><td>${esc(p.cell) || '—'}</td><td>${esc(p.tel) || '—'}</td><td><button class='sm' data-cne='${esc(p.id)}'>Modifica</button><button class='sm no' data-cnd='${esc(p.id)}'>Rimuovi</button></td></tr>`).join('') || `<tr><td colspan='8' class='mu'>Nessuna persona inserita.</td></tr>`}</tbody></table></div>`;
  }
  return `${emptySeedBanner()}<div class='bar'><button class='pr' data-act='clnew'>Aggiungi cliente</button></div><div class='tw'><table><thead><tr><th>Cliente</th><th>Partita IVA</th><th>Settore</th><th>Contratto</th><th>Referente principale</th><th>Persone</th><th></th></tr></thead><tbody>${CL.map((c) => { const p = c.contatti.find((x) => x.princ); return `<tr><td><b>${esc(c.rs)}</b> <span class='bd ${bdS(c.stato)}'>${esc(c.stato || '—')}</span></td><td>${esc(c.piva) || '—'}</td><td>${esc(c.sett) || '—'}</td><td>${esc(c.contr) || '—'}${c.cfn ? ` · fino al ${fd(c.cfn)}` : ''}${c.pdfName ? ' <span class="bd ok">PDF</span>' : ''}</td><td>${p ? esc(`${p.nome} ${p.cognome}`) : '—'}</td><td>${c.contatti.length}</td><td><button class='sm' data-cl='${esc(c.id)}'>Scheda</button></td></tr>`; }).join('') || `<tr><td colspan='7' class='mu'>Nessun cliente.</td></tr>`}</tbody></table></div>`;
}

// ---------- Dashboard ----------

function todos(): { s: string; t: string; n: string }[] {
  const o: { s: string; t: string; n: string }[] = [];
  const mo = MNF[M].toLowerCase();
  const rp = reqs.filter((r) => r.status === 'attesa admin' && r.kind !== 'disp').length;
  const vp = reqs.filter((r) => r.status === 'attesa admin' && r.kind === 'disp').length;
  if (rp) o.push({ s: 'wa', t: `${rp} richiest${rp === 1 ? 'a' : 'e'} da approvare`, n: 'ass' });
  if (vp) o.push({ s: 'wa', t: `${vp} disponibilità da valutare`, n: 'ass' });
  if (!gd) o.push({ s: 'er', t: `Genera i turni di ${mo} ${Y}`, n: 'pian:vinc' });
  else {
    const W = checkMonth({ y: Y, m0: M, gd, R, MOD, people: P, requests: reqs, nomod, MR, FB });
    if (W.length) o.push({ s: 'er', t: `${W.length} avvisi da risolvere nei turni di ${mo}`, n: 'pian:turni' });
    const g = monthGapTotal(Y, M, R, P, FB);
    if (g) o.push({ s: 'er', t: `${g} ore di servizio scoperte a ${mo}`, n: 'pian:cop' });
    if (!W.length && !PUBM[curMK]) o.push({ s: 'wa', t: `Pubblica ai colleghi i turni di ${mo}`, n: 'pian:turni' });
  }
  CL.forEach((c) => {
    const dc = dtl(c.cfn);
    const dd = dtl(c.cdisd);
    if (dc !== null && dc < 0) o.push({ s: 'er', t: `Contratto ${esc(c.rs)} scaduto`, n: `cli:${c.id}` });
    else if (dc !== null && dc <= 90) o.push({ s: 'wa', t: `Contratto ${esc(c.rs)}: scade tra ${dc} giorni`, n: `cli:${c.id}` });
    if (dd !== null && dd >= 0 && dd <= 60) o.push({ s: 'wa', t: `Contratto ${esc(c.rs)}: disdetta entro ${dd} giorni`, n: `cli:${c.id}` });
  });
  return o;
}

const dwCard = (id: string, t: string, b: string, x = '') => {
  const sp = DWW[id] === 2 ? 2 : 1;
  const idx = DW.indexOf(id);
  return `<div class='card dw' data-dw='${id}' data-span='${sp}'><div class='dw-head' title='Trascina per spostare il box'><span class='grip' aria-hidden='true'>⋮⋮</span><h3>${t}</h3><span class='sp'></span>${x}<div class='dw-acts'><button type='button' class='dw-btn' data-dwmv='${id}:-1' title='Sposta prima' aria-label='Sposta prima' ${idx <= 0 ? 'disabled' : ''}>‹</button><button type='button' class='dw-btn' data-dwmv='${id}:1' title='Sposta dopo' aria-label='Sposta dopo' ${idx >= DW.length - 1 ? 'disabled' : ''}>›</button><button type='button' class='dw-btn only-d' data-dwspan='${id}' title='${sp === 2 ? 'Affianca ad un altro box (1/2)' : 'Espandi a tutta larghezza'}' aria-label='${sp === 2 ? 'Affianca (1/2)' : 'Espandi a tutta larghezza'}'>${sp === 2 ? '1/2' : '2/2'}</button></div></div>${b}</div>`;
};

function wTodo(): string {
  const o = todos();
  return dwCard(
    'todo',
    'Cose da fare',
    o.length
      ? o.map((x) => `<div class='tr'><span><span class='bd ${x.s}'>${x.s === 'er' ? 'Urgente' : 'Da fare'}</span> ${x.t}</span><button class='sm' data-nav='${x.n}'>Apri</button></div>`).join('')
      : `<p class='mu' style='margin:0'>Tutto in ordine: nessuna azione richiesta.</p>`,
    `<span class='bd ${o.length ? 'wa' : 'ok'}'>${o.length}</span>`
  );
}

function wOggi(): string {
  const mo = MNF[M].toLowerCase();
  if (!gd) return dwCard('oggi', 'Oggi e domani', `<p class='mu' style='margin:0'>I turni di ${mo} ${Y} non sono ancora generati.</p>`);
  const day = (d: number) => {
    if (d > ND) return `<div style='flex:1;min-width:200px'><div class='mu'>Fine del mese</div></div>`;
    const ws: [Person, string][] = [];
    const as: [Person, string][] = [];
    P.forEach((p, idx) => {
      if (!p.act) return;
      const c = R[d]?.[idx] || '—';
      if (H[c]) ws.push([p, c]);
      else if (['FER', 'PER', 'IND', 'REC'].includes(c)) as.push([p, c]);
    });
    const n = ws.length;
    const t = needShifts(Y, M, d).length;
    return `<div style='flex:1;min-width:200px'><div class='bar' style='margin:0 0 6px'><b>${isNow() && d === TODAY ? 'Oggi' : isNow() && d === TODAY + 1 ? 'Domani' : DN[dowOf(Y, M, d)]}, ${d} ${mo}</b><span class='bd ${!t ? '' : n >= t ? 'ok' : 'er'}'>${t ? `${n}/${t}` : 'Festivo'}</span></div>${t ? `<div class='mu' style='margin:-2px 0 6px'>In ufficio ${ws.filter(([p]) => mdOf(d, p.i) === 'U').length} · in smart working ${ws.filter(([p]) => mdOf(d, p.i) === 'S').length}</div>` : ''}${ws.map(([p, c]) => `<div class='tr'><span>${esc(p.n)} ${mlab(d, p.i)}</span><span class='mu'>${TM[c].join(' / ')}</span></div>`).join('') || `<p class='mu' style='margin:0'>Nessuno in turno.</p>`}${as.length ? `<div class='mu' style='margin-top:6px'>Assenti: ${as.map(([p, c]) => `${esc(p.n.split(' ')[0])} (${ST[c].toLowerCase()})`).join(', ')}</div>` : ''}</div>`;
  };
  return dwCard('oggi', 'Oggi e domani', `<div style='display:flex;gap:18px;flex-wrap:wrap'>${day(TODAY)}${day(TODAY + 1)}</div>`);
}

function wSett(): string {
  if (!gd) return dwCard('sett', 'Settimana in corso', `<p class='mu' style='margin:0'>Disponibile dopo la generazione dei turni.</p>`);
  const k = wkOf(Y, M, TODAY);
  const a = Math.max(1, wsOf(Y, M, k));
  const b = Math.min(ND, wsOf(Y, M, k) + 6);
  const ds: number[] = [];
  for (let d = a; d <= b; d++) ds.push(d);
  return dwCard(
    'sett',
    `Settimana dal ${a} al ${b} ${MNF[M].toLowerCase()}`,
    `<div class='wdg'>${ds.map((d) => { const n = (R[d] || []).filter((c) => H[c]).length; const t = needShifts(Y, M, d).length; const g = gapHForDay(Y, M, d, R, P, FB); const st = !t ? 'idle' : g || n < t ? 'er' : 'ok'; return `<button class='wd ${st}' data-nav='pian:cop' data-wsel='${k}'><b>${DN[dowOf(Y, M, d)]} ${d}</b><span>${t ? `${n}/${t}` : 'festivo'}</span><i>${g ? `${g} h scoperte` : t ? 'completo' : ''}</i></button>`; }).join('')}</div>`
  );
}

function wAss14(): string {
  const s0 = new Date(Date.UTC(Y, M, TODAY, 12));
  const from = isoFromDate(s0);
  const lim = isoFromDate(new Date(s0.getTime() + 13 * 864e5));
  const rows: { p: string; t: string; a: string; b: string }[] = [];
  const cnt: Record<string, Set<string>> = {};

  reqs
    .filter((r) => r.status === 'approvata' && ['ferie', 'permesso', 'indisp'].includes(r.kind))
    .forEach((r) => {
      rows.push({
        p: r.authorName || personNameById(r.personId, r.p),
        t: r.kind === 'ferie' ? 'Ferie' : r.kind === 'permesso' ? 'Permesso' : 'Indisponibile',
        a: r.startDate,
        b: r.endDate,
      });
      for (let t0 = Date.parse(`${r.startDate}T12:00:00Z`), z = Date.parse(`${r.endDate}T12:00:00Z`); t0 <= z; t0 += 864e5) {
        const s = isoFromDate(new Date(t0));
        (cnt[s] = cnt[s] || new Set()).add(r.personId);
      }
    });

  const sel = rows.filter((r) => r.b >= from && r.a <= lim).sort((x, y) => (x.a < y.a ? -1 : 1));
  const over = Object.entries(cnt)
    .filter(([s, v]) => s >= from && s <= lim && v.size > PFMAX)
    .map(([s]) => fd(s).slice(0, 5))
    .sort();

  return dwCard(
    'ass14',
    'Assenze nei prossimi 14 giorni',
    `${over.length ? `<div class='warn bad' style='margin:0 0 8px'>Più di ${PFMAX} persone assenti nello stesso giorno: ${over.join(', ')}</div>` : ''}${sel.map((r) => `<div class='tr'><span><b>${esc(r.p)}</b> · ${r.t}</span><span class='mu'>${r.a === r.b ? fd(r.a).slice(0, 5) : `${fd(r.a).slice(0, 5)} – ${fd(r.b).slice(0, 5)}`}</span></div>`).join('') || `<p class='mu' style='margin:0'>Nessuna assenza programmata.</p>`}`,
    `<span class='bd ${sel.length ? 'wa' : 'ok'}'>${sel.length}</span>`
  );
}

function vDash(): string {
  const np = npend();
  const row = R[TODAY] || [];
  const n = row.filter((c) => H[c]).length;
  const ass = row.filter((c) => ['FER', 'PER', 'IND', 'REC'].includes(c)).length;
  const W: Record<string, () => string> = {
    todo: wTodo,
    oggi: wOggi,
    sett: wSett,
    ass14: wAss14,
  };
  return `${emptySeedBanner()}<div class='cards'><div class='card'><h3>Richieste da approvare</h3><div class='big'>${np}</div></div><div class='card'><h3>Copertura di oggi</h3><div class='big'>${n}/${needShifts(Y, M, TODAY).length}</div></div><div class='card'><h3>Assenti oggi</h3><div class='big'>${ass}</div></div><div class='card'><h3>Ore scoperte nel mese</h3><div class='big'>${gd ? monthGapTotal(Y, M, R, P, FB) : 0} h</div></div></div><div class='bar'><span class='mu'>Trascina l’intestazione dei box per affiancarli o usa ‹ › e 2/2.</span><span class='sp'></span><button class='sm' data-act='dwreset'>Ripristina ordine</button></div><div class='dwg'>${DW.map((id) => W[id]()).join('')}</div>`;
}

// ---------- Navigation, Shell & Auth View ----------

interface MenuItem {
  id: string;
  icon: string;
  label: string;
  render: () => string;
}

const MENU_DEF: { a: MenuItem[]; c: MenuItem[] } = {
  a: [
    { id: 'dash', icon: 'dash', label: 'Dashboard', render: vDash },
    { id: 'pian', icon: 'pian', label: 'Pianificazione', render: vPian },
    { id: 'ass', icon: 'ass', label: 'Assenze e richieste', render: vAss },
    { id: 'saldi', icon: 'saldi', label: 'Ore e saldi', render: vSaldi },
    { id: 'rep', icon: 'rep', label: 'Riepilogo mensile', render: vRep },
    { id: 'kpi', icon: 'kpi', label: 'Cruscotto analitico', render: vAnal },
    { id: 'staff', icon: 'staff', label: 'Anagrafica colleghi', render: vStaff },
    { id: 'cli', icon: 'cli', label: 'Anagrafica clienti', render: vCli },
  ],
  c: [
    { id: 'cal', icon: 'cal', label: 'Il mio calendario', render: vCal },
    { id: 'ass', icon: 'ass', label: 'Assenze e richieste', render: vAss },
    { id: 'saldi', icon: 'saldi', label: 'Ore e saldi', render: vSaldi },
    { id: 'prof', icon: 'prof', label: 'Il mio profilo', render: vProf },
  ],
};

function navHtml(m: MenuItem[]): string {
  const k = user?.isAdmin ? 'a' : 'c';
  const pi = (id: string) => m.find((x) => x.id === id);
  const dot = (id: string) => id === 'ass' && npend() > 0;
  const pwa = getPwaState();
  return (
    GR[k]
      .map((g) => {
        const its = g.items.map(pi).filter((x): x is MenuItem => Boolean(x));
        if (!its.length) return '';
        if (its.length === 1) {
          const x = its[0];
          const pCnt = dot(x.id) ? npend() : 0;
          return `<button data-go='${x.id}' data-mg='${g.id}' draggable='true' class='${x.id === page ? 'on' : ''}'><span class='ic'>${svgIcon(g.icon)}</span><span>${x.label}</span>${pCnt ? `<span class='n-count' style='margin-left:auto'>${pCnt}</span>` : ''}</button>`;
        }
        const open = OPEN[g.id] !== undefined ? OPEN[g.id] : g.items.includes(page);
        const hd = its.some((x) => dot(x.id));
        return `<div class='ng'><button data-tg='${g.id}' data-mg='${g.id}' draggable='true' class='gh ${its.some((x) => x.id === page) ? 'on2' : ''}' aria-expanded='${open}'><span class='ic'>${svgIcon(g.icon)}</span><span>${xGroupLabel(g.label)}${hd ? ` (${npend()})` : ''}</span><i class='chev'>${svgIcon(open ? 'chevD' : 'chevR')}</i></button>${open ? its.map((x) => `<button data-go='${x.id}' data-mi='${x.id}' draggable='true' class='sub ${x.id === page ? 'on' : ''}'><span>${x.label}</span>${dot(x.id) ? `<span class='n-count' style='margin-left:auto'>${npend()}</span>` : ''}</button>`).join('') : ''}</div>`;
      })
      .join('') +
    `<div class='aside-foot'>${!pwa.isStandalone ? `<button class='aside-pwa' data-act='pwainstall'><span class='ic'>${svgIcon('pwa')}</span><span>${pwa.canPromptInstall ? 'Installa app' : 'App iOS / PWA'}</span></button>` : ''}<button class='mreset' data-act='menureset'><span class='ic'>${svgIcon('reset')}</span><span>Ripristina menu</span></button></div>`
  );
}

function xGroupLabel(label: string): string {
  return label;
}

function toggleG(id: string): void {
  const k = user?.isAdmin ? 'a' : 'c';
  const g = GR[k].find((x) => x.id === id);
  if (!g) return;
  const o = OPEN[id] !== undefined ? OPEN[id] : g.items.includes(page);
  OPEN[id] = !o;
}

function moveMenu(s: { t: 'i' | 'g'; id: string }, t: { t: 'i' | 'g'; id: string }, af: boolean): void {
  const k = user?.isAdmin ? 'a' : 'c';
  const gs = GR[k];
  const gi = (id: string) => gs.findIndex((g) => g.id === id);
  const ii = (id: string) => gs.findIndex((g) => g.items.includes(id));
  if (s.t === 'g') {
    let tg = t.t === 'g' ? gi(t.id) : ii(t.id);
    if (tg < 0 || gi(s.id) === tg) return;
    const [g] = gs.splice(gi(s.id), 1);
    tg = t.t === 'g' ? gi(t.id) : ii(t.id);
    gs.splice(tg + (af ? 1 : 0), 0, g);
    return;
  }
  if (s.id === t.id) return;
  const si = ii(s.id);
  const [id] = gs[si].items.splice(gs[si].items.indexOf(s.id), 1);
  if (t.t === 'g') {
    const g = gs[gi(t.id)];
    g.items.push(id);
    OPEN[g.id] = true;
  } else {
    const g = gs[ii(t.id)];
    g.items.splice(g.items.indexOf(t.id) + (af ? 1 : 0), 0, id);
  }
  for (let j = gs.length - 1; j >= 0; j--) if (!gs[j].items.length) gs.splice(j, 1);
}

const SHL: Record<string, string> = {
  g1: 'Home', g2: 'Piano', g3: 'Richieste', g4: 'Saldi', g5: 'Report', g6: 'Anagrafica',
  c1: 'Calendario', c2: 'Richieste', c3: 'Saldi', c4: 'Profilo',
};

function tabBar(m: MenuItem[]): string {
  const k = user?.isAdmin ? 'a' : 'c';
  const pi = (id: string) => m.find((x) => x.id === id);
  return `<div class='tabbar' role='navigation' aria-label='Menu principale'>${GR[k].map((g) => {
    const its = g.items.map(pi).filter((x): x is MenuItem => Boolean(x));
    if (!its.length) return '';
    const act = its.some((x) => x.id === page);
    const dot = its.some((x) => x.id === 'ass') && npend() > 0;
    const lab = esc(SHL[g.id] || g.label);
    return its.length === 1
      ? `<button class='tb ${act ? 'on' : ''}' data-go='${its[0].id}'><span class='ic'>${svgIcon(g.icon)}</span><b>${lab}</b>${dot ? `<i class='dt'></i>` : ''}</button>`
      : `<button class='tb ${act || sheet === g.id ? 'on' : ''}' data-sh='${g.id}' aria-haspopup='true'><span class='ic'>${svgIcon(g.icon)}</span><b>${lab}</b>${dot ? `<i class='dt'></i>` : ''}</button>`;
  }).join('')}</div>`;
}

function sheetHtml(m: MenuItem[]): string {
  if (!sheet) return '';
  const k = user?.isAdmin ? 'a' : 'c';
  const pwa = getPwaState();
  let b = '';
  if (sheet === 'user') {
    b = `<div class='sheet-handle'></div><b>${esc(user?.n)}</b><div class='mu'>${user?.isAdmin ? 'Responsabile' : 'Collega'} · Cloud Firebase</div><button class='sm' data-act='theme'>${svgIcon(isDarkActive() ? 'sun' : 'moon')} ${isDarkActive() ? 'Tema chiaro' : 'Tema scuro'}</button>${!pwa.isStandalone ? `<button class='sm' data-act='pwainstall'>${svgIcon('pwa')} ${pwa.canPromptInstall ? 'Installa CrewHub' : 'Installa su iPhone / iPad (iOS)'}</button>` : ''}<button class='pr' data-act='out'>Esci dall’account</button>`;
  } else {
    const g = GR[k].find((x) => x.id === sheet);
    if (!g) return '';
    b = `<div class='sheet-handle'></div><b>${esc(g.label)}</b>${g.items.map((id) => m.find((x) => x.id === id)).filter((x): x is MenuItem => Boolean(x)).map((x) => `<button class='sm' data-go='${x.id}'>${svgIcon(x.icon)} ${x.label}</button>`).join('')}`;
  }
  return `<div class='sheet'><button class='sheet-bg' data-sh='x' aria-label='Chiudi'></button><div class='sheet-body'>${b}</div></div>`;
}

function myNotifs(): NotificationItem[] {
  if (!user) return [];
  return NT;
}

function bellBtn(): string {
  const n = myNotifs().filter((x) => !x.read).length;
  return `<button class='icon-btn' data-act='bell' aria-label='Notifiche' title='Notifiche'>${svgIcon('bell')}${n ? `<span class='n-count'>${n}</span>` : ''}</button>`;
}

function npanel(): string {
  const l = myNotifs();
  return `<div class='np'><div class='np-head'>Notifiche</div>${l.map((x) => `<button class='nb ${x.read ? '' : 'un'}' data-ng='${esc(x.go || 'ass')}'>${esc(x.text)}<span class='mu'>${esc(x.timeLabel)}</span></button>`).join('') || `<div class='mu' style='padding:10px 8px'>Nessuna notifica.</div>`}</div>`;
}

function iosGuideModal(): string {
  if (!iosGuideOpen) return '';
  return `<div class='ios-modal' role='dialog' aria-modal='true' aria-labelledby='ios-guide-title'>
    <button class='ios-bg' data-act='iosclose' aria-label='Chiudi finestra'></button>
    <div class='ios-card'>
      <div class='bar' style='margin:0 0 4px'>
        <h2 id='ios-guide-title' style='margin:0'>Installa CrewHub su iOS</h2>
        <span class='sp'></span>
        <button class='sm' data-act='iosclose'>Chiudi</button>
      </div>
      <p class='mu' style='margin:0'>Aggiungi CrewHub alla schermata Home di iPhone o iPad per aprirlo a schermo intero con il logo ufficiale come icona app.</p>
      <div class='ios-preview'>
        <div class='ios-squircle'><img src='${IOS_ICON}' alt='Icona CrewHub su iOS'></div>
        <div>
          <b>CrewHub</b>
          <div class='mu'>Anteprima icona sulla Home iOS (180×180 PNG)</div>
        </div>
      </div>
      <ol class='ios-steps'>
        <li><span class='ios-num'>1</span><div>Apri questa pagina in <b>Safari</b> su iPhone o iPad e tocca l’icona <b>Condividi</b> <span style='display:inline-flex;vertical-align:middle'>${svgIcon('share')}</span> nella barra del browser.</div></li>
        <li><span class='ios-num'>2</span><div>Scorri il menu verso il basso e seleziona <b>Aggiungi alla schermata Home</b>.</div></li>
        <li><span class='ios-num'>3</span><div>Verifica il nome <b>CrewHub</b> e tocca <b>Aggiungi</b> in alto a destra: l’app userà automaticamente il logo come icona.</div></li>
      </ol>
      <button class='pr' style='width:100%' data-act='iosclose'>Ho capito</button>
    </div>
  </div>`;
}

function sysBanners(): string {
  const pwa = getPwaState();
  let h = '';
  if (!pwa.isOnline) {
    h += `<div class='sys-banner offline' role='status'><div class='sys-banner-l'>${svgIcon('wifioff')}<span>Connessione assente: stai visualizzando i dati in cache offline.</span></div></div>`;
  }
  if (pwa.updateReady) {
    h += `<div class='sys-banner update' role='status'><div class='sys-banner-l'><span>È disponibile una nuova versione di CrewHub.</span></div><button class='sm ok' data-act='swupdate'>Aggiorna ora</button></div>`;
  }
  return h;
}

function fitMobile(): void {
  try {
    if (window.innerWidth > 760) return;
    const W = document.documentElement.clientWidth;
    document.querySelectorAll<HTMLElement>('#app .pg *').forEach((el) => {
      if (el.closest('.tw') || el.closest('.tabbar')) return;
      const r = el.getBoundingClientRect();
      if (r.right > W + 1 || r.left < -1) {
        el.style.maxWidth = '100%';
        el.style.minWidth = '0';
        el.style.boxSizing = 'border-box';
      }
    });
  } catch {
    // ignore layout measurement issues
  }
}

function labelTables(): void {
  try {
    document.querySelectorAll('.tw table:not(.g):not(.hm)').forEach((t) => {
      const hs = [...t.querySelectorAll('thead th')].map((x) => (x.textContent || '').trim());
      t.classList.add('st');
      t.querySelectorAll('tbody tr').forEach((r) =>
        [...r.children].forEach((c, k) => {
          if (c.tagName === 'TD') c.setAttribute('data-label', hs[k] || '');
        })
      );
    });
  } catch {
    // ignore
  }
}

export function render(): void {
  const root = document.querySelector('#app');
  if (!root) return;
  const pwa = getPwaState();

  if (!authReady) {
    root.innerHTML = `<div class="login"><div class="lbox"><div class="lbox-head"><div class="lbox-logo"><div class="logo-badge"><img class="lm" src="${LOGO}" alt="CrewHub — RTC Information Technology"></div><span class="nm">Crew<em>Hub</em></span></div></div><p class="mu" style="text-align:center;margin:0">Connessione a Firebase in corso…</p></div></div>`;
    return;
  }

  if (!user && pendingAuthUser) {
    const isBootstrapPending =
      (pendingAuthUser.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
    root.innerHTML = `${sysBanners()}<div class="login"><div class="lbox">
      <div class="lbox-head">
        <div class="lbox-logo"><div class="logo-badge"><img class="lm" src="${LOGO}" alt="CrewHub — RTC Information Technology"></div><span class="nm">Crew<em>Hub</em></span></div>
        <div class="mu">Verifica email richiesta per accedere</div>
      </div>
      ${isBootstrapPending ? `<div class="auth-note ok"><b>Account Admin (Responsabile) principale:</b> confermando questa email entrerai subito con i permessi completi di Responsabile su Firebase.</div>` : ''}
      <p style="margin:0 0 10px;font-size:13.5px;line-height:1.55">Invia o conferma il link di verifica per <b>${esc(pendingAuthUser.email || '')}</b>, poi torna qui e premi <b>Ho verificato, continua</b>.</p>
      <div class="auth-note" style="margin-bottom:12px">
        <b>Non ricevi l’email?</b>
        <ul style="margin:6px 0 0;padding-left:18px">
          <li>Controlla <b>Spam / Posta indesiderata / Quarantena aziendale</b> cercando il mittente <code>noreply@summer-sanctuary-1r7h4.firebaseapp.com</code>.</li>
          <li>Se premi <i>Reinvia</i> più volte di seguito Firebase blocca temporaneamente l’invio (attendi 1–2 minuti).</li>
          <li>In alternativa puoi usare il pulsante <b>Invia email reset password (verifica alternativa)</b>: completando il reset si verifica anche l’indirizzo.</li>
        </ul>
      </div>
      <div class="mu" style="margin-bottom:12px">UID Firebase: <code>${esc(pendingAuthUser.uid)}</code></div>
      ${err ? `<div class="err" style="margin-bottom:10px">${esc(err)}</div>` : ''}
      ${authMsg ? `<div class="auth-note ok">${esc(authMsg)}</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px">
        <button type="button" class="pr" data-act="verifycheck" ${authBusy ? 'disabled' : ''}>${authBusy ? 'Verifica in corso…' : 'Ho verificato, continua'}</button>
        <button type="button" class="sm" data-act="verifyresend" ${authBusy ? 'disabled' : ''}>Reinvia email di verifica</button>
        <button type="button" class="sm" data-act="verifyresetpw" ${authBusy ? 'disabled' : ''}>Invia email reset password (verifica alternativa)</button>
        <button type="button" class="sm" data-act="out">Torna al login / Cambia account</button>
      </div>
    </div></div>`;
    return;
  }

  if (!user) {
    root.innerHTML = `${sysBanners()}<div class="login"><div class="lbox">
      <div class="lbox-head">
        <div class="lbox-logo"><div class="logo-badge"><img class="lm" src="${LOGO}" alt="CrewHub — RTC Information Technology"></div><span class="nm">Crew<em>Hub</em></span></div>
        <div class="mu">Portale HR, pianificazione turni e presenze</div>
      </div>
      <div class="auth-tabs" role="tablist">
        <button type="button" class="auth-tab ${authTab === 'login' ? 'on' : ''}" data-authtab="login" role="tab" aria-selected="${authTab === 'login'}">Accedi</button>
        <button type="button" class="auth-tab ${authTab === 'register' ? 'on' : ''}" data-authtab="register" role="tab" aria-selected="${authTab === 'register'}">Crea account</button>
      </div>
      ${
        authTab === 'login'
          ? `<form data-f="login">
        <label>Email<input name="e" type="email" inputmode="email" autocapitalize="off" autocomplete="username" spellcheck="false" placeholder="nome@tuaazienda.it" required></label>
        <label>Password<input name="pw" type="password" autocomplete="current-password" placeholder="••••••••" required></label>
        ${err ? `<div class="err">${esc(err)}</div>` : ''}
        ${authMsg ? `<div class="auth-note ok" style="margin:0">${esc(authMsg)}</div>` : ''}
        <button class="pr" ${authBusy ? 'disabled' : ''}>${authBusy ? 'Accesso…' : 'Accedi'}</button>
        <button type="button" class="sm" data-act="resetpw">Password dimenticata?</button>
      </form>`
          : `<form data-f="register">
        <label>Nome e cognome<input name="name" type="text" autocomplete="name" placeholder="es. Mario Rossi" required></label>
        <label>Email aziendale o personale<input name="e" type="email" inputmode="email" autocapitalize="off" autocomplete="email" spellcheck="false" placeholder="nome@tuaazienda.it" required></label>
        <label>Password (min. 6 caratteri)<input name="pw" type="password" minlength="6" autocomplete="new-password" placeholder="••••••••" required></label>
        <label>Conferma password<input name="pw2" type="password" minlength="6" autocomplete="new-password" placeholder="••••••••" required></label>
        ${err ? `<div class="err">${esc(err)}</div>` : ''}
        ${authMsg ? `<div class="auth-note ok" style="margin:0">${esc(authMsg)}</div>` : ''}
        <button class="pr" ${authBusy ? 'disabled' : ''}>${authBusy ? 'Creazione account…' : 'Crea account e invia verifica'}</button>
      </form>`
      }
    </div></div>`;
    return;
  }

  const m = MENU_DEF[user.isAdmin ? 'a' : 'c'];
  if (!m.some((x) => x.id === page)) page = m[0].id;
  const cur = m.find((x) => x.id === page)!;
  const ini = user.n
    .split(' ')
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'CH';
  const first = user.n.split(' ')[0];
  const moVal = monthKeyOf(Y, M);
  const subInfo = `${user.isAdmin ? 'Responsabile' : 'Collega'} · Cloud Firebase`;

  root.innerHTML = `<div class="shell"><aside><div class="logo"><div class="logo-badge"><img class="lm" src="${LOGO}" alt="CrewHub — RTC Information Technology"></div><span class="nm">Crew<em>Hub</em></span></div>${navHtml(m)}</aside>
  <div class="main-col">${sysBanners()}<div class="top"><div class="top-title"><h1>${page === 'cal' ? `Buongiorno, ${esc(first)}` : cur.label}</h1><div class="top-sub">${subInfo}</div></div><div class="top-controls">${['dash', 'pian', 'ass', 'saldi', 'rep', 'kpi', 'cal'].includes(page) ? `<input type="month" class="in" data-m value="${moVal}" aria-label="Mese e anno">` : ''}${!pwa.isStandalone && (pwa.canPromptInstall || pwa.isIOS) ? `<button class="icon-btn only-d" data-act="pwainstall" title="Installa app">${svgIcon('pwa')}<span>Installa</span></button>` : ''}<button class="icon-btn" data-act="theme" aria-label="Cambia tema chiaro o scuro" title="${isDarkActive() ? 'Passa al tema chiaro' : 'Passa al tema scuro'}">${svgIcon(isDarkActive() ? 'sun' : 'moon')}</button><div class="me"><div class="me-info"><b>${esc(user.n)}</b><div class="mu">${user.isAdmin ? 'Responsabile' : 'Collega'}</div></div>${bellBtn()}<button class="av" data-sh="user" aria-label="Profilo e uscita">${esc(ini)}</button><button class="sm" data-act="out">Esci</button></div></div>${nopen ? npanel() : ''}</div><div class="pg">${cur.render()}</div></div></div>${tabBar(m)}${sheetHtml(m)}${iosGuideModal()}`;
  labelTables();
  fitMobile();
}

// ---------- Event Listeners ----------

function setupEventListeners(): void {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const cd = target.closest<HTMLElement>('[data-cd]');
    if (cd && user && !user.isAdmin && !target.closest('button')) {
      cdSel = cdSel === Number(cd.dataset.cd) ? null : Number(cd.dataset.cd);
      render();
      return;
    }

    const b = target.closest<HTMLButtonElement>('button');
    if (!b) return;
    const D = b.dataset;
    if (D.sh === undefined) sheet = null;

    if (D.sh !== undefined) {
      sheet = D.sh === 'x' ? null : D.sh;
    } else if (D.act === 'theme') {
      toggleTheme();
    } else if (D.act === 'pwainstall') {
      if (getPwaState().canPromptInstall) {
        void promptInstallApp();
      } else {
        iosGuideOpen = true;
      }
    } else if (D.act === 'iosopen') {
      iosGuideOpen = true;
    } else if (D.act === 'iosclose') {
      iosGuideOpen = false;
    } else if (D.act === 'swupdate') {
      void applyAppUpdate();
      return;
    } else if (D.authtab) {
      authTab = D.authtab === 'register' ? 'register' : 'login';
      err = '';
      authMsg = '';
    } else if (D.act === 'verifycheck') {
      if (!pendingAuthUser) return;
      authBusy = true;
      err = '';
      authMsg = '';
      render();
      reloadAuthUser(pendingAuthUser)
        .then(async (refreshed) => {
          authBusy = false;
          if (!refreshed.emailVerified) {
            err = 'Email non ancora verificata: apri il link ricevuto nella casella di posta (controlla anche Spam) e riprova.';
            render();
            return;
          }
          await enterFirebaseApp(refreshed);
        })
        .catch(() => {
          authBusy = false;
          err = 'Impossibile controllare lo stato di verifica. Riprova tra poco.';
          render();
        });
      return;
    } else if (D.act === 'verifyresend') {
      if (!pendingAuthUser) return;
      authBusy = true;
      err = '';
      authMsg = '';
      render();
      resendVerificationEmail(pendingAuthUser)
        .then(async (alreadyVerified) => {
          authBusy = false;
          if (alreadyVerified && pendingAuthUser) {
            await enterFirebaseApp(pendingAuthUser);
            return;
          }
          authMsg = `Email di verifica inviata nuovamente a ${pendingAuthUser?.email || ''}. Controlla posta in arrivo, Spam o Quarantena aziendale.`;
          render();
        })
        .catch((x) => {
          authBusy = false;
          err = firebaseAuthErrorMessage(x);
          render();
        });
      return;
    } else if (D.act === 'verifyresetpw') {
      if (!pendingAuthUser?.email) return;
      authBusy = true;
      err = '';
      authMsg = '';
      render();
      sendResetEmail(pendingAuthUser.email)
        .then(() => {
          authBusy = false;
          authMsg = `Email di reimpostazione password inviata a ${pendingAuthUser?.email || ''}. Aprendo quel link e confermando la password l’indirizzo risulterà verificato.`;
          render();
        })
        .catch((x) => {
          authBusy = false;
          err = firebaseAuthErrorMessage(x);
          render();
        });
      return;
    } else if (D.act === 'resetpw') {
      const emInput = document.querySelector<HTMLInputElement>('[name=e]');
      const em = emInput ? emInput.value.trim() : '';
      if (!em) {
        err = 'Scrivi la tua email, poi premi «Password dimenticata?».';
        authMsg = '';
      } else {
        sendResetEmail(em)
          .then(() => {
            authMsg = 'Se l’email è registrata in Firebase, riceverai un messaggio per reimpostare la password.';
            err = '';
            render();
          })
          .catch((x) => {
            err = firebaseAuthErrorMessage(x);
            render();
          });
        return;
      }
    } else if (D.act === 'seedfb') {
      seedFirestoreSampleData().catch((x) => {
        err = x instanceof Error ? x.message : String(x);
        render();
      });
      return;
    } else if (D.go) {
      page = D.go;
      if (D.go === 'ass') {
        pre = null;
        ae = null;
      }
    } else if (D.pd) {
      pday = Math.min(ND, Math.max(1, (pday || TODAY) + Number(D.pd)));
    } else if (D.act === 'gen') {
      runGen(true);
      ptab = 'turni';
    } else if (D.act === 'pub') {
      setPublished(true);
    } else if (D.act === 'unpub') {
      setPublished(false);
    } else if (D.cl !== undefined) {
      clv = D.cl;
      cle = null;
      cn = null;
      pdfv = false;
      clerr = '';
      cte = false;
    } else if (D.act === 'clnew') {
      cle = 'new';
      clv = null;
      cn = null;
    } else if (D.act === 'cledit') {
      cle = clv;
    } else if (D.act === 'clcancel') {
      cle = null;
    } else if (D.act === 'clclose') {
      clv = null;
      cle = null;
      cn = null;
      pdfv = false;
      clerr = '';
      cte = false;
    } else if (D.act === 'ctedit') {
      cte = true;
    } else if (D.act === 'ctcancel') {
      cte = false;
    } else if (D.act === 'pdfshow') {
      pdfv = !pdfv;
      const c = CL.find((x) => x.id === clv);
      if (pdfv && c?.pdfAttachmentId && !ATT_URL_CACHE[c.pdfAttachmentId]) {
        fetchAttachmentUrl(c.pdfAttachmentId).then((url) => {
          if (url && c.pdfAttachmentId) ATT_URL_CACHE[c.pdfAttachmentId] = url;
          render();
        });
      }
    } else if (D.act === 'pdfdel') {
      const c = CL.find((x) => x.id === clv);
      if (c) {
        if (c.pdfUrl) URL.revokeObjectURL(c.pdfUrl);
        c.pdfUrl = undefined;
        c.pdfAttachmentId = '';
        c.pdfName = '';
        c.pdfSize = 0;
        c.pdfDate = '';
        pdfv = false;
        if (appMode === 'firebase') void saveClientToFirestore(c);
      }
    } else if (D.attopen) {
      const attId = D.attopen;
      fetchAttachmentUrl(attId).then((url) => {
        if (url) ATT_URL_CACHE[attId] = url;
        render();
      });
      return;
    } else if (D.act === 'cnnew') {
      cn = 'new';
    } else if (D.act === 'cncancel') {
      cn = null;
    } else if (D.cne !== undefined) {
      cn = D.cne;
    } else if (D.cnd !== undefined) {
      const c = CL.find((x) => x.id === clv);
      if (c) {
        c.contatti = c.contatti.filter((x) => x.id !== D.cnd);
        if (appMode === 'firebase') void saveClientToFirestore(c);
      }
    } else if (D.tg) {
      toggleG(D.tg);
    } else if (D.act === 'menureset') {
      GR = structuredClone(GR0);
      OPEN = {};
    } else if (D.act === 'fabreset') {
      FB = null;
      if (appMode === 'firebase') void saveWorkRulesToFirestore({ mr: MR, fb: null, pfmax: PFMAX });
    } else if (D.act === 'undo') {
      undoMove();
    } else if (D.act === 'wk1') {
      wkYes();
    } else if (D.act === 'wk0') {
      WKP = null;
    } else if (D.aed) {
      const r = reqs.find((x) => x.id === D.aed);
      if (r) {
        ft = r.kind;
        const pIdx = P.findIndex((p) => p.id === r.personId);
        pre = {
          p: pIdx >= 0 ? pIdx : 0,
          d1: r.startDate,
          d2: r.endDate,
          oa: r.oa,
          ob: r.ob,
          h: r.hours,
          tp: r.permType,
          n: r.note,
        };
        ae = { id: r.id };
        page = 'ass';
        atab = 'req';
        try {
          window.scrollTo(0, 0);
        } catch {
          // ignore
        }
      }
    } else if (D.adel) {
      adelc = D.adel;
    } else if (D.adelok) {
      undoEntry(D.adelok);
      adelc = null;
    } else if (D.adelno) {
      adelc = null;
    } else if (D.act === 'aecancel') {
      ae = null;
      pre = null;
    } else if (D.delmr !== undefined) {
      mreq.splice(Number(D.delmr), 1);
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase') {
        void saveMonthConfigOnly({ monthKey: curMK, gd, pub: Boolean(PUBM[curMK]), nomod, mreq });
      }
    } else if (D.mt) {
      const [d, i] = D.mt.split('-').map(Number);
      if (!MOD[d]) MOD[d] = P.map(() => null);
      MOD[d][i] = MOD[d][i] === 'U' ? 'S' : 'U';
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase' && P[i]) {
        void savePersonShiftInFirestore({
          monthKey: curMK,
          nd: ND,
          person: P[i],
          idx: i,
          R,
          MOD,
          TG,
          pub: Boolean(PUBM[curMK]),
        });
      }
    } else if (D.nav) {
      const [pg, x] = D.nav.split(':');
      page = pg;
      if (D.wsel !== undefined) wsel = Number(D.wsel);
      if (pg === 'pian' && x) ptab = x as typeof ptab;
      if (pg === 'cli' && x) {
        clv = x;
        cle = null;
        cn = null;
        cte = false;
        pdfv = false;
      }
      if (pg === 'ass') atab = 'req';
    } else if (D.dwspan) {
      const id = D.dwspan;
      DWW[id] = DWW[id] === 2 ? 1 : 2;
      saveDashLayout();
    } else if (D.dwmv) {
      const [id, deltaStr] = D.dwmv.split(':');
      const delta = Number(deltaStr);
      const idx = DW.indexOf(id);
      const next = idx + delta;
      if (idx >= 0 && next >= 0 && next < DW.length) {
        [DW[idx], DW[next]] = [DW[next], DW[idx]];
        saveDashLayout();
      }
    } else if (D.act === 'dwreset') {
      DW = [...DW0];
      DWW = {};
      saveDashLayout();
    } else if (D.pt) {
      ptab = D.pt as typeof ptab;
    } else if (D.at) {
      atab = D.at as typeof atab;
    } else if (D.cr) {
      goReq(D.cr);
    } else if (D.ed !== undefined) {
      ed = Number(D.ed);
      page = 'staff';
    } else if (D.ng) {
      page = D.ng;
      nopen = false;
      const unreadIds = myNotifs()
        .filter((x) => !x.read)
        .map((x) => x.id);
      myNotifs().forEach((x) => {
        x.read = true;
      });
      if (appMode === 'firebase') void markNotificationsReadInFirestore(unreadIds);
    } else if (D.act === 'bell') {
      nopen = !nopen;
      if (!nopen) {
        const unreadIds = myNotifs()
          .filter((x) => !x.read)
          .map((x) => x.id);
        myNotifs().forEach((x) => {
          x.read = true;
        });
        if (appMode === 'firebase') void markNotificationsReadInFirestore(unreadIds);
      }
    } else if (D.act === 'print') {
      try {
        window.print();
      } catch {
        // ignore
      }
    } else if (D.delm !== undefined) {
      nomod.splice(Number(D.delm), 1);
      saveCurrentMonthIntoCache();
      if (appMode === 'firebase') {
        void saveMonthConfigOnly({ monthKey: curMK, gd, pub: Boolean(PUBM[curMK]), nomod, mreq });
      }
    } else if (D.deladm) {
      const targetUid = D.deladm;
      if (targetUid && targetUid !== user?.uid) {
        staffAdminErr = '';
        staffAdminMsg = '';
        deleteAdminFromFirestore(targetUid)
          .then(() => {
            staffAdminMsg = 'Ruolo Admin rimosso.';
            render();
          })
          .catch((x) => {
            staffAdminErr = x instanceof Error ? x.message : String(x);
            render();
          });
        return;
      }
    } else if (D.act === 'out') {
      if (appMode === 'firebase' || pendingAuthUser) {
        stopFirebaseSync();
        void logoutFirebase();
      }
      appMode = 'none';
      user = null;
      pendingAuthUser = null;
      authBusy = false;
      err = '';
      authMsg = '';
    } else if (D.ok && D.id) {
      decideRequest(D.id, D.ok === '1');
    } else if (D.w) {
      wsel = Math.min(wkOf(Y, M, ND), Math.max(0, wsel + Number(D.w)));
    } else if (D.new) {
      ft = D.new as RequestKind;
      page = 'ass';
    } else if (D.edit !== undefined) {
      ed = Number(D.edit);
      nw = false;
    } else if (D.act === 'add') {
      const i = P.length;
      const newP: Person = {
        id: `p_${Date.now().toString(36)}`,
        i,
        n: 'Nuovo collega',
        nome: 'Nuovo',
        cognome: 'Collega',
        email: '',
        pt: false,
        act: true,
        mo: 'both',
        cap: 40,
        fm: 208,
        pm: 32,
        s0: 0,
        bo: 0,
        fer: 160,
        per: 32,
        days: [0, 1, 2, 3, 4, 5, 6],
        d: makeDetails('Nuovo', 'Collega'),
      };
      P.push(newP);
      Object.values(R).forEach((row, k) => row.push(isItalianHoliday(Y, M, k + 1) ? 'FES' : '—'));
      ed = i;
      nw = true;
    } else if (D.tog !== undefined) {
      const p = P[Number(D.tog)];
      if (p) {
        p.act = !p.act;
        if (appMode === 'firebase') void savePersonToFirestore(p);
      }
    } else if (D.act === 'cancel') {
      if (nw) {
        P.pop();
        Object.values(R).forEach((row) => row.pop());
      }
      ed = null;
      nw = false;
    } else {
      return;
    }
    render();
  });

  document.addEventListener('change', (e) => {
    const s = e.target as HTMLInputElement | HTMLSelectElement;
    if (!s) return;
    if (s.dataset && s.dataset.m !== undefined && s.value) {
      const [ny, nm] = s.value.split('-').map(Number);
      if (ny && nm) {
        useMonth(ny, nm - 1);
        wsel = 0;
        UNDO = [];
        WKP = null;
        plnote = '';
        cdSel = null;
        pday = null;
        render();
      }
    } else if (s.dataset && s.dataset.d) {
      setCell(Number(s.dataset.d), Number(s.dataset.p), s.value);
      render();
    } else if (s.name === 't' && s.form && s.form.dataset.f === 'ass') {
      ft = s.value as RequestKind;
      render();
    }
  });

  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const formEl = e.target as HTMLFormElement;
    const fdRaw = new FormData(formEl);
    const f = Object.fromEntries(fdRaw) as Record<string, FormDataEntryValue>;
    const k = formEl.dataset.f;

    if (k === 'login') {
      const email = String(f.e || '').trim();
      const pw = String(f.pw || '');
      err = '';
      authMsg = '';
      authBusy = true;
      render();
      loginWithEmail(email, pw)
        .then(() => {
          authBusy = false;
        })
        .catch((x) => {
          authBusy = false;
          err = firebaseAuthErrorMessage(x);
          render();
        });
      return;
    }

    if (k === 'register') {
      const name = String(f.name || '').trim();
      const email = String(f.e || '').trim().toLowerCase();
      const pw = String(f.pw || '');
      const pw2 = String(f.pw2 || '');
      err = '';
      authMsg = '';
      if (!name) {
        err = 'Inserisci nome e cognome.';
        render();
        return;
      }
      if (!email || !email.includes('@')) {
        err = 'Inserisci un indirizzo email valido.';
        render();
        return;
      }
      if (pw.length < 6) {
        err = 'La password deve contenere almeno 6 caratteri.';
        render();
        return;
      }
      if (pw !== pw2) {
        err = 'Le due password non corrispondono.';
        render();
        return;
      }
      authBusy = true;
      render();
      registerWithEmail(email, pw, name)
        .then(({ user: createdUser, verificationSent, verificationError }) => {
          authBusy = false;
          pendingAuthUser = createdUser;
          if (verificationSent) {
            authMsg = 'Account creato! Abbiamo inviato l’email di verifica al tuo indirizzo.';
            err = '';
          } else {
            authMsg = '';
            err = `Account creato su Firebase, ma invio email di verifica non riuscito: ${firebaseAuthErrorMessage(verificationError)}`;
          }
          render();
        })
        .catch((x) => {
          authBusy = false;
          err = firebaseAuthErrorMessage(x);
          render();
        });
      return;
    }

    if (k === 'newadmin') {
      const name = String(f.name || '').trim();
      const email = String(f.e || '').trim().toLowerCase();
      const pw = String(f.pw || '');
      staffAdminErr = '';
      staffAdminMsg = '';
      if (!name || !email || !email.includes('@') || pw.length < 6) {
        staffAdminErr = 'Compila nome, email valida e una password di almeno 6 caratteri.';
        render();
        return;
      }
      authBusy = true;
      render();
      provisionFirebaseUser(email, pw, name)
        .then(async ({ uid, email: normEmail, verificationSent, verificationError }) => {
          await saveAdminToFirestore(uid, normEmail);
          authBusy = false;
          staffAdminMsg = verificationSent
            ? `Utente Admin ${normEmail} creato (UID: ${uid}). L’utente deve cliccare il link di verifica inviato alla sua email prima di accedere come Responsabile.`
            : `Utente Admin ${normEmail} creato (UID: ${uid}), ma invio email automatico non riuscito (${firebaseAuthErrorMessage(verificationError)}). Al primo accesso potrà reinviare la verifica.`;
          render();
        })
        .catch((x) => {
          authBusy = false;
          const code = (x as { code?: string })?.code || '';
          staffAdminErr =
            code === 'auth/email-already-in-use'
              ? 'Questa email è già registrata su Firebase Auth.'
              : firebaseAuthErrorMessage(x);
          render();
        });
      return;
    }

    if (k === 'staff' && ed !== null) {
      const p = P[ed];
      if (p) {
        p.nome = String(f.nome || '').trim() || p.nome;
        p.cognome = String(f.cognome || '').trim();
        p.n = p.cognome ? `${p.nome} ${p.cognome[0].toUpperCase()}.` : p.nome;
        DKEYS.forEach((dk) => {
          if (f[dk] !== undefined) p.d[dk] = String(f[dk]).trim();
        });
        p.d.cf = (p.d.cf || '').toUpperCase();
        p.email = String(f.e || p.email).trim().toLowerCase();
        p.pt = f.pt === '1';
        p.mo = (String(f.mo || 'both') as Person['mo']);
        p.cap = Number(f.cap) || p.cap;
        p.days = [0, 1, 2, 3, 4, 5, 6].filter((d) => f[`d${d}`]);
        if (!p.days.length) p.days = [1, 2, 3, 4, 5];
        p.fer = Number(f.fer ?? p.fer);
        p.per = Number(f.per ?? p.per);
        p.fm = Number(f.fm ?? p.fm) || 0;
        p.pm = Number(f.pm ?? p.pm) || 0;
        p.s0 = Number(f.s0 ?? 0) || 0;
        if (appMode === 'firebase') {
          void savePersonToFirestore(p);
          const fbpw = String(f.fbpw || '');
          if (fbpw.length >= 6) {
            staffAdminErr = '';
            staffAdminMsg = '';
            void provisionFirebaseUser(p.email, fbpw, `${p.nome} ${p.cognome}`.trim())
              .then(() => {
                staffAdminMsg = `Account Firebase creato per ${p.email}. Email di verifica inviata al collega.`;
                render();
              })
              .catch((x) => {
                staffAdminErr = `Scheda salvata, ma creazione accesso Firebase non riuscita: ${firebaseAuthErrorMessage(x)}`;
                render();
              });
          }
        }
      }
      ed = null;
      nw = false;
    }

    if (k === 'mreq') {
      mferr = '';
      const a = String(f.a || '');
      const b = f.b && String(f.b) >= a ? String(f.b) : a;
      if (!a) {
        mferr = 'Indica la data iniziale.';
      } else {
        const x = parseYMD(a);
        const y = parseYMD(b);
        const prevY = Y;
        const prevM = M;
        const pIdx = Number(f.p);
        let cy = x.y;
        let cm = x.m;
        while (cy < y.y || (cy === y.y && cm <= y.m)) {
          useMonth(cy, cm);
          const ndM = daysInMonth(cy, cm);
          const entry: ModeRequest = {
            p: pIdx,
            personId: P[pIdx]?.id,
            m: String(f.md) === 'S' ? 'S' : 'U',
            a: cy === x.y && cm === x.m ? x.d : 1,
            b: cy === y.y && cm === y.m ? y.d : ndM,
            n: String(f.n || ''),
          };
          mreq.push(entry);
          if (gd) {
            for (let d = entry.a; d <= entry.b; d++) {
              if (isItalianHoliday(cy, cm, d) || !MOD[d] || !H[R[d][entry.p]]) continue;
              MOD[d][entry.p] = entry.m;
              if (entry.m === 'S') rebalanceDayMode(cy, cm, d, R, MOD, P, MR, mreq);
            }
          }
          saveCurrentMonthIntoCache();
          if (appMode === 'firebase') {
            if (gd) {
              void saveMonthToFirestore({
                monthKey: curMK,
                nd: ND,
                people: P,
                R,
                MOD,
                TG,
                gd,
                pub: Boolean(PUBM[curMK]),
                nomod,
                mreq,
              });
            } else {
              void saveMonthConfigOnly({
                monthKey: curMK,
                gd,
                pub: Boolean(PUBM[curMK]),
                nomod,
                mreq,
              });
            }
          }
          cm++;
          if (cm > 11) {
            cm = 0;
            cy++;
          }
        }
        useMonth(prevY, prevM);
        if (P[pIdx]) {
          pushNotify(
            P[pIdx].email,
            `${String(f.md) === 'S' ? 'Smart working' : 'Presenza in ufficio'} registrata ${a === b ? `il ${fd(a)}` : `dal ${fd(a)} al ${fd(b)}`}`,
            'cal'
          );
        }
      }
    }

    if (k === 'mrule') {
      (['F', 'S', 'D'] as const).forEach((t) => {
        MR[t] = {
          u: Math.max(0, Math.min(12, Math.round(Number(f[`${t}u`]) || 0))),
          s: Math.max(0, Math.min(12, Math.round(Number(f[`${t}s`]) || 0))),
        };
      });
      if (appMode === 'firebase') void saveWorkRulesToFirestore({ mr: MR, fb: FB, pfmax: PFMAX });
    }

    if (k === 'fab') {
      FB = { F: [], S: [], D: [] };
      (['F', 'S', 'D'] as const).forEach((t) => {
        for (let i = 0; i < 24; i++) {
          FB![t].push(Math.max(0, Math.min(12, Math.round(Number(f[`${t}${i}`]) || 0))));
        }
      });
      if (appMode === 'firebase') void saveWorkRulesToFirestore({ mr: MR, fb: FB, pfmax: PFMAX });
    }

    if (k === 'fabr') {
      if (!FB) FB = { F: defaultProfile('F'), S: defaultProfile('S'), D: defaultProfile('D') };
      const a = toMin(String(f.da || '09:00'));
      const b = toMin(String(f.a || '21:00'));
      const mn = Math.max(0, Math.min(12, Math.round(Number(f.mn) || 0)));
      const targets = String(f.t) === 'X' ? (['F', 'S', 'D'] as const) : ([String(f.t)] as ('F' | 'S' | 'D')[]);
      targets.forEach((t) => {
        for (let i = 0; i < 24; i++) {
          const m = 540 + 30 * i;
          if (m >= a && m < b) FB![t][i] = mn;
        }
      });
      if (appMode === 'firebase') void saveWorkRulesToFirestore({ mr: MR, fb: FB, pfmax: PFMAX });
    }

    if (k === 'pfmax') {
      PFMAX = Math.max(1, Number(f.mx) || 2);
      if (appMode === 'firebase') void saveWorkRulesToFirestore({ mr: MR, fb: FB, pfmax: PFMAX });
    }

    if (k === 'mod') {
      const pIdx = Number(f.p);
      const days = String(f.days || '')
        .split(/[ ,]+/)
        .map(Number)
        .filter((n) => n >= 1 && n <= ND);
      if (days.length) {
        nomod.push({ p: pIdx, personId: P[pIdx]?.id, m: String(f.m), days });
        saveCurrentMonthIntoCache();
        if (appMode === 'firebase') {
          void saveMonthConfigOnly({ monthKey: curMK, gd, pub: Boolean(PUBM[curMK]), nomod, mreq });
        }
      }
    }

    if (k === 'prof' && user && !user.isAdmin) {
      const p = P[user.i];
      if (p) {
        const patch: Partial<PersonDetails> = {};
        (['cell', 'tel', 'emailP', 'via', 'cp', 'citta', 'prov', 'emNome', 'emRel', 'emTel'] as (keyof PersonDetails)[]).forEach((dk) => {
          if (f[dk] !== undefined) {
            const val = String(f[dk]).trim();
            p.d[dk] = val;
            patch[dk] = val;
          }
        });
        if (appMode === 'firebase') {
          void updateMyContactsInFirestore(p.id, patch, p.d);
        }
        pushNotify('__ADMIN__', `${p.n} ha aggiornato i propri contatti`, 'staff');
      }
    }

    if (k === 'ctr') {
      const c = CL.find((x) => x.id === clv);
      if (c) {
        CTKEYS.forEach((ck) => {
          (c[ck] as string) = String(f[ck] || '').trim();
        });
        cte = false;
        if (appMode === 'firebase') void saveClientToFirestore(c);
      }
    }

    if (k === 'cli') {
      const isNew = cle === 'new';
      const c: ClientRecord = isNew
        ? ({ id: `cli_${Date.now().toString(36)}`, contatti: [] } as unknown as ClientRecord)
        : CL.find((x) => x.id === cle)!;
      if (c) {
        CKEYS.forEach((ck) => {
          (c[ck] as string) = String(f[ck] || '').trim();
        });
        if (isNew) CL.push(c);
        clv = c.id;
        cle = null;
        if (appMode === 'firebase') void saveClientToFirestore(c);
      }
    }

    if (k === 'cnt') {
      const c = CL.find((x) => x.id === clv);
      if (c) {
        const isNew = cn === null || cn === 'new';
        const o: ClientContact = isNew
          ? { id: `cn_${Date.now().toString(36)}`, nome: '', cognome: '', ruolo: '', reparto: '', area: '', email: '', cell: '', tel: '', note: '', princ: false }
          : c.contatti.find((x) => x.id === cn)!;
        if (o) {
          (['nome', 'cognome', 'ruolo', 'reparto', 'area', 'email', 'cell', 'tel', 'note'] as (keyof ClientContact)[]).forEach((ck) => {
            (o[ck] as string) = String(f[ck] || '').trim();
          });
          o.princ = Boolean(f.princ);
          if (o.princ) c.contatti.forEach((x) => { if (x !== o) x.princ = false; });
          if (isNew) c.contatti.push(o);
          cn = null;
          if (appMode === 'firebase') void saveClientToFirestore(c);
        }
      }
    }

    if (k === 'clpdf') {
      const c = CL.find((x) => x.id === clv);
      const fl = f.pdf as File | undefined;
      clerr = '';
      if (!fl || !fl.size) clerr = 'Seleziona un file PDF.';
      else if (!(fl.type === 'application/pdf' || /\.pdf$/i.test(fl.name))) clerr = 'Il file deve essere un PDF.';
      else if (appMode === 'firebase' && fl.size > 600_000) {
        clerr = 'Il file supera il limite di 600 KB per il salvataggio su Firestore.';
      } else if (fl.size > 10e6) {
        clerr = 'Il file supera i 10 MB.';
      } else if (c) {
        if (appMode === 'firebase' && user) {
          const rd = new FileReader();
          rd.onload = async () => {
            const dataUrl = String(rd.result || '');
            const attId = await uploadAttachmentToFirestore({
              ownerEmail: user!.e,
              scope: 'client',
              name: fl.name,
              mimeType: 'application/pdf',
              size: fl.size,
              dataUrl,
            });
            ATT_URL_CACHE[attId] = dataUrl;
            c.pdfAttachmentId = attId;
            c.pdfName = fl.name;
            c.pdfSize = fl.size;
            c.pdfDate = new Date().toISOString().slice(0, 10);
            c.pdfUrl = dataUrl;
            pdfv = false;
            await saveClientToFirestore(c);
            render();
          };
          rd.readAsDataURL(fl);
          return;
        } else {
          if (c.pdfUrl) URL.revokeObjectURL(c.pdfUrl);
          c.pdfName = fl.name;
          c.pdfSize = fl.size;
          c.pdfDate = new Date().toISOString().slice(0, 10);
          c.pdfUrl = URL.createObjectURL(fl);
          pdfv = false;
        }
      }
    }

    if (k === 'ass' && user) {
      const adm = user.isAdmin;
      const pIdx = adm ? Number(f.p) : user.i;
      const person = P[pIdx];
      const t = String(f.t) as RequestKind;
      const a = String(f.a || '');
      const b = f.b && String(f.b) >= a ? String(f.b) : a;
      ferr = '';
      pferr = '';
      pre = null;

      if (!person) {
        ferr = 'Scheda collega non trovata.';
        render();
        return;
      }

      const oa = String(f.oa || '');
      const ob = String(f.ob || '');
      let hh: number | null = null;
      if (['ferie', 'permesso', 'disp'].includes(t) && (oa || ob)) {
        if (!oa || !ob) ferr = 'Indica sia l’ora iniziale sia quella finale, oppure lascia vuoti entrambi i campi.';
        else if (ob <= oa) ferr = 'L’ora finale deve seguire quella iniziale.';
        else hh = Math.round(((toMin(ob) - toMin(oa)) / 60) * 100) / 100;
      }

      const x = a ? parseYMD(a) : null;
      const y = b ? parseYMD(b) : null;
      if (!a || !x || !y) {
        ferr = 'Indica la data.';
      } else if (!ferr && t !== 'ferie' && (x.y !== y.y || x.m !== y.m)) {
        ferr = 'Per questa tipologia usa date comprese all’interno di un solo mese.';
      } else if (!ferr && t === 'cambio' && (!oa || !ob || ob <= oa)) {
        ferr = 'Indica un intervallo orario valido: l’ora finale deve seguire quella iniziale.';
      }

      if (ferr) {
        pre = { p: pIdx, d1: a, d2: b, oa, ob, h: Number(f.h || 1), tp: String(f.tp || ''), n: String(f.n || '') };
        render();
        return;
      }

      let oldKeep: Partial<WorkRequest> | null = null;
      if (ae) {
        oldKeep = undoEntry(ae.id, true);
        ae = null;
      }

      const fl = f.f as File | undefined;
      if (fl && fl.size && fl.size > 600_000) {
        ferr = 'Allegato troppo grande: massimo 600 KB per Firestore.';
        render();
        return;
      }

      const targetDir = (t === 'cambio' || t === 'modo')
        ? (DIR.find((d) => d.id === String(f.q)) || P.find((p) => p.id === String(f.q)))
        : null;
      const targetEmail = targetDir ? (P.find((p) => p.id === targetDir.id)?.email || '') : '';

      const finalize = async (attId = '', attName = '', attSize = 0, attType = '', attUrl = '') => {
        const isSwap = t === 'cambio' || t === 'modo';
        const mk = monthKeyOf(x!.y, x!.m);
        const newReq: WorkRequest = {
          id: `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          kind: t,
          personId: person.id,
          p: pIdx,
          authorEmail: person.email.toLowerCase(),
          authorName: person.n,
          targetPersonId: targetDir?.id || '',
          q: DIR.findIndex((d) => d.id === targetDir?.id),
          targetEmail: targetEmail.toLowerCase(),
          targetName: targetDir?.n || '',
          monthKey: mk,
          startDate: a,
          endDate: b,
          oa: t === 'cambio' || (['ferie', 'permesso', 'disp'].includes(t) && hh !== null) ? oa : '',
          ob: t === 'cambio' || (['ferie', 'permesso', 'disp'].includes(t) && hh !== null) ? ob : '',
          hours:
            t === 'straord' || t === 'recup'
              ? Math.min(8, Math.max(1, Number(f.h) || 1))
              : t === 'ferie' || t === 'permesso' || t === 'disp'
                ? hh || 8
                : 8,
          ded: 0,
          permType: t === 'permesso' ? String(f.tp || '') : '',
          dispKind: t === 'disp' ? String(f.k || 'no') : '',
          note: String(f.n || ''),
          attachmentId: attId || oldKeep?.attachmentId || '',
          attachmentName: attName || oldKeep?.attachmentName || '',
          attachmentSize: attSize || oldKeep?.attachmentSize || 0,
          attachmentType: attType || oldKeep?.attachmentType || '',
          attachmentUrl: attUrl || oldKeep?.attachmentUrl,
          status: isSwap ? 'attesa collega' : 'attesa admin',
        };

        if (t === 'ferie') {
          const dd: Record<string, number> = {};
          reqs
            .filter((z) => z.kind === 'ferie' && z.status !== 'rifiutata' && z.personId !== person.id)
            .forEach((z) =>
              workingDaysBetween(z.startDate, z.endDate).forEach((s) => {
                dd[s] = (dd[s] || 0) + 1;
              })
            );
          if (workingDaysBetween(a, b).some((s) => (dd[s] || 0) >= PFMAX)) {
            pferr = 'Attenzione: in alcuni giorni il limite di persone in ferie è già raggiunto. La richiesta è stata inviata comunque.';
          }
        }

        if (appMode === 'firebase') {
          const createdId = await createRequestInFirestore(newReq);
          newReq.id = createdId;
        }
        reqs.push(newReq);

        if (adm) {
          decideRequest(newReq.id, true);
        } else {
          pushNotify(
            isSwap && targetEmail ? targetEmail : '__ADMIN__',
            `${person.n} ha inviato: ${rdesc(newReq)}`
          );
        }
        render();
      };

      if (fl && fl.size) {
        const rd = new FileReader();
        rd.onload = async () => {
          const dataUrl = String(rd.result || '');
          let attId = '';
          if (appMode === 'firebase') {
            attId = await uploadAttachmentToFirestore({
              ownerEmail: person.email,
              scope: 'request',
              name: fl.name,
              mimeType: fl.type || 'application/octet-stream',
              size: fl.size,
              dataUrl,
            });
            ATT_URL_CACHE[attId] = dataUrl;
          }
          await finalize(attId, fl.name, fl.size, fl.type || '', dataUrl);
        };
        rd.readAsDataURL(fl);
        return;
      }
      void finalize();
      return;
    }

    render();
  });

  // Drag & Drop for Shifts
  const ddEl = (e: Event) => (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-dd]');
  const ddm = (t: string) => {
    const m = document.querySelector('#ddm');
    if (m) m.textContent = t;
  };
  document.addEventListener('dragstart', (e) => {
    const c = ddEl(e);
    if (!c || c.getAttribute('draggable') !== 'true') return;
    DR = c.dataset.dd!.split('-').map(Number) as [number, number];
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', c.dataset.dd!);
    }
    c.classList.add('drg');
  });
  document.addEventListener('dragend', () => {
    DR = null;
    document.querySelectorAll('.drg,.ov-ok,.ov-no').forEach((x) => x.classList.remove('drg', 'ov-ok', 'ov-no'));
    ddm('Trascina un turno su un’altra cella.');
  });
  document.addEventListener('dragover', (e) => {
    const c = ddEl(e);
    if (!c || !DR) return;
    const [t, j] = c.dataset.dd!.split('-').map(Number);
    const v = dropCheck(DR[0], DR[1], t, j);
    c.classList.toggle('ov-ok', Boolean(v.ok));
    c.classList.toggle('ov-no', !v.ok);
    ddm(v.ok ? `Rilascia per ${v.act}.` : v.msg);
    if (v.ok) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    }
  });
  document.addEventListener('dragleave', (e) => {
    const c = ddEl(e);
    if (c) c.classList.remove('ov-ok', 'ov-no');
  });
  document.addEventListener('drop', (e) => {
    const c = ddEl(e);
    if (!c || !DR) return;
    e.preventDefault();
    const [t, j] = c.dataset.dd!.split('-').map(Number);
    doDrop(DR[0], DR[1], t, j);
    DR = null;
    render();
  });

  // Drag & Drop for Sidebar Menu
  const mclr = () =>
    document.querySelectorAll('.drg,.mdb,.mda,.mdi').forEach((x) => x.classList.remove('drg', 'mdb', 'mda', 'mdi'));
  const mt = (e: Event) => (e.target as HTMLElement | null)?.closest<HTMLElement>('aside [data-mg],aside [data-mi]');
  document.addEventListener('dragstart', (e) => {
    const b = mt(e);
    if (!b) return;
    MD = b.dataset.mi ? { t: 'i', id: b.dataset.mi } : { t: 'g', id: b.dataset.mg! };
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', MD.id);
    }
    b.classList.add('drg');
  });
  document.addEventListener('dragover', (e) => {
    if (!MD) return;
    const t = mt(e);
    if (!t) return;
    e.preventDefault();
    mclr();
    const r = t.getBoundingClientRect();
    const af = e.clientY > r.top + r.height / 2;
    const isG = t.dataset.mi === undefined;
    t.classList.add(MD.t === 'i' && isG ? 'mdi' : af ? 'mda' : 'mdb');
  });
  document.addEventListener('drop', (e) => {
    if (!MD) return;
    const t = mt(e);
    if (!t) return;
    e.preventDefault();
    const r = t.getBoundingClientRect();
    const af = e.clientY > r.top + r.height / 2;
    moveMenu(MD, t.dataset.mi ? { t: 'i', id: t.dataset.mi } : { t: 'g', id: t.dataset.mg! }, af);
    MD = null;
    mclr();
    render();
  });
  document.addEventListener('dragend', () => {
    MD = null;
    mclr();
  });

  // Live 2D Pointer Drag & Drop for Dashboard Boxes (works side-by-side & cross-row, mouse + touch)
  interface DashDragState {
    card: HTMLElement;
    grid: HTMLElement;
    clone: HTMLElement | null;
    startX: number;
    startY: number;
    rect: DOMRect;
    active: boolean;
    pointerId: number;
    lastTargetId: string;
    lastSwapAt: number;
  }
  let dashDrag: DashDragState | null = null;

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const t = e.target as HTMLElement | null;
    if (!t || t.closest('button, a, input, select, textarea, [data-nav]')) return;
    const head = t.closest<HTMLElement>('.dw-head');
    const card = (e.pointerType === 'mouse' ? t.closest<HTMLElement>('.card.dw') : head?.closest<HTMLElement>('.card.dw')) || null;
    if (!card) return;
    const grid = card.closest<HTMLElement>('.dwg');
    if (!grid) return;

    dashDrag = {
      card,
      grid,
      clone: null,
      startX: e.clientX,
      startY: e.clientY,
      rect: card.getBoundingClientRect(),
      active: false,
      pointerId: e.pointerId,
      lastTargetId: '',
      lastSwapAt: 0,
    };
  });

  document.addEventListener('pointermove', (e) => {
    if (!dashDrag || e.pointerId !== dashDrag.pointerId) return;
    const dx = e.clientX - dashDrag.startX;
    const dy = e.clientY - dashDrag.startY;

    if (!dashDrag.active) {
      if (Math.hypot(dx, dy) < 6) return;
      dashDrag.active = true;
      window.getSelection()?.removeAllRanges();
      const clone = dashDrag.card.cloneNode(true) as HTMLElement;
      clone.classList.add('dw-floating');
      clone.style.left = `${dashDrag.rect.left}px`;
      clone.style.top = `${dashDrag.rect.top}px`;
      clone.style.width = `${dashDrag.rect.width}px`;
      clone.style.height = `${dashDrag.rect.height}px`;
      document.body.appendChild(clone);
      dashDrag.clone = clone;
      dashDrag.card.classList.add('dw-placeholder');
      document.body.classList.add('dw-dragging');
    }

    if (dashDrag.clone) {
      dashDrag.clone.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.015)`;
    }

    const cards = [...dashDrag.grid.querySelectorAll<HTMLElement>('.card.dw')];
    const hovered = cards.find((c) => {
      if (c === dashDrag!.card) return false;
      const r = c.getBoundingClientRect();
      return e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6;
    });

    if (hovered) {
      const targetId = hovered.dataset.dw || '';
      const now = performance.now();
      if (targetId === dashDrag.lastTargetId && now - dashDrag.lastSwapAt < 180) return;

      const fromIdx = cards.indexOf(dashDrag.card);
      const toIdx = cards.indexOf(hovered);
      if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
        if (fromIdx < toIdx) {
          dashDrag.grid.insertBefore(dashDrag.card, hovered.nextSibling);
        } else {
          dashDrag.grid.insertBefore(dashDrag.card, hovered);
        }
        dashDrag.lastTargetId = targetId;
        dashDrag.lastSwapAt = now;
      }
    } else {
      dashDrag.lastTargetId = '';
    }
  });

  const finishDashDrag = (e: PointerEvent) => {
    if (!dashDrag || e.pointerId !== dashDrag.pointerId) return;
    const wasActive = dashDrag.active;
    if (wasActive) {
      const nextOrder = [...dashDrag.grid.querySelectorAll<HTMLElement>('.card.dw')]
        .map((el) => el.dataset.dw || '')
        .filter((id) => DW0.includes(id));
      if (nextOrder.length === DW0.length) {
        DW = nextOrder;
        saveDashLayout();
      }
      dashDrag.clone?.remove();
      dashDrag.card.classList.remove('dw-placeholder');
      document.body.classList.remove('dw-dragging');
    }
    dashDrag = null;
    if (wasActive) render();
  };

  document.addEventListener('pointerup', finishDashDrag);
  document.addEventListener('pointercancel', finishDashDrag);
}

function firebaseAuthErrorMessage(x: unknown): string {
  const code = (x as { code?: string })?.code || '';
  const rawMsg = (x as { message?: string })?.message || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Provider Email/Password non ancora attivo su Firebase. Apri Firebase Console → Authentication → Sign-in method → Email/Password e abilitalo, poi riprova.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Questa email è già registrata su Firebase. Usa la scheda «Accedi» o «Password dimenticata?».';
  }
  if (code === 'auth/weak-password') {
    return 'La password deve contenere almeno 6 caratteri.';
  }
  if (code === 'auth/invalid-email') {
    return 'Inserisci un indirizzo email valido.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Firebase ha limitato temporaneamente gli invii email (auth/too-many-requests). Attendi 1–2 minuti, oppure controlla se una mail precedente è finita in Spam/Quarantena.';
  }
  if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
    return `Dominio di reindirizzamento non autorizzato in Firebase Authentication (${code}). Verifica i domini autorizzati in Firebase Console.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Errore di rete verso Firebase (auth/network-request-failed). Verifica la connessione e riprova.';
  }
  if (code === 'auth/quota-exceeded') {
    return 'Quota giornaliera invio email Firebase esaurita (auth/quota-exceeded). Riprova più tardi o configura un SMTP personalizzato in Firebase Console.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Email o password non corretti.';
  }
  if (code) {
    return `Errore Firebase (${code})${rawMsg ? `: ${rawMsg}` : ''}`;
  }
  return rawMsg || 'Operazione non riuscita. Verifica i dati e riprova.';
}

async function enterFirebaseApp(fbUser: User): Promise<void> {
  pendingAuthUser = null;
  appMode = 'firebase';
  const isAdmin = await checkIsAdmin(fbUser);
  const em = (fbUser.email || '').toLowerCase();
  user = {
    mode: 'firebase',
    uid: fbUser.uid,
    i: isAdmin ? -1 : 0,
    n: fbUser.displayName || (isAdmin ? 'Responsabile turni' : em.split('@')[0]),
    e: em,
    isAdmin,
  };
  err = '';
  authMsg = '';
  page = '';
  startFirebaseSyncForUser(user);
  render();
}

export function initApp(): () => void {
  applySavedTheme();
  loadDashLayout();
  setupEventListeners();
  watchAuth(async (fbUser) => {
    authReady = true;
    authBusy = false;
    if (!fbUser) {
      stopFirebaseSync();
      pendingAuthUser = null;
      if (appMode === 'firebase') {
        appMode = 'none';
        user = null;
      }
      render();
      return;
    }
    if (!fbUser.emailVerified) {
      stopFirebaseSync();
      appMode = 'none';
      user = null;
      pendingAuthUser = fbUser;
      render();
      return;
    }
    await enterFirebaseApp(fbUser);
  });
  render();
  return () => render();
}

