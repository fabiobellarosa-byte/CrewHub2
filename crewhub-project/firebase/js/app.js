import{initializeApp}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import{getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,sendPasswordResetEmail}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import{getFirestore,collection,doc,setDoc,addDoc,deleteDoc,onSnapshot,query,where,writeBatch}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const CFG=window.CFG,$=s=>document.querySelector(s),LOGO='assets/logo.png';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
//PURE-START
let Y=new Date().getFullYear(),M=new Date().getMonth(),people=[],abs=[];
const mkey=()=>Y+'-'+String(M+1).padStart(2,'0');
const TM={F1:['9:00–13:00','14:00–18:00'],F2:['9:00–13:30','14:30–18:00'],F3:['9:00–14:00','15:00–18:00'],F4:['10:00–14:00','15:30–19:30'],F5:['10:30–14:30','16:00–20:00'],F6:['11:30–14:30','16:00–21:00'],S1:['9:00–13:00','14:00–18:00'],S2:['10:00–13:30','14:30–19:00'],S3:['17:00–21:00'],D1:['10:30–14:00','15:00–20:00']};
const H={F1:8,F2:8,F3:8,F4:8,F5:8,F6:8,S1:8,S2:8,S3:4,D1:8.5};
const ST={FER:'Ferie',REC:'Recupero',RIP:'Riposo','—':'Non lavorativo',FES:'Festivo',PER:'Permesso',IND:'Indisponibile'};
const OPT=[...Object.keys(H),'FER','REC','RIP','PER','IND','—','FES'];
const DN=['dom','lun','mar','mer','gio','ven','sab'],MN=['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const dim=()=>new Date(Y,M+1,0).getDate(),dow=d=>new Date(Y,M,d).getDay(),wk=d=>Math.floor((d-1+(dow(1)+6)%7)/7),wkend=d=>dow(d)%6==0;
function easterMon(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1,t=new Date(y,mo-1,da+1);return[t.getMonth(),t.getDate()]}
const HF=[[0,1],[0,6],[3,25],[4,1],[5,2],[7,15],[10,1],[11,8],[11,25],[11,26]];
const hol=d=>HF.some(([m,x])=>m==M&&x==d)||(()=>{const[m,x]=easterMon(Y);return m==M&&x==d})();
const need=d=>hol(d)?[]:dow(d)==0?['D1']:dow(d)==6?['S1','S2','S3']:['F1','F2','F3','F4','F5','F6'];
const tx=c=>TM[c]?TM[c].join(' / '):ST[c]||c;
const ALLD=[0,1,2,3,4,5,6],capOf=p=>p.cap||(p.pt?24:40);
function off(p,d){const e=abs.find(x=>x.pid==p.id&&x.month==mkey()&&d>=x.a&&d<=x.b);return e?({ferie:'FER',permesso:'PER',indisp:'IND'})[e.t]:null}
function gen(){const N=dim(),A=people.filter(p=>p.act!==false),R={},wh={},mh={},we={},mc={},lw={};
 A.forEach(p=>{R[p.id]=Array(N+1).fill('—');wh[p.id]={};mh[p.id]=0;we[p.id]=0;mc[p.id]={};lw[p.id]=-99});
 for(let d=1;d<=N;d++){
  if(hol(d)){A.forEach(p=>R[p.id][d]='FES');continue}
  const ms=need(d),w=wk(d),wd=wkend(d),sun=dow(d)==0;
  const av=A.filter(p=>!off(p,d)&&(p.days||ALLD).includes(dow(d)));
  const key=p=>{const h=wh[p.id][w]||0,c=p.pt&&!sun&&w%2==1?capOf(p)-8:capOf(p);return[h+8>c?1:0,wd?we[p.id]-(sun&&p.pt?9:0):0,h,mh[p.id]]};
  const K=new Map(av.map(p=>[p,key(p)]));
  av.sort((a,b)=>{const x=K.get(a),y=K.get(b);for(let i=0;i<4;i++)if(x[i]!=y[i])return x[i]-y[i];return a.id<b.id?-1:1});
  let left=av.slice(0,ms.length);
  [...ms].sort((a,b)=>(b=='F6')-(a=='F6')).forEach(m=>{const c=left.slice().sort((a,b)=>(mc[a.id][m]||0)-(mc[b.id][m]||0)||(a.id<b.id?-1:1))[0];if(!c)return;R[c.id][d]=m;left=left.filter(x=>x!=c)});
  A.forEach(p=>{const c=R[p.id][d];
   if(c!='—'){wh[p.id][w]=(wh[p.id][w]||0)+H[c];mh[p.id]+=H[c];mc[p.id][c]=(mc[p.id][c]||0)+1;if(wd){we[p.id]++;lw[p.id]=d}return}
   R[p.id][d]=off(p,d)||(!(p.days||ALLD).includes(dow(d))||wd?'—':(d-lw[p.id]<=7?'REC':'RIP'))})}
 return R}
//PURE-END
const cls=c=>/^[FSD]\d/.test(c)?c[0]:c=='FER'||c=='FES'?c:'';
const cellHtml=c=>TM[c]?TM[c].map(t=>`<b>${t}</b>`).join(''):`<span class="st">${ST[c]||c}</span>`;
const kind=c=>/^F/.test(c)?'Feriale':/^S/.test(c)?'Sabato':'Domenica';
const app=initializeApp(CFG.firebase),auth=getAuth(app),db=getFirestore(app);
let me=null,isAdmin=false,ready=false,page='turni',pe=null,shifts={},subs=[],err='',msg='';
const SEED=[['Stefania','Balzarotti',1],['Roberto','Caputo'],['Simone','Nava'],['Giovanni Joshua','Cro'],['Pietro','Fatebene'],['Carolina','Crosa'],['Serena','Ghezzi'],['Liliana','Tasic']];
function sub(){subs.forEach(u=>u());subs=[];shifts={};const mk=mkey(),byPid=s=>{shifts={};s.docs.forEach(d=>{shifts[d.data().pid]={id:d.id,...d.data()}});render()};
 if(isAdmin){
  subs.push(onSnapshot(collection(db,'people'),s=>{people=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.sort||0)-(b.sort||0));render()}));
  subs.push(onSnapshot(query(collection(db,'shifts'),where('month','==',mk)),byPid));
  subs.push(onSnapshot(query(collection(db,'absences'),where('month','==',mk)),s=>{abs=s.docs.map(d=>({id:d.id,...d.data()}));render()}));
 }else{const em=me.email.toLowerCase();
  subs.push(onSnapshot(query(collection(db,'people'),where('email','==',em)),s=>{people=s.docs.map(d=>({id:d.id,...d.data()}));render()}));
  subs.push(onSnapshot(query(collection(db,'shifts'),where('email','==',em),where('month','==',mk),where('pub','==',true)),byPid));
 }}
