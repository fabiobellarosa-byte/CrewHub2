import {
  addDoc,
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  handleFirestoreError,
  onSnapshot,
  OperationType,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from './firebase';
import { createSeedClients, createSeedPeople, DEFAULT_MR, DKEYS } from './seedData';
import type {
  AdminEntry,
  AvoidConstraint,
  ClientRecord,
  CoverageMatrix,
  DayMode,
  DirectoryEntry,
  ModeRequest,
  ModeRules,
  NotificationItem,
  Person,
  PersonDetails,
  WorkRequest,
} from './types';

const clampStr = (s: unknown, max: number): string => String(s ?? '').trim().slice(0, max);

const sanitizeDetails = (d: Partial<PersonDetails>): PersonDetails => {
  const out = {} as PersonDetails;
  DKEYS.forEach((k) => {
    const max = k === 'note' ? 500 : k === 'emailP' || k === 'via' || k === 'rep' ? 120 : 80;
    out[k] = clampStr(d[k] ?? '', max);
  });
  return out;
};

const toShiftMaps = (
  nd: number,
  idx: number,
  R: Record<number, string[]>,
  MOD: Record<number, (DayMode | null)[]>,
  TG: Record<string, string>
) => {
  const codes: Record<string, string> = {};
  const modes: Record<string, string> = {};
  const tags: Record<string, string> = {};
  for (let d = 1; d <= nd; d++) {
    const k = String(d);
    codes[k] = (R[d] && R[d][idx]) || '—';
    const md = MOD[d] && MOD[d][idx];
    if (md) modes[k] = md;
    const tg = TG[`${d}-${idx}`];
    if (tg) tags[k] = clampStr(tg, 120);
  }
  return { codes, modes, tags };
};

export async function seedFirestoreSampleData(): Promise<void> {
  const people = createSeedPeople();
  const clients = createSeedClients();
  try {
    const batch = writeBatch(db);
    people.forEach((p, idx) => {
      batch.set(doc(db, 'people', p.id), {
        idx,
        n: p.n,
        nome: p.nome,
        cognome: p.cognome,
        email: p.email.toLowerCase(),
        pt: p.pt,
        act: p.act,
        mo: p.mo,
        cap: p.cap,
        fm: p.fm,
        pm: p.pm,
        s0: p.s0,
        bo: p.bo,
        fer: p.fer,
        per: p.per,
        days: p.days,
        d: sanitizeDetails(p.d),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'directory', p.id), {
        idx,
        n: p.n,
        act: p.act,
        pt: p.pt,
        mo: p.mo,
        updatedAt: serverTimestamp(),
      });
    });

    clients.forEach((c) => {
      const { id, pdfUrl: _u, ...rest } = c;
      void _u;
      batch.set(doc(db, 'clients', id), {
        ...rest,
        pdfAttachmentId: '',
        pdfName: '',
        pdfSize: 0,
        pdfDate: '',
        updatedAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'settings', 'workRules'), {
      mr: DEFAULT_MR,
      fb: {},
      hasCustomFb: false,
      pfmax: 2,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'people/seed');
  }
}

export async function savePersonToFirestore(p: Person): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'people', p.id), {
      idx: p.i,
      n: clampStr(p.n, 60) || 'Collega',
      nome: clampStr(p.nome, 60) || 'Collega',
      cognome: clampStr(p.cognome, 60),
      email: clampStr(p.email.toLowerCase(), 120),
      pt: Boolean(p.pt),
      act: Boolean(p.act),
      mo: p.mo,
      cap: Number(p.cap) || 40,
      fm: Number(p.fm) || 0,
      pm: Number(p.pm) || 0,
      s0: Number(p.s0) || 0,
      bo: Number(p.bo) || 0,
      fer: Number(p.fer) || 0,
      per: Number(p.per) || 0,
      days: p.days.length ? p.days : [1, 2, 3, 4, 5],
      d: sanitizeDetails(p.d),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'directory', p.id), {
      idx: p.i,
      n: clampStr(p.n, 60) || 'Collega',
      act: Boolean(p.act),
      pt: Boolean(p.pt),
      mo: p.mo,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `people/${p.id}`);
  }
}

export async function updateMyContactsInFirestore(
  personId: string,
  contacts: Partial<PersonDetails>,
  currentDetails: PersonDetails
): Promise<void> {
  const merged = sanitizeDetails({ ...currentDetails, ...contacts });
  try {
    await updateDoc(doc(db, 'people', personId), {
      d: merged,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `people/${personId}`);
  }
}

export async function saveMonthToFirestore(params: {
  monthKey: string;
  nd: number;
  people: Person[];
  R: Record<number, string[]>;
  MOD: Record<number, (DayMode | null)[]>;
  TG: Record<string, string>;
  gd: boolean;
  pub: boolean;
  nomod: AvoidConstraint[];
  mreq: ModeRequest[];
}): Promise<void> {
  const { monthKey, nd, people, R, MOD, TG, gd, pub, nomod, mreq } = params;
  try {
    const batch = writeBatch(db);
    people.forEach((p, idx) => {
      const { codes, modes, tags } = toShiftMaps(nd, idx, R, MOD, TG);
      const shiftId = `${monthKey}_${p.id}`;
      batch.set(doc(db, 'shifts', shiftId), {
        monthKey,
        personId: p.id,
        email: p.email.toLowerCase(),
        pub,
        codes,
        modes,
        tags,
        updatedAt: serverTimestamp(),
      });
    });
    batch.set(doc(db, 'monthConfigs', monthKey), {
      monthKey,
      gd,
      pub,
      nomod: nomod.slice(0, 100),
      mreq: mreq.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shifts/${monthKey}`);
  }
}

export async function saveMonthConfigOnly(params: {
  monthKey: string;
  gd: boolean;
  pub: boolean;
  nomod: AvoidConstraint[];
  mreq: ModeRequest[];
}): Promise<void> {
  try {
    await setDoc(doc(db, 'monthConfigs', params.monthKey), {
      monthKey: params.monthKey,
      gd: params.gd,
      pub: params.pub,
      nomod: params.nomod.slice(0, 100),
      mreq: params.mreq.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `monthConfigs/${params.monthKey}`);
  }
}

export async function savePersonShiftInFirestore(params: {
  monthKey: string;
  nd: number;
  person: Person;
  idx: number;
  R: Record<number, string[]>;
  MOD: Record<number, (DayMode | null)[]>;
  TG: Record<string, string>;
  pub: boolean;
}): Promise<void> {
  const { monthKey, nd, person, idx, R, MOD, TG, pub } = params;
  const shiftId = `${monthKey}_${person.id}`;
  const { codes, modes, tags } = toShiftMaps(nd, idx, R, MOD, TG);
  try {
    await setDoc(doc(db, 'shifts', shiftId), {
      monthKey,
      personId: person.id,
      email: person.email.toLowerCase(),
      pub,
      codes,
      modes,
      tags,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shifts/${shiftId}`);
  }
}

export async function createRequestInFirestore(
  req: Omit<WorkRequest, 'id' | 'p' | 'q' | 'attachmentUrl'>
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'requests'), {
      kind: req.kind,
      personId: req.personId,
      authorEmail: req.authorEmail.toLowerCase(),
      authorName: clampStr(req.authorName, 60) || 'Collega',
      targetPersonId: req.targetPersonId || '',
      targetEmail: (req.targetEmail || '').toLowerCase(),
      targetName: clampStr(req.targetName || '', 60),
      monthKey: req.monthKey,
      startDate: req.startDate,
      endDate: req.endDate,
      oa: clampStr(req.oa, 5),
      ob: clampStr(req.ob, 5),
      hours: Number(req.hours) || 0,
      ded: Number(req.ded) || 0,
      permType: clampStr(req.permType, 40),
      dispKind: clampStr(req.dispKind, 10),
      note: clampStr(req.note, 500),
      attachmentId: req.attachmentId || '',
      attachmentName: clampStr(req.attachmentName, 160),
      attachmentSize: Number(req.attachmentSize) || 0,
      attachmentType: clampStr(req.attachmentType, 80),
      status: req.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'requests');
  }
}

export async function updateRequestInFirestore(
  requestId: string,
  patch: Partial<Pick<WorkRequest, 'status' | 'ded'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'requests', requestId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `requests/${requestId}`);
  }
}

