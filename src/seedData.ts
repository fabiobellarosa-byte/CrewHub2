import type { ClientRecord, ModeRules, Person, PersonDetails } from './types';

export const DKEYS: (keyof PersonDetails)[] = [
  'cf', 'nasc', 'luogoN', 'cell', 'tel', 'emailP', 'via', 'cp', 'citta', 'prov',
  'emNome', 'emRel', 'emTel', 'mat', 'ass', 'ctr', 'scad', 'qual', 'liv', 'sede', 'rep', 'note',
];

export const makeDetails = (nome: string, cognome: string): PersonDetails => {
  const d = {} as PersonDetails;
  DKEYS.forEach((k) => {
    d[k] = '';
  });
  d.rep = 'Customer care Compass Mediobanca';
  void nome;
  void cognome;
  return d;
};

const SEED_RAW: [string, string, string, boolean][] = [
  ['Stefania', 'Balzarotti', 'Stefania B.', true],
  ['Roberto', 'Caputo', 'Roberto C.', false],
  ['Simone', 'Nava', 'Simone N.', false],
  ['Giovanni Joshua', 'Cro', 'Giovanni J. C.', false],
  ['Pietro', 'Fatebene', 'Pietro F.', false],
  ['Carolina', 'Crosa', 'Carolina C.', false],
  ['Serena', 'Ghezzi', 'Serena G.', false],
  ['Liliana', 'Tasic', 'Liliana T.', false],
];

export function createSeedPeople(): Person[] {
  return SEED_RAW.map(([nome, cognome, shortName, pt], i) => ({
    id: `p_${i + 1}`,
    i,
    n: shortName,
    nome,
    cognome,
    email: `${nome.split(' ')[0].toLowerCase()}@azienda.it`,
    pt,
    act: true,
    mo: 'both',
    cap: pt ? 24 : 40,
    fm: 208,
    pm: 32,
    s0: 0,
    bo: 0,
    fer: 160,
    per: 32,
    days: pt ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5, 6],
    d: makeDetails(nome, cognome),
  }));
}

export function createSeedClients(): ClientRecord[] {
  return [
    {
      id: 'cli_1',
      rs: 'Compass Mediobanca',
      nc: '',
      piva: '',
      cfs: '',
      sdi: '',
      pec: '',
      sett: '',
      tipo: 'Azienda',
      stato: 'Attivo',
      via: '',
      cp: '',
      citta: '',
      prov: '',
      naz: 'Italia',
      tel: '',
      email: '',
      web: '',
      note: 'Servizio di customer care.',
      contr: '',
      ctipo: '',
      cstato: '',
      cogg: '',
      cstip: '',
      ci: '',
      cfn: '',
      cdur: '',
      rinn: '',
      cprea: '',
      cdisd: '',
      cimp: '',
      cfatt: '',
      cpag: '',
      cterm: '',
      cpen: '',
      sla: '',
      ckpi: '',
      orari: 'Lun-ven 9:00-21:00, sabato 9:00-21:00, domenica 10:30-20:00',
      cvol: '',
      csede: '',
      cmod: 'Giorni feriali: 3 persone in ufficio e 3 in smart working. Sabato e domenica: tutti in smart working.',
      crefc: '',
      ref: '',
      cclau: '',
      cnote: '',
      contatti: [],
    },
  ];
}

export const DEFAULT_MR: ModeRules = {
  F: { u: 3, s: 3 },
  S: { u: 0, s: 3 },
  D: { u: 0, s: 1 },
};