const warns=()=>{const w=[],N=dim(),L=Object.values(shifts);if(!L.length)return w;for(let d=1;d<=N;d++){const c={};L.forEach(s=>{const x=s.codes[d];if(H[x])c[x]=(c[x]||0)+1});need(d).forEach(m=>{if(c[m]!=1)w.push(`${d} ${MN[M].slice(0,3).toLowerCase()}: turno ${tx(m)} ${c[m]?'assegnato '+c[m]+' volte':'scoperto'}`)})}return w};
const cellOf=(s,d,ed,pid)=>{const c=s?s.codes[d]:'—';return `<div class="c ${cls(c)}">${cellHtml(c)}${ed&&s?`<select data-d="${d}" data-p="${pid}" aria-label="${esc(MN[M])} ${d}">${OPT.map(o=>`<option value="${o}" ${o==c?'selected':''}>${H[o]?kind(o)+' '+tx(o):ST[o]}</option>`).join('')}</select>`:''}</div>`};
const act=()=>people.filter(p=>p.act!==false);
function vTurni(){const W=warns(),n=Object.keys(shifts).length,pub=n&&Object.values(shifts).every(s=>s.pub),N=dim();
 let h=`<div class="bar"><button class="pr" data-act="gen">${n?'Rigenera i turni':'Genera i turni'}</button>${n?`<button class="sm" data-act="${pub?'unpub':'pub'}">${pub?'Ritira dalla pubblicazione':'Pubblica ai colleghi'}</button><span class="bd ${pub?'ok':'wa'}">${pub?'Pubblicati':'Bozza, non visibili ai colleghi'}</span>`:''}</div>`;
 if(!act().length)return h+'<div class="warn bad">Nessun collega in anagrafica. Apri «Colleghi» e carica quelli di esempio.</div>';
 if(!n)return h+`<div class="warn">I turni di ${MN[M].toLowerCase()} non sono ancora stati generati. Inserisci prima le assenze, poi premi «Genera i turni».</div>`;
 h+=`<div class="warn ${W.length?'bad':''}">${W.length?`<b>${W.length} avvisi</b><ul>${W.slice(0,8).map(x=>`<li>${x}</li>`).join('')}</ul>`:'Copertura completa: nessun avviso.'}</div>`;
 h+=`<div class="tw"><table class="g"><thead><tr><th>Giorno</th>${act().map(p=>`<th>${esc(p.n)}</th>`).join('')}</tr></thead><tbody>`;
 for(let d=1;d<=N;d++)h+=`<tr class="${wkend(d)?'we':''}"><th>${DN[dow(d)]} ${d}</th>${act().map(p=>`<td>${cellOf(shifts[p.id],d,1,p.id)}</td>`).join('')}</tr>`;
 return h+'</tbody></table></div><p class="mu">Tocca una cella per cambiare il turno. Le modifiche sono visibili subito a tutti gli amministratori.</p>'}
