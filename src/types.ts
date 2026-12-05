export type WorkModePref = 'both' | 'office' | 'smart';
export type DayMode = 'U' | 'S' | '';

export interface PersonDetails {
  cf: string;
  nasc: string;
  luogoN: string;
  cell: string;
  tel: string;
  emailP: string;
  via: string;
  cp: string;
  citta: string;
  prov: string;
  emNome: string;
  emRel: string;
  emTel: string;
  mat: string;
  ass: string;
  ctr: string;
  scad: string;
  qual: string;
  liv: string;
  sede: string;
  rep: string;
  note: string;
}

export interface Person {
  id: string;
  i: number;
  n: string;
  nome: string;
  cognome: string;
  email: string;
  pt: boolean;
  act: boolean;
  mo: WorkModePref;
  cap: number;
  fm: number;
  pm: number;
  s0: number;
  bo: number;
  fer: number;
  per: number;
  days: number[];
  d: PersonDetails;
}

export interface DirectoryEntry {
  id: string;
  idx: number;
  n: string;
  act: boolean;
  pt: boolean;
  mo: WorkModePref;
}

export interface AvoidConstraint {
  p: number;
  personId?: string;
  m: string;
  days: number[];
}

export interface ModeRequest {
  p: number;
  personId?: string;
  m: 'U' | 'S';
  a: number;
  b: number;
  n?: string;
}

export type RequestKind =
  | 'ferie'
  | 'permesso'
  | 'cambio'
  | 'modo'
  | 'disp'
  | 'indisp'
  | 'straord'
  | 'recup'
  | 'bo';

export type RequestStatus =
  | 'attesa admin'
  | 'attesa collega'
  | 'approvata'
  | 'rifiutata'
  | 'non valida';

export interface AttachmentMeta {
  id?: string;
  name: string;
  size: number;
  type: string;
  url?: string;
}

export interface WorkRequest {
  id: string;
  kind: RequestKind;
  personId: string;
  p: number;
  authorEmail: string;
  authorName: string;
  targetPersonId: string;
  q: number;
  targetEmail: string;
  targetName: string;
  monthKey: string;
  startDate: string;
  endDate: string;
  oa: string;
  ob: string;
  hours: number;
  ded: number;
  permType: string;
  dispKind: string;
  note: string;
  attachmentId: string;
  attachmentName: string;
  attachmentSize: number;
  attachmentType: string;
  attachmentUrl?: string;
  status: RequestStatus;
}

export interface ClientContact {
  id: string;
  nome: string;
  cognome: string;
  ruolo: string;
  reparto: string;
  area: string;
  email: string;
  cell: string;
  tel: string;
  note: string;
  princ: boolean;
}

export interface ClientRecord {
  id: string;
  rs: string;
  nc: string;
  piva: string;
  cfs: string;
  sdi: string;
  pec: string;
  sett: string;
  tipo: string;
  stato: string;
  via: string;
  cp: string;
  citta: string;
  prov: string;
  naz: string;
  tel: string;
  email: string;
  web: string;
  note: string;
  contr: string;
  ctipo: string;
  cstato: string;
  cogg: string;
  cstip: string;
  ci: string;
  cfn: string;
  cdur: string;
  rinn: string;
  cprea: string;
  cdisd: string;
  cimp: string;
  cfatt: string;
  cpag: string;
  cterm: string;
  cpen: string;
  sla: string;
  ckpi: string;
  orari: string;
  cvol: string;
  csede: string;
  cmod: string;
  crefc: string;
  ref: string;
  cclau: string;
  cnote: string;
  contatti: ClientContact[];
  pdfAttachmentId?: string;
  pdfName?: string;
  pdfSize?: number;
  pdfDate?: string;
  pdfUrl?: string;
}

export interface ModeRules {
  F: { u: number; s: number };
  S: { u: number; s: number };
  D: { u: number; s: number };
}

export interface CoverageMatrix {
  F: number[];
  S: number[];
  D: number[];
}

export interface NotificationItem {
  id: string;
  toEmail: string;
  text: string;
  go: string;
  read: boolean;
  timeLabel: string;
}

export interface MonthState {
  monthKey: string;
  R: Record<number, string[]>;
  MOD: Record<number, (DayMode | null)[]>;
  TG: Record<string, string>;
  nomod: AvoidConstraint[];
  mreq: ModeRequest[];
  gd: boolean;
  pub: boolean;
}

export interface AppUser {
  mode: 'firebase';
  uid?: string;
  i: number; // -1 for admin, >=0 for colleague index
  personId?: string;
  n: string;
  e: string;
  isAdmin: boolean;
}

export interface AdminEntry {
  uid: string;
  email: string;
  role: 'admin';
}