export async function deleteRequestInFirestore(requestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'requests', requestId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `requests/${requestId}`);
  }
}

export async function saveClientToFirestore(client: ClientRecord): Promise<void> {
  try {
    const { id, pdfUrl: _u, ...rest } = client;
    void _u;
    await setDoc(doc(db, 'clients', id), {
      ...rest,
      rs: clampStr(client.rs, 120) || 'Cliente',
      stato: clampStr(client.stato, 40),
      tipo: clampStr(client.tipo, 40),
      contatti: client.contatti.slice(0, 50),
      pdfAttachmentId: client.pdfAttachmentId || '',
      pdfName: clampStr(client.pdfName || '', 160),
      pdfSize: Number(client.pdfSize) || 0,
      pdfDate: clampStr(client.pdfDate || '', 10),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `clients/${client.id}`);
  }
}

export async function uploadAttachmentToFirestore(params: {
  ownerEmail: string;
  scope: 'request' | 'client';
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'attachments'), {
      ownerEmail: params.ownerEmail.toLowerCase(),
      scope: params.scope,
      name: clampStr(params.name, 160),
      mimeType: clampStr(params.mimeType, 80),
      size: params.size,
      dataUrl: params.dataUrl,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'attachments');
  }
}

export async function fetchAttachmentUrl(attachmentId: string): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, 'attachments', attachmentId));
    if (!snap.exists()) return null;
    return String(snap.data().dataUrl || '');
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `attachments/${attachmentId}`);
  }
}