function vMio(){const p=people[0];if(!p)return '<div class="warn bad">Nessuna scheda collega associata a questa email. Contatta il responsabile.</div>';
 const s=shifts[p.id];if(!s)return `<div class="warn">I turni di ${MN[M].toLowerCase()} non sono ancora stati pubblicati.</div>`;
 let o=0,sa=0,su=0;for(let d=1;d<=dim();d++){const c=s.codes[d];if(H[c]){o+=H[c];if(dow(d)==6)sa++;if(dow(d)==0)su++}}
 let h=`<div class="cards"><div class="card"><h3>Ore in turno</h3><div class="big">${o} h</div></div><div class="card"><h3>Sabati e domeniche</h3><div class="big">${sa} + ${su}</div></div></div><div class="cal">${['lun','mar','mer','gio','ven','sab','dom'].map(x=>`<div class="h">${x}</div>`).join('')}${'<div></div>'.repeat((dow(1)+6)%7)}`;
 for(let d=1;d<=dim();d++)h+=`<div class="day"><i>${d}</i>${cellOf(s,d,0)}</div>`;return h+'</div>'}
function vPeople(){const e=pe==='new'?{id:null,days:[1,2,3,4,5],act:true,cap:40}:people.find(p=>p.id==pe);
 const f=e?`<form class="f" data-f="person"><label>Nome<input name="nome" value="${esc(e.nome)}" required></label><label>Cognome<input name="cognome" value="${esc(e.cognome)}"></label><label>Email di accesso<input name="email" type="email" value="${esc(e.email)}" required></label><label>Cellulare<input name="cell" type="tel" value="${esc(e.cell)}"></label><label>Telefono o interno<input name="tel" type="tel" value="${esc(e.tel)}"></label><label>Contratto<select class="in" name="pt"><option value="0" ${e.pt?'':'selected'}>Full-time</option><option value="1" ${e.pt?'selected':''}>Part-time verticale</option></select></label><label>Ore a settimana<input type="number" name="cap" min="4" max="48" value="${e.cap||40}"></label><div style="width:100%"><div class="mu">Giorni in cui può lavorare</div>${[1,2,3,4,5,6,0].map(x=>`<label style="display:inline-flex;flex-direction:row;gap:4px;margin-right:12px;color:var(--ink)"><input type="checkbox" style="width:auto;padding:0" name="d${x}" ${(e.days||[]).includes(x)?'checked':''}>${DN[x]}</label>`).join('')}</div><label style="flex-direction:row;gap:6px;color:var(--ink)"><input type="checkbox" style="width:auto;padding:0" name="act" ${e.act!==false?'checked':''}>Attivo</label><button class="pr">Salva</button><button type="button" class="sm" data-act="cancel">Annulla</button></form>`:'';
 return `<div class="bar"><button class="pr" data-act="new">Aggiungi collega</button>${people.length?'':'<button class="sm" data-act="seed">Carica i colleghi di esempio</button>'}</div>${f}<div class="tw"><table><thead><tr><th>Collega</th><th>Email</th><th>Cellulare</th><th>Contratto</th><th></th></tr></thead><tbody>${people.map(p=>`<tr><td><b>${esc(p.nome)} ${esc(p.cognome)}</b>${p.act===false?' <span class="bd er">Non attivo</span>':''}</td><td>${esc(p.email)}</td><td>${esc(p.cell)||'—'}</td><td>${p.pt?'Part-time':'Full-time'} · ${capOf(p)} h</td><td><button class="sm" data-edit="${p.id}">Modifica</button></td></tr>`).join('')||'<tr><td colspan="5" class="mu">Nessun collega.</td></tr>'}</tbody></table></div><p class="mu">L’email deve coincidere con quella creata in Firebase Authentication: è il collegamento tra login e scheda.</p>`}