export async function saveWorkRulesToFirestore(params: {
  mr: ModeRules;
  fb: CoverageMatrix | null;
  pfmax: number;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'workRules'), {
      mr: params.mr,
      fb: params.fb || {},
      hasCustomFb: Boolean(params.fb),
      pfmax: params.pfmax,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/workRules');
  }
}

export async function createNotificationInFirestore(params: {
  toEmail: string;
  text: string;
  go: string;
  timeLabel: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'notifications'), {
      toEmail: params.toEmail === '__ADMIN__' ? '__ADMIN__' : params.toEmail.toLowerCase(),
      text: clampStr(params.text, 400),
      go: clampStr(params.go, 32),
      read: false,
      timeLabel: clampStr(params.timeLabel, 16),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'notifications');
  }
}

export async function markNotificationsReadInFirestore(ids: string[]): Promise<void> {
  if (!ids.length) return;
  try {
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.update(doc(db, 'notifications', id), { read: true });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications');
  }
}

export async function saveAdminToFirestore(uid: string, email: string): Promise<void> {
  const cleanUid = uid.trim();
  const cleanEmail = clampStr(email.toLowerCase(), 120);
  if (!cleanUid || !cleanEmail) return;
  try {
    const ref = doc(db, 'admins', cleanUid);
    const existing = await getDoc(ref);
    if (existing.exists()) return;
    await setDoc(ref, {
      email: cleanEmail,
      role: 'admin',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function deleteAdminFromFirestore(uid: string): Promise<void> {
  const cleanUid = uid.trim();
  if (!cleanUid) return;
  try {
    await deleteDoc(doc(db, 'admins', cleanUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admins/${cleanUid}`);
  }
}

export interface FirestoreSyncCallbacks {
  onAdmins: (admins: AdminEntry[]) => void;
  onPeople: (people: Person[]) => void;
  onDirectory: (entries: DirectoryEntry[]) => void;
  onRequests: (reqs: Omit<WorkRequest, 'p' | 'q'>[]) => void;
  onClients: (clients: ClientRecord[]) => void;
  onSettings: (s: { mr: ModeRules; fb: CoverageMatrix | null; pfmax: number }) => void;
  onMonthConfigs: (configs: Record<string, { gd: boolean; pub: boolean; nomod: AvoidConstraint[]; mreq: ModeRequest[] }>) => void;
  onShifts: (docs: { id: string; monthKey: string; personId: string; email: string; pub: boolean; codes: Record<string, string>; modes: Record<string, string>; tags: Record<string, string> }[]) => void;
  onNotifications: (notifs: NotificationItem[]) => void;
}

export function startFirebaseSubscriptions(
  isAdmin: boolean,
  userEmail: string,
  cb: FirestoreSyncCallbacks
): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];
  const em = userEmail.toLowerCase();

  // 1. People
  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        collection(db, 'people'),
        (snap) => {
          const list: Person[] = snap.docs
            .map((d) => {
              const x = d.data();
              return {
                id: d.id,
                i: Number(x.idx ?? 0),
                n: String(x.n || ''),
                nome: String(x.nome || ''),
                cognome: String(x.cognome || ''),
                email: String(x.email || '').toLowerCase(),
                pt: Boolean(x.pt),
                act: x.act !== false,
                mo: (x.mo || 'both') as Person['mo'],
                cap: Number(x.cap ?? 40),
                fm: Number(x.fm ?? 208),
                pm: Number(x.pm ?? 32),
                s0: Number(x.s0 ?? 0),
                bo: Number(x.bo ?? 0),
                fer: Number(x.fer ?? 160),
                per: Number(x.per ?? 32),
                days: Array.isArray(x.days) ? x.days.map(Number) : [1, 2, 3, 4, 5],
                d: sanitizeDetails(x.d || {}),
              };
            })
            .sort((a, b) => a.i - b.i)
            .map((p, idx) => ({ ...p, i: idx }));
          cb.onPeople(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'people')
      )
    );
  } else {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'people'), where('email', '==', em)),
        (snap) => {
          const list: Person[] = snap.docs.map((d, idx) => {
            const x = d.data();
            return {
              id: d.id,
              i: idx,
              n: String(x.n || ''),
              nome: String(x.nome || ''),
              cognome: String(x.cognome || ''),
              email: String(x.email || '').toLowerCase(),
              pt: Boolean(x.pt),
              act: x.act !== false,
              mo: (x.mo || 'both') as Person['mo'],
              cap: Number(x.cap ?? 40),
              fm: Number(x.fm ?? 208),
              pm: Number(x.pm ?? 32),
              s0: Number(x.s0 ?? 0),
              bo: Number(x.bo ?? 0),
              fer: Number(x.fer ?? 160),
              per: Number(x.per ?? 32),
              days: Array.isArray(x.days) ? x.days.map(Number) : [1, 2, 3, 4, 5],
              d: sanitizeDetails(x.d || {}),
            };
          });
          cb.onPeople(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'people')
      )
    );
  }

  // 2. Non-PII Directory
  unsubs.push(
    onSnapshot(
      collection(db, 'directory'),
      (snap) => {
        const list: DirectoryEntry[] = snap.docs
          .map((d) => {
            const x = d.data();
            return {
              id: d.id,
              idx: Number(x.idx ?? 0),
              n: String(x.n || ''),
              act: x.act !== false,
              pt: Boolean(x.pt),
              mo: (x.mo || 'both') as DirectoryEntry['mo'],
            };
          })
          .sort((a, b) => a.idx - b.idx);
        cb.onDirectory(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'directory')
    )
  );

  // 3. Requests
  const mapReq = (d: { id: string; data: () => Record<string, unknown> }): Omit<WorkRequest, 'p' | 'q'> => {
    const x = d.data();
    return {
      id: d.id,
      kind: x.kind as WorkRequest['kind'],
      personId: String(x.personId || ''),
      authorEmail: String(x.authorEmail || '').toLowerCase(),
      authorName: String(x.authorName || ''),
      targetPersonId: String(x.targetPersonId || ''),
      targetEmail: String(x.targetEmail || '').toLowerCase(),
      targetName: String(x.targetName || ''),
      monthKey: String(x.monthKey || ''),
      startDate: String(x.startDate || ''),
      endDate: String(x.endDate || ''),
      oa: String(x.oa || ''),
      ob: String(x.ob || ''),
      hours: Number(x.hours ?? 0),
      ded: Number(x.ded ?? 0),
      permType: String(x.permType || ''),
      dispKind: String(x.dispKind || ''),
      note: String(x.note || ''),
      attachmentId: String(x.attachmentId || ''),
      attachmentName: String(x.attachmentName || ''),
      attachmentSize: Number(x.attachmentSize ?? 0),
      attachmentType: String(x.attachmentType || ''),
      status: x.status as WorkRequest['status'],
    };
  };

  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        collection(db, 'requests'),
        (snap) => {
          cb.onRequests(snap.docs.map(mapReq));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'requests')
      )
    );
  } else {
    let authored: Omit<WorkRequest, 'p' | 'q'>[] = [];
    let targeted: Omit<WorkRequest, 'p' | 'q'>[] = [];
    const emitMerged = () => {
      const m = new Map<string, Omit<WorkRequest, 'p' | 'q'>>();
      authored.forEach((r) => m.set(r.id, r));
      targeted.forEach((r) => m.set(r.id, r));
      cb.onRequests(Array.from(m.values()));
    };
    unsubs.push(
      onSnapshot(
        query(collection(db, 'requests'), where('authorEmail', '==', em)),
        (snap) => {
          authored = snap.docs.map(mapReq);
          emitMerged();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'requests/authored')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'requests'), where('targetEmail', '==', em)),
        (snap) => {
          targeted = snap.docs.map(mapReq);
          emitMerged();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'requests/targeted')
      )
    );
  }

  // 4. Settings
  unsubs.push(
    onSnapshot(
      doc(db, 'settings', 'workRules'),
      (snap) => {
        if (!snap.exists()) return;
        const x = snap.data();
        cb.onSettings({
          mr: (x.mr as ModeRules) || DEFAULT_MR,
          fb: x.hasCustomFb && x.fb ? (x.fb as CoverageMatrix) : null,
          pfmax: Number(x.pfmax ?? 2),
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'settings/workRules')
    )
  );

  // 5. Shifts (admin sees all, colleague sees ONLY published shifts belonging to their email)
  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        collection(db, 'shifts'),
        (snap) => {
          cb.onShifts(
            snap.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                monthKey: String(x.monthKey || ''),
                personId: String(x.personId || ''),
                email: String(x.email || '').toLowerCase(),
                pub: Boolean(x.pub),
                codes: (x.codes || {}) as Record<string, string>,
                modes: (x.modes || {}) as Record<string, string>,
                tags: (x.tags || {}) as Record<string, string>,
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'shifts')
      )
    );
  } else {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'shifts'), where('email', '==', em), where('pub', '==', true)),
        (snap) => {
          cb.onShifts(
            snap.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                monthKey: String(x.monthKey || ''),
                personId: String(x.personId || ''),
                email: String(x.email || '').toLowerCase(),
                pub: Boolean(x.pub),
                codes: (x.codes || {}) as Record<string, string>,
                modes: (x.modes || {}) as Record<string, string>,
                tags: (x.tags || {}) as Record<string, string>,
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'shifts')
      )
    );
  }

  // 6. Admin-only collections: monthConfigs & clients
  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        collection(db, 'monthConfigs'),
        (snap) => {
          const cfgs: Record<string, { gd: boolean; pub: boolean; nomod: AvoidConstraint[]; mreq: ModeRequest[] }> = {};
          snap.docs.forEach((d) => {
            const x = d.data();
            cfgs[d.id] = {
              gd: Boolean(x.gd),
              pub: Boolean(x.pub),
              nomod: Array.isArray(x.nomod) ? (x.nomod as AvoidConstraint[]) : [],
              mreq: Array.isArray(x.mreq) ? (x.mreq as ModeRequest[]) : [],
            };
          });
          cb.onMonthConfigs(cfgs);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'monthConfigs')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'clients'),
        (snap) => {
          cb.onClients(
            snap.docs.map((d) => ({
              ...(d.data() as Omit<ClientRecord, 'id'>),
              id: d.id,
              contatti: Array.isArray(d.data().contatti) ? d.data().contatti : [],
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'clients')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'admins'),
        (snap) => {
          cb.onAdmins(
            snap.docs.map((d) => {
              const x = d.data();
              return {
                uid: d.id,
                email: String(x.email || '').toLowerCase(),
                role: 'admin',
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
      )
    );
  }

  // 7. Notifications
  const notifTarget = isAdmin ? '__ADMIN__' : em;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'notifications'), where('toEmail', '==', notifTarget)),
      (snap) => {
        cb.onNotifications(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              toEmail: String(x.toEmail || ''),
              text: String(x.text || ''),
              go: String(x.go || 'ass'),
              read: Boolean(x.read),
              timeLabel: String(x.timeLabel || ''),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    )
  );

  return unsubs;
}