function vAbs(){const N=dim();return `<p class="mu">Assenze di ${MN[M].toLowerCase()}: il generatore le rispetta.</p><form class="f" data-f="abs"><label>Collega<select class="in" name="pid">${act().map(p=>`<option value="${p.id}">${esc(p.n)}</option>`).join('')}</select></label><label>Tipo<select class="in" name="t"><option value="ferie">Ferie</option><option value="permesso">Permesso (giornata)</option><option value="indisp">Indisponibile</option></select></label><label>Dal giorno<input type="number" name="a" min="1" max="${N}" value="1"></label><label>Al giorno<input type="number" name="b" min="1" max="${N}" value="1"></label><button class="pr">Aggiungi</button></form>${abs.map(e=>`<div class="rq"><div><b>${esc(e.n)}</b> · ${({ferie:'Ferie',permesso:'Permesso',indisp:'Indisponibile'})[e.t]} dal ${e.a} al ${e.b}</div><button class="sm no" data-delabs="${e.id}">Rimuovi</button></div>`).join('')||'<p class="mu">Nessuna assenza inserita.</p>'}`}
const MENU=()=>isAdmin?[['turni','▤','Turni',vTurni],['abs','⚑','Assenze',vAbs],['people','☰','Colleghi',vPeople]]:[['mio','▤','Il mio calendario',vMio]];
function render(){const root=$('#app');
 if(!ready){root.innerHTML='<div class="login"><div class="mu">Caricamento…</div></div>';return}
 if(!me){root.innerHTML=`<div class="login"><div class="lbox"><div class="logo" style="color:var(--ink);padding:0"><img class="lm" src="${LOGO}" alt="RTC Information Technology">Crew<span>Hub</span></div><form data-f="login"><label>Email<input name="e" type="email" autocomplete="username" required></label><label>Password<input name="pw" type="password" autocomplete="current-password" required></label>${err?`<div class="err">${esc(err)}</div>`:''}${msg?`<div class="mu">${esc(msg)}</div>`:''}<button class="pr">Accedi</button><button type="button" class="sm" data-act="reset">Password dimenticata?</button></form></div></div>`;return}
 const m=MENU();if(!m.some(x=>x[0]==page))page=m[0][0];const cur=m.find(x=>x[0]==page),ini=(me.email[0]||'?').toUpperCase();
 const mo=`${Y}-${String(M+1).padStart(2,'0')}`;
 root.innerHTML=`<div class="shell"><aside><div class="logo"><img class="lm" src="${LOGO}" alt="RTC Information Technology">Crew<span>Hub</span></div>${m.map(x=>`<button data-go="${x[0]}" class="${x[0]==page?'on':''}"><span>${x[1]}</span>${x[2]}</button>`).join('')}</aside><div><div class="top"><h1>${cur[2]}</h1><input type="month" id="mo" value="${mo}" aria-label="Mese"><div class="me"><div style="text-align:right"><b>${esc(me.email)}</b><div class="mu">${isAdmin?'Responsabile':'Collega'}</div></div><div class="av">${ini}</div><button class="sm" data-act="out">Esci</button></div></div><div class="pg">${cur[3]()}</div></div></div>`}
async function doGen(){const R=gen(),b=writeBatch(db),mk=mkey();act().forEach(p=>b.set(doc(db,'shifts',mk+'_'+p.id),{month:mk,pid:p.id,email:(p.email||'').toLowerCase(),n:p.n,pub:false,codes:R[p.id]}));await b.commit()}
async function setPub(v){const b=writeBatch(db);Object.values(shifts).forEach(s=>b.update(doc(db,'shifts',s.id),{pub:v}));await b.commit()}
async function seed(){const b=writeBatch(db);SEED.forEach(([nome,cognome,pt],i)=>{const r=doc(collection(db,'people'));b.set(r,{nome,cognome,n:nome+' '+cognome[0]+'.',email:(nome.split(' ')[0]+'@azienda.it').toLowerCase(),pt:!!pt,cap:pt?24:40,days:pt?[0,1,2,3,5]:[0,1,2,3,4,5,6],act:true,sort:i,cell:'',tel:''})});await b.commit()}
const run=async f=>{try{await f()}catch(e){alert('Operazione non riuscita: '+(e.code||e.message))}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
 if(D.go){page=D.go;pe=null}
 else if(D.act=='gen'){if(!Object.keys(shifts).length||confirm('Rigenerare sostituisce i turni attuali del mese. Continuare?'))run(doGen);return}
 else if(D.act=='pub'){run(()=>setPub(true));return}
 else if(D.act=='unpub'){run(()=>setPub(false));return}
 else if(D.act=='out')signOut(auth);
 else if(D.act=='reset'){const em=document.querySelector('[name=e]').value.trim();if(!em){err='Scrivi la tua email, poi premi «Password dimenticata?».';msg=''}else sendPasswordResetEmail(auth,em).then(()=>{msg='Se l’email è registrata, riceverai un messaggio per scegliere una nuova password.';err='';render()}).catch(()=>{err='Impossibile inviare il messaggio.';render()})}
 else if(D.act=='new')pe='new';else if(D.act=='cancel')pe=null;else if(D.edit!==undefined)pe=D.edit;
 else if(D.act=='seed'){run(seed);return}
 else if(D.delabs){run(()=>deleteDoc(doc(db,'absences',D.delabs)));return}
 else return;render()});
document.addEventListener('change',e=>{const s=e.target;
 if(s.id=='mo'&&s.value){const[y,m]=s.value.split('-').map(Number);Y=y;M=m-1;abs=[];sub();render()}
 else if(s.dataset&&s.dataset.d){const sh=shifts[s.dataset.p];if(sh){const codes=sh.codes.slice();codes[s.dataset.d]=s.value;run(()=>setDoc(doc(db,'shifts',sh.id),{codes},{merge:true}))}}});
document.addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),k=e.target.dataset.f;
 if(k=='login'){err='';msg='';signInWithEmailAndPassword(auth,f.e.trim(),f.pw).catch(x=>{err=x.code=='auth/too-many-requests'?'Troppi tentativi: riprova tra qualche minuto.':'Email o password non corretti.';render()})}
 if(k=='person'){const id=pe=='new'?doc(collection(db,'people')).id:pe,old=people.find(p=>p.id==id)||{};run(()=>setDoc(doc(db,'people',id),{...old,nome:f.nome.trim(),cognome:(f.cognome||'').trim(),n:f.nome.trim()+(f.cognome?' '+f.cognome.trim()[0].toUpperCase()+'.':''),email:f.email.trim().toLowerCase(),cell:f.cell||'',tel:f.tel||'',pt:f.pt=='1',cap:+f.cap||40,days:ALLD.filter(d=>f['d'+d]),act:!!f.act,sort:old.sort??people.length}).then(()=>{pe=null;render()}))}
 if(k=='abs'){const p=people.find(x=>x.id==f.pid),N=dim(),a=Math.min(N,Math.max(1,+f.a||1)),b=Math.min(N,Math.max(a,+f.b||a));run(()=>addDoc(collection(db,'absences'),{month:mkey(),pid:f.pid,n:p?p.n:'',t:f.t,a,b}))}});
onAuthStateChanged(auth,u=>{me=u;isAdmin=!!u&&CFG.admins.map(x=>x.toLowerCase()).includes((u.email||'').toLowerCase());ready=true;people=[];abs=[];shifts={};subs.forEach(x=>x());subs=[];if(u)sub();render()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
