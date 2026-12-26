const CLE='monsuivi.v1';
const defaut=()=>({regles:{},jours:{},symptomes:['Crampes','Fatigue','Maux de tête','Ballonnements'].map((n,i)=>({id:'s'+i,nom:n,actif:true})),habitudes:[],sommeil:{},sport:{seances:[],categories:[],types:['Course','Marche','Vélo','Natation','Musculation','Yoga'],objectifs:[]}});
let D=defaut();
try{D=Object.assign(D,JSON.parse(localStorage.getItem(CLE)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(CLE,JSON.stringify(D))}catch(e){alert("Enregistrement impossible : stockage plein ou bloqué.")}};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function migrer(){
 const S=D.sport=(D.sport&&D.sport.seances)?D.sport:defaut().sport;
 S.categories=S.categories||[];
 S.types=S.types.map(t=>typeof t==='string'?{id:uid(),nom:t,cat:''}:t);
 const parNom=n=>{let t=S.types.find(t=>t.nom===n);if(!t){t={id:uid(),nom:n,cat:''};S.types.push(t)}return t};
 S.seances.forEach(x=>{if(!x.typeId){x.typeId=parNom(x.type).id;x.typeNom=x.type;delete x.type}});
 S.objectifs.forEach(o=>{if(!o.types){o.types=o.type?[parNom(o.type).id]:[];delete o.type}});
 if(!S.catsInit){S.catsInit=true;if(!S.categories.length){
  const P=['#c9415c','#e08a2e','#c9a227','#2f8f83','#3b7dd8'],c={Cardio:{id:uid()+'a',nom:'Cardio',couleur:P[0]},Renforcement:{id:uid()+'b',nom:'Renforcement',couleur:P[4]},Souplesse:{id:uid()+'c',nom:'Souplesse',couleur:P[3]}};
  S.categories=Object.values(c);
  const m={Course:'Cardio',Marche:'Cardio','Vélo':'Cardio',Natation:'Cardio',Musculation:'Renforcement',Yoga:'Souplesse'};
  S.types.forEach(t=>{if(!t.cat&&m[t.nom])t.cat=c[m[t.nom]].id})}}}
migrer();
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=s=>{const[a,m,j]=s.split('-').map(Number);return new Date(a,m-1,j,12)};
const plus=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return iso(d)};
const auj=()=>iso(new Date());
const long=s=>date(s).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});

/* Cycle : un premier jour = jour de règles sans règles les 2 jours précédents */
const debuts=()=>Object.keys(D.regles).filter(s=>!D.regles[plus(s,-1)]&&!D.regles[plus(s,-2)]).sort();
const ovulations=()=>new Set(debuts().map(s=>plus(s,-14)));

/* Habitudes */
const num=s=>{const[a,m,j]=s.split('-').map(Number);return Date.UTC(a,m-1,j)/864e5};
const lundi=s=>num(s)-((date(s).getDay()+6)%7);
function bloc(h,s){ /* numéro de la période (jour, semaine, mois, année) depuis le début */
 const a=date(s),b=date(h.debut);let k;
 if(h.periode==='jour')k=num(s)-num(h.debut);
 else if(h.periode==='semaine')k=(lundi(s)-lundi(h.debut))/7;
 else if(h.periode==='mois')k=(a.getFullYear()-b.getFullYear())*12+a.getMonth()-b.getMonth();
 else k=a.getFullYear()-b.getFullYear();
 return Math.floor(k/h.tous)}
const prevu=(h,s)=>s>=h.debut&&(h.periode!=='jour'||((num(s)-num(h.debut))%h.tous===0&&h.semaine.includes(date(s).getDay())));
function totaux(h){const t={};for(const[s,n]of Object.entries(h.log)){const k=bloc(h,s);t[k]=(t[k]||0)+n}return t}
function serie(h,s){const t=totaux(h);let n=0,c=s,courant=bloc(h,s),vu=new Set();
 while(c>=h.debut){const k=bloc(h,c);if(!vu.has(k)&&(h.periode!=='jour'||prevu(h,c))){vu.add(k);if((t[k]||0)>=h.objectif)n++;else if(k!==courant)break}c=plus(c,-1)}return n}

let onglet='cal',mois=auj().slice(0,7),jourH=auj(),vuAuj=auj();
function rendre(){
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===onglet));
 $('#titre').textContent={cal:'Calendrier',hab:'Habitudes',som:'Sommeil',spo:'Sport',reg:'Réglages'}[onglet];
 ({cal:vueCal,hab:vueHab,som:vueSom,spo:vueSport,reg:vueReg})[onglet]()}
function vueCal(){
 const[a,m]=mois.split('-').map(Number),p=new Date(a,m-1,1,12),nb=new Date(a,m,0).getDate(),o=ovulations();
 let g=['L','M','M','J','V','S','D'].map(x=>`<div class="dow">${x}</div>`).join('')+'<div></div>'.repeat((p.getDay()+6)%7);
 for(let j=1;j<=nb;j++){const s=`${mois}-${String(j).padStart(2,'0')}`,inf=D.jours[s]||{},n=(inf.s||[]).length;
  g+=`<button class="jour ${D.regles[s]?'r':o.has(s)?'o':''} ${s===auj()?'t':''}" data-jour="${s}" aria-label="${long(s)}${D.regles[s]?', règles':''}${o.has(s)?', ovulation probable':''}">${j}<small>${o.has(s)?'ovu.':''}</small><small>${n?'●'.repeat(Math.min(n,3)):''}${inf.note?'✎':''}</small></button>`}
 $('#vue').innerHTML=`<div class="row sp"><button data-mois="-1" aria-label="Mois précédent">‹</button><b>${p.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</b><button data-mois="1" aria-label="Mois suivant">›</button></div><div class="grid">${g}</div>
 <p class="leg">🟥 règles · ┆ovu.┆ jour probable d'ovulation (14 j avant un 1er jour de règles) · ● symptômes · ✎ note</p>
 <p class="leg">Estimation indicative : à ne pas utiliser comme contraception.</p>
 <button class="p" data-jour="${auj()}" style="width:100%">Saisir aujourd'hui</button>`}
function ouvrir(html){const f=$('#feuille');f.innerHTML=html;if(!f.open)f.showModal();f.scrollTop=0}
const fermer=()=>$('#feuille').close();
function feuilleJour(s){
 const inf=D.jours[s]||{s:[],note:''};
 const liste=D.symptomes.filter(x=>x.actif||inf.s.includes(x.id));
 ouvrir(`<div class="row sp"><b>${long(s)}</b><button data-x>Fermer</button></div>
 ${ovulations().has(s)?'<p style="color:var(--ovu)"><b>Jour probable d\'ovulation</b></p>':''}
 <h2>Règles</h2><div class="chips"><button class="${D.regles[s]?'on':''}" data-regle="${s}">${D.regles[s]?'✓ Jour de règles':'Marquer comme jour de règles'}</button></div>
 ${debuts().includes(s)?'<p class="mu">Premier jour des règles</p>':''}
 <h2>Symptômes</h2><div class="chips">${liste.map(x=>`<button class="${inf.s.includes(x.id)?'on':''}" data-symp="${x.id}" data-s="${s}">${esc(x.nom)}</button>`).join('')||'<span class="mu">Liste vide</span>'}</div>
 <form id="fsymp" data-s="${s}" class="row" style="margin-top:10px"><input name="nom" placeholder="Nouveau symptôme" required><button>Ajouter</button></form>
 <label>Note<input id="note" data-s="${s}" value="${esc(inf.note||'')}"></label>`)}
const infos=s=>D.jours[s]||(D.jours[s]={s:[],note:''});
const unite={jour:'jour',semaine:'semaine',mois:'mois',annee:'an'};
const rythme=h=>h.tous>1?`tous les ${h.tous} ${h.periode==='mois'?'mois':unite[h.periode]+'s'}`:`par ${unite[h.periode]}`;
function carte(h){
 const t=totaux(h)[bloc(h,jourH)]||0;
 if(h.type==='libre'){const sum=o=>Object.entries(o).filter(([s])=>s>=h.debut&&bloc(h,s)===bloc(h,jourH)).reduce((a,[,n])=>a+n,0);
  return `<div class="card row">${h.moins?`<button class="rond" data-m="${h.id}" aria-label="Moins">−</button>`:''}<div class="grow" data-edit="${h.id}"><b>${esc(h.nom)}</b><div class="mu">${h.plus?'+'+sum(h.log):''} ${h.moins?'−'+sum(h.neg):''} · remise à zéro ${rythme(h)}</div></div>${h.plus?`<button class="rond p" data-p="${h.id}" aria-label="Plus">+</button>`:''}</div>`}
 const ok=t>=h.objectif,n=serie(h,jourH);
 return `<div class="card ${ok?'ok':''}"><div class="row"><div class="grow" data-edit="${h.id}"><b>${esc(h.nom)}</b><div class="mu">${t} / ${h.objectif} ${rythme(h)} · série : ${n}</div></div>${(h.log[jourH]||0)>0?`<button class="rond" data-annul="${h.id}" aria-label="Annuler une fois">↺</button>`:''}<button class="rond p" data-p="${h.id}" aria-label="Fait">${ok?'✓':'+'}</button></div><progress max="${h.objectif}" value="${Math.min(t,h.objectif)}"></progress></div>`}
function vueHab(){
 const L=D.habitudes.filter(h=>jourH>=h.debut);
 const rec=L.filter(h=>h.type==='rec'&&(h.periode!=='jour'||prevu(h,jourH)));
 const lib=L.filter(h=>h.type==='libre'),todo=L.filter(h=>h.type==='todo'&&(!h.fait||h.fait===jourH));
 const sec=(t,x,f)=>x.length?`<h2>${t}</h2>${x.map(f).join('')}`:'';
 $('#vue').innerHTML=`<div class="row sp"><button data-jh="-1" aria-label="Jour précédent">‹</button><b>${jourH===auj()?"Aujourd'hui":long(jourH)}</b><button data-jh="1" aria-label="Jour suivant" ${jourH>=auj()?'disabled':''}>›</button></div>
 ${sec('Objectifs récurrents',rec,carte)}${sec('Habitudes + / −',lib,carte)}
 ${sec('À faire',todo,h=>`<div class="card row ${h.fait?'ok':''}"><button class="rond" data-todo="${h.id}" aria-label="Terminer">${h.fait?'✓':''}</button><div class="grow" data-edit="${h.id}"><b>${esc(h.nom)}</b>${h.echeance?`<div class="mu">pour le ${long(h.echeance)}</div>`:''}</div></div>`)}
 ${rec.length+lib.length+todo.length?'':'<p class="mu">Aucun tracker pour ce jour.</p>'}
 <button class="p" data-nouveau style="width:100%;margin-top:12px">+ Nouveau tracker</button><p class="mu">Touche le nom d'un tracker pour le modifier.</p>`}
function feuilleHab(id){
 const h=D.habitudes.find(x=>x.id===id)||{type:'rec',nom:'',periode:'jour',tous:1,objectif:1,semaine:[0,1,2,3,4,5,6],plus:true,moins:true,debut:jourH,echeance:''};
 const opt=(v,t,c)=>`<option value="${v}" ${v===c?'selected':''}>${t}</option>`;
 ouvrir(`<div class="row sp"><b>${id?'Modifier':'Nouveau tracker'}</b><button data-x>Fermer</button></div>
 <form id="fhab" data-id="${id||''}"><label>Nom<input name="nom" required value="${esc(h.nom)}"></label>
 <label>Type<select name="type">${opt('rec','Objectif récurrent',h.type)}${opt('libre','Habitude + / −',h.type)}${opt('todo','À faire (une fois)',h.type)}</select></label>
 <div data-si="rec libre"><label>Période<select name="periode">${opt('jour','Jour',h.periode)}${opt('semaine','Semaine',h.periode)}${opt('mois','Mois',h.periode)}${opt('annee','Année',h.periode)}</select></label>
 <label>Toutes les … périodes (1 = chaque)<input name="tous" type="number" min="1" value="${h.tous}"></label></div>
 <div data-si="rec"><label>Nombre de fois souhaité par période<input name="objectif" type="number" min="1" value="${h.objectif}"></label>
 <div class="week" data-jours><div class="mu">Jours concernés</div>${[1,2,3,4,5,6,0].map(i=>`<label><input type="checkbox" name="sem" value="${i}" ${h.semaine.includes(i)?'checked':''}>${['Di','Lu','Ma','Me','Je','Ve','Sa'][i]}</label>`).join('')}</div></div>
 <div data-si="libre" class="week"><label><input type="checkbox" name="plus" ${h.plus?'checked':''}>Bouton +</label><label><input type="checkbox" name="moins" ${h.moins?'checked':''}>Bouton −</label></div>
 <div data-si="rec libre"><label>Date de début<input name="debut" type="date" required value="${h.debut}"></label></div>
 <div data-si="todo"><label>Échéance (facultative)<input name="echeance" type="date" value="${h.echeance||''}"></label></div>
 <button class="p" style="width:100%;margin-top:10px">Enregistrer</button></form>
 ${id?`<button data-suppr="${id}" style="width:100%;margin-top:8px">Supprimer ce tracker</button>`:''}`);adapter()}
function adapter(){const f=$('#fhab');if(!f)return;
 f.querySelectorAll('[data-si]').forEach(e=>e.hidden=!e.dataset.si.includes(f.elements.type.value));
 f.querySelector('[data-jours]').hidden=f.elements.periode.value!=='jour'}
/* Sommeil : minutes dormies, rangées à la date du réveil */
let nbJ=7,jourS=auj();
const duree=m=>`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`;
function graphique(jours){
 const v=jours.map(s=>D.sommeil[s]),max=Math.max(10,...v.filter(x=>x!=null).map(x=>Math.ceil(x/60)));
 const L=340,H=200,g=28,bas=H-22,pas=(L-g)/jours.length,y=m=>bas-m/(max*60)*(bas-10);
 let o='';for(let h=0;h<=max;h+=2)o+=`<line x1="${g}" x2="${L}" y1="${y(h*60)}" y2="${y(h*60)}" class="gl"/><text x="${g-4}" y="${y(h*60)+4}" text-anchor="end">${h} h</text>`;
 jours.forEach((s,i)=>{const x=g+i*pas,m=v[i],d=date(s);
  if(m!=null)o+=`<rect class="barre ${s===jourS?'sel':''}" x="${x+pas*.15}" width="${pas*.7}" y="${y(m)}" height="${bas-y(m)}" rx="2"/>`;
  if(nbJ===7||(jours.length-1-i)%5===0)o+=`<text x="${x+pas/2}" y="${H-6}" text-anchor="middle">${nbJ===7?d.toLocaleDateString('fr-FR',{weekday:'short'}):d.getDate()+'/'+(d.getMonth()+1)}</text>`;
  if(nbJ===7&&m!=null)o+=`<text x="${x+pas/2}" y="${y(m)-3}" text-anchor="middle">${Math.floor(m/60)}h${String(m%60).padStart(2,'0')}</text>`;
  o+=`<rect data-nuit="${s}" x="${x}" y="0" width="${pas}" height="${H}" fill="transparent"><title>${long(s)} : ${m==null?'non saisi':duree(m)}</title></rect>`});
 return `<svg viewBox="0 0 ${L+10} ${H}" role="img" aria-label="Durée de sommeil par jour">${o}</svg>`}
function vueSom(){
 const jours=Array.from({length:nbJ},(_,i)=>plus(auj(),i-nbJ+1)),v=jours.map(s=>D.sommeil[s]).filter(x=>x!=null),m=D.sommeil[jourS];
 $('#vue').innerHTML=`<form id="fsom" class="card"><label>Date du réveil<input type="date" id="dsom" name="d" max="${auj()}" value="${jourS}" required></label>
 <div class="row"><label class="grow">Heures<input name="h" type="number" inputmode="numeric" min="0" max="24" required value="${m==null?'':Math.floor(m/60)}"></label><label class="grow">Minutes<input name="min" type="number" inputmode="numeric" min="0" max="59" value="${m==null?'':m%60}"></label></div>
 <button class="p" style="width:100%">Enregistrer</button>${m==null?'':'<button type="button" data-effsom style="width:100%;margin-top:8px">Effacer cette nuit</button>'}</form>
 <div class="chips"><button data-nbj="7" class="${nbJ===7?'on':''}">7 jours</button><button data-nbj="30" class="${nbJ===30?'on':''}">30 jours</button></div>
 <div class="card" style="margin-top:8px">${graphique(jours)}</div>
 <p>${v.length?`Moyenne : <b>${duree(Math.round(v.reduce((a,b)=>a+b)/v.length))}</b> <span class="mu">(${v.length} nuit${v.length>1?'s':''} saisie${v.length>1?'s':''})</span>`:'<span class="mu">Aucune nuit saisie sur cette période.</span>'}</p>
 <p class="mu">Touche une barre pour modifier ce jour.</p>`}

/* Sport */
const PAL=['#c9415c','#e08a2e','#c9a227','#2f8f83','#3b7dd8','#7b3f61','#7c5cc4','#6b7a2f'],GRIS='#9a8d95';
const SP=()=>D.sport;
const lundiDe=s=>plus(s,-((date(s).getDay()+6)%7));
const dansPeriode=(o,s)=>o.periode==='semaine'?lundiDe(s)===lundiDe(auj()):s.slice(0,7)===auj().slice(0,7);
const fmtMin=m=>m>=60?`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`:`${m} min`;
const fmtCourt=m=>m>=60?`${Math.floor(m/60)}h${String(m%60).padStart(2,'0')}`:`${m}'`;
const typeDe=x=>SP().types.find(t=>t.id===x.typeId);
const catDeType=t=>t&&SP().categories.find(c=>c.id===t.cat);
const nomSeance=x=>{const t=typeDe(x);return t?t.nom:(x.typeNom||'?')};
const catSeance=x=>catDeType(typeDe(x))||null;
const coulSeance=x=>(catSeance(x)||{}).couleur||GRIS;
const groupes=()=>{const S=SP();return [...S.categories.map(c=>({c,ts:S.types.filter(t=>t.cat===c.id)})),{c:null,ts:S.types.filter(t=>!S.categories.some(c=>c.id===t.cat))}].filter(g=>g.ts.length)};
let statVue='barres',statTemps=true;
try{const u=JSON.parse(localStorage.getItem('monsuivi.ui')||'{}');if(u.sv)statVue=u.sv;if(u.st===false)statTemps=false}catch(e){}
const saveUi=()=>{try{localStorage.setItem('monsuivi.ui',JSON.stringify({sv:statVue,st:statTemps}))}catch(e){}};
const valeur=o=>SP().seances.filter(x=>dansPeriode(o,x.date)&&(!o.types.length||o.types.includes(x.typeId))).reduce((a,x)=>a+(o.mesure==='minutes'?x.duree:1),0);
const nomObj=o=>{if(o.nom)return o.nom;const n=o.types.map(id=>(SP().types.find(t=>t.id===id)||{}).nom).filter(Boolean);
 return `${o.cible} ${o.mesure==='minutes'?'min':'séances'} par ${o.periode==='semaine'?'semaine':'mois'}${n.length?' ('+(n.length>3?n.length+' sports':n.join(', '))+')':''}`};
function donneesStat(){
 const S=SP(),sem=Array.from({length:8},(_,i)=>plus(lundiDe(auj()),-7*(7-i)));
 const cats=S.categories.map(c=>({id:c.id,nom:c.nom,couleur:c.couleur}));
 const lignes=sem.map(w=>{const xs=S.seances.filter(x=>lundiDe(x.date)===w);return {w,xs,min:xs.reduce((a,x)=>a+x.duree,0),par:id=>xs.filter(x=>((catSeance(x)||{}).id||'')===id)}});
 if(lignes.some(l=>l.par('').length))cats.push({id:'',nom:'Sans catégorie',couleur:GRIS});
 return {cats,lignes}}
const dc=w=>{const d=date(w);return `${d.getDate()}/${d.getMonth()+1}`};
function statBarres(d){
 const L=340,H=statTemps?220:208,g=24,bas=H-(statTemps?36:24),pas=(L-g)/8,max=Math.max(4,...d.lignes.map(l=>l.xs.length)),u=(bas-18)/max;
 let o='';for(let k=0;k<=max;k+=max>8?2:1)o+=`<line x1="${g}" x2="${L}" y1="${bas-k*u}" y2="${bas-k*u}" class="gl"/><text x="${g-4}" y="${bas-k*u+4}" text-anchor="end">${k}</text>`;
 d.lignes.forEach((l,i)=>{const x=g+i*pas;let h=0;
  d.cats.forEach(c=>{const n=l.par(c.id).length;if(!n)return;o+=`<rect x="${x+pas*.15}" width="${pas*.7}" y="${bas-(h+n)*u}" height="${n*u}" fill="${c.couleur}" stroke="var(--card)" stroke-width="1.5"><title>${esc(c.nom)} : ${n} séance${n>1?'s':''}</title></rect>`;h+=n});
  if(l.xs.length)o+=`<text x="${x+pas/2}" y="${bas-h*u-3}" text-anchor="middle" class="tot">${l.xs.length}</text>`;
  o+=`<text x="${x+pas/2}" y="${bas+13}" text-anchor="middle">${dc(l.w)}</text>`;
  if(statTemps&&l.min)o+=`<text x="${x+pas/2}" y="${bas+26}" text-anchor="middle">${fmtCourt(l.min)}</text>`});
 return `<svg viewBox="0 0 ${L+10} ${H}" role="img" aria-label="Séances par semaine et par catégorie">${o}</svg>`}
function statPastilles(d){
 const ordre=x=>d.cats.findIndex(c=>c.id===((catSeance(x)||{}).id||''));
 return [...d.lignes].reverse().map(l=>`<div class="lp"><div class="lw">${dc(l.w)}</div><div class="grow dots">${[...l.xs].sort((a,b)=>ordre(a)-ordre(b)).map(x=>`<i style="background:${coulSeance(x)}" title="${esc(nomSeance(x))} · ${fmtMin(x.duree)}"></i>`).join('')||'<span class="mu">–</span>'}</div><div class="mu lt">${l.xs.length} séance${l.xs.length>1?'s':''}${statTemps&&l.min?' · '+fmtMin(l.min):''}</div></div>`).join('')}
function statGrille(d){
 const mx=Math.max(1,...d.cats.flatMap(c=>d.lignes.map(l=>l.par(c.id).length)));
 const th=d.lignes.map(l=>`<th>${dc(l.w)}</th>`).join('');
 const rows=d.cats.map(c=>`<tr><th class="cl"><i style="background:${c.couleur}"></i>${esc(c.nom)}</th>${d.lignes.map(l=>{const n=l.par(c.id).length;return `<td style="${n?`background:color-mix(in srgb,${c.couleur} ${25+n/mx*45}%,var(--card))`:''}">${n||''}</td>`}).join('')}</tr>`).join('');
 return `<table class="grille"><tr><th></th>${th}</tr>${rows}<tr class="tt"><th class="cl">Total</th>${d.lignes.map(l=>`<td>${l.xs.length||''}</td>`).join('')}</tr>${statTemps?`<tr class="tm"><th class="cl">Temps</th>${d.lignes.map(l=>`<td>${l.min?fmtCourt(l.min):''}</td>`).join('')}</tr>`:''}</table>`}
function vueSport(){
 const S=SP(),sem=S.seances.filter(x=>lundiDe(x.date)===lundiDe(auj())),min=sem.reduce((a,x)=>a+x.duree,0);
 const hist=[...S.seances].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,15);
 const d=donneesStat(),vues={barres:'Barres',pastilles:'Pastilles',grille:'Grille'};
 const legende=`<div class="chips" style="margin-top:8px">${d.cats.map(c=>`<span class="pt"><i style="background:${c.couleur}"></i>${esc(c.nom)} · ${d.lignes.reduce((a,l)=>a+l.par(c.id).length,0)}</span>`).join('')}</div>`;
 const optCat=`<option value="">Sans catégorie</option>${S.categories.map(c=>`<option value="${c.id}">${esc(c.nom)}</option>`).join('')}`;
 const mesSports=[...S.categories.map(c=>({c,ts:S.types.filter(t=>t.cat===c.id)})),{c:null,ts:S.types.filter(t=>!S.categories.some(c=>c.id===t.cat))}].filter(g=>g.ts.length).map(g=>`<div class="mu gh"><i style="background:${g.c?g.c.couleur:GRIS}"></i>${g.c?esc(g.c.nom):'Sans catégorie'}</div><div class="chips">${g.ts.map(t=>`<button data-esp="${t.id}">${esc(t.nom)}</button>`).join('')}</div>`).join('');
 $('#vue').innerHTML=`<button class="p" data-ns style="width:100%;margin-top:8px">+ Nouvelle séance</button>
 <p>Cette semaine : <b>${sem.length} séance${sem.length>1?'s':''}</b>${sem.length?` · ${fmtMin(min)}`:''}</p>
 <h2>Objectifs</h2>${S.objectifs.map(o=>{const v=valeur(o),ok=v>=o.cible;return `<div class="card ${ok?'ok':''}" data-eo="${o.id}"><b>${esc(nomObj(o))}</b><div class="mu">${o.mesure==='minutes'?fmtMin(v):v} / ${o.mesure==='minutes'?fmtMin(o.cible):o.cible} ${o.periode==='semaine'?'cette semaine':'ce mois-ci'}${ok?' ✓':''}</div><progress max="${o.cible}" value="${Math.min(v,o.cible)}"></progress></div>`}).join('')||'<p class="mu">Aucun objectif.</p>'}
 <button data-no style="width:100%">+ Nouvel objectif</button>
 <h2>Séances des 8 dernières semaines</h2>
 <div class="chips">${Object.entries(vues).map(([k,t])=>`<button data-sv="${k}" class="${statVue===k?'on':''}">${t}</button>`).join('')}</div>
 <label class="ck"><input type="checkbox" id="stt" ${statTemps?'checked':''}>Afficher le temps cumulé</label>
 <div class="card">${statVue==='barres'?statBarres(d):statVue==='pastilles'?statPastilles(d):statGrille(d)}</div>${d.cats.length?legende:''}
 <h2>Historique</h2>${hist.map(x=>`<div class="card row" data-es="${x.id}"><i class="pt2" style="background:${coulSeance(x)}"></i><div class="grow"><b>${esc(nomSeance(x))}</b> · ${fmtMin(x.duree)}<div class="mu">${long(x.date)}${x.note?' · '+esc(x.note):''}</div></div><span class="mu">›</span></div>`).join('')||'<p class="mu">Aucune séance pour le moment.</p>'}
 <h2>Mes sports</h2>${mesSports}
 <form id="fsport" class="row" style="margin-top:10px;flex-wrap:wrap"><input name="nom" placeholder="Ajouter un sport" required style="flex:1 1 100%"><select name="cat" class="grow">${optCat}</select><button>Ajouter</button></form>
 <h2>Catégories</h2><div class="chips">${S.categories.map(c=>`<button data-ecat="${c.id}"><i class="pt2" style="background:${c.couleur};display:inline-block;margin-right:6px"></i>${esc(c.nom)}</button>`).join('')||'<span class="mu">Aucune catégorie.</span>'}</div>
 <form id="fcat" class="row" style="margin-top:10px"><input name="nom" placeholder="Nouvelle catégorie" required><button>Ajouter</button></form>
 <p class="mu">Touche un sport ou une catégorie pour la modifier ou la supprimer. Les séances déjà enregistrées sont conservées.</p>`}
function feuilleSeance(id){
 const S=SP(),x=S.seances.find(s=>s.id===id)||{date:auj(),typeId:'',duree:30,note:''};
 if(!S.types.length)return alert("Ajoute d'abord un sport dans « Mes sports ».");
 const orph=x.typeId&&!S.types.some(t=>t.id===x.typeId)?`<option value="${x.typeId}" selected>${esc(x.typeNom||'?')} (supprimé)</option>`:'';
 ouvrir(`<div class="row sp"><b>${id?'Modifier la séance':'Nouvelle séance'}</b><button data-x>Fermer</button></div>
 <form id="fseance" data-id="${id||''}"><label>Date<input type="date" name="date" max="${auj()}" required value="${x.date}"></label>
 <label>Sport<select name="type" required>${orph}${groupes().map(g=>`<optgroup label="${g.c?esc(g.c.nom):'Sans catégorie'}">${g.ts.map(t=>`<option value="${t.id}" ${t.id===x.typeId?'selected':''}>${esc(t.nom)}</option>`).join('')}</optgroup>`).join('')}</select></label>
 <label>Durée (minutes)<input name="duree" type="number" inputmode="numeric" min="1" max="1440" required value="${x.duree}"></label>
 <label>Note (facultatif)<input name="note" value="${esc(x.note||'')}"></label>
 <button class="p" style="width:100%;margin-top:10px">Enregistrer</button></form>
 ${id?`<button data-supprs="${id}" style="width:100%;margin-top:8px">Supprimer cette séance</button>`:''}`)}
function feuilleObj(id){
 const o=SP().objectifs.find(s=>s.id===id)||{nom:'',mesure:'seances',periode:'semaine',cible:3,types:[]};
 const opt=(v,t,c)=>`<option value="${esc(v)}" ${v===c?'selected':''}>${esc(t)}</option>`;
 ouvrir(`<div class="row sp"><b>${id?"Modifier l'objectif":'Nouvel objectif'}</b><button data-x>Fermer</button></div>
 <form id="fobj" data-id="${id||''}"><label>Je veux atteindre<input name="cible" type="number" min="1" required value="${o.cible}"></label>
 <label>Mesuré en<select name="mesure">${opt('seances','séances',o.mesure)}${opt('minutes','minutes',o.mesure)}</select></label>
 <label>Par<select name="periode">${opt('semaine','semaine',o.periode)}${opt('mois','mois',o.periode)}</select></label>
 <div class="mu" style="margin-top:12px">Sports concernés <span>(aucun coché = tous)</span></div>
 ${groupes().map(g=>`<div class="ckg"><label class="ck"><input type="checkbox" data-cg><b>${g.c?esc(g.c.nom):'Sans catégorie'}</b></label>${g.ts.map(t=>`<label class="ck sub"><input type="checkbox" name="types" value="${t.id}" ${o.types.includes(t.id)?'checked':''}>${esc(t.nom)}</label>`).join('')}</div>`).join('')||'<p class="mu">Aucun sport dans la liste.</p>'}
 <label>Nom (facultatif)<input name="nom" value="${esc(o.nom||'')}"></label>
 <button class="p" style="width:100%;margin-top:10px">Enregistrer</button></form>
 ${id?`<button data-supprobj="${id}" style="width:100%;margin-top:8px">Supprimer cet objectif</button>`:''}`)}
function feuilleSport(id){
 const S=SP(),t=S.types.find(x=>x.id===id);if(!t)return;
 ouvrir(`<div class="row sp"><b>Modifier le sport</b><button data-x>Fermer</button></div>
 <form id="fesport" data-id="${id}"><label>Nom<input name="nom" required value="${esc(t.nom)}"></label>
 <label>Catégorie<select name="cat"><option value="">Sans catégorie</option>${S.categories.map(c=>`<option value="${c.id}" ${c.id===t.cat?'selected':''}>${esc(c.nom)}</option>`).join('')}</select></label>
 <button class="p" style="width:100%;margin-top:10px">Enregistrer</button></form>
 <button data-supprsp="${id}" style="width:100%;margin-top:8px">Supprimer ce sport</button>`)}
function feuilleCat(id){
 const c=SP().categories.find(x=>x.id===id);if(!c)return;
 ouvrir(`<div class="row sp"><b>Modifier la catégorie</b><button data-x>Fermer</button></div>
 <form id="fecat" data-id="${id}"><label>Nom<input name="nom" required value="${esc(c.nom)}"></label>
 <div class="mu">Couleur</div><div>${PAL.map(p=>`<label class="sw"><input type="radio" name="couleur" value="${p}" ${p===c.couleur?'checked':''}><span style="background:${p}"></span></label>`).join('')}</div>
 <button class="p" style="width:100%;margin-top:10px">Enregistrer</button></form>
 <button data-supprcat="${id}" style="width:100%;margin-top:8px">Supprimer cette catégorie</button>`)}

/* Balayage horizontal du calendrier */
const changerMois=n=>{const[a,m]=mois.split('-').map(Number);mois=iso(new Date(a,m-1+n,1,12)).slice(0,7)};
let depart=null;
$('main').addEventListener('touchstart',e=>{depart=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
$('main').addEventListener('touchend',e=>{if(!depart||onglet!=='cal')return;const t=e.changedTouches[0],x=t.clientX-depart[0],y=t.clientY-depart[1];depart=null;
 if(Math.abs(x)>60&&Math.abs(x)>1.5*Math.abs(y)){changerMois(x<0?1:-1);rendre()}});

function vueReg(){
 $('#vue').innerHTML=`<h2>Ma liste de symptômes</h2>${D.symptomes.filter(x=>x.actif).map(x=>`<div class="card row"><span class="grow">${esc(x.nom)}</span><button data-ren="${x.id}">Renommer</button><button data-ret="${x.id}" aria-label="Retirer">✕</button></div>`).join('')}
 <form id="fsymp" class="row"><input name="nom" placeholder="Nouveau symptôme" required><button class="p">Ajouter</button></form>
 <h2>Sauvegarde</h2><p class="mu">Tes données restent sur ce téléphone. Exporte-les régulièrement : effacer les données du site les supprime.</p>
 <div class="row"><button data-export>Exporter</button><button data-import>Importer</button></div><input type="file" id="fichier" accept=".json,application/json" hidden>`}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-edit],[data-nuit],[data-es],[data-eo]');if(!b)return;const d=b.dataset,h=id=>D.habitudes.find(x=>x.id===id);
 if(d.tab){onglet=d.tab}
 else if('x'in d)return fermer();
 else if(d.mois)changerMois(+d.mois);
 else if(d.nuit)jourS=d.nuit;
 else if(d.nbj)nbJ=+d.nbj;
 else if('effsom'in d){delete D.sommeil[jourS];save()}
 else if(d.jour)return feuilleJour(d.jour);
 else if(d.regle){D.regles[d.regle]?delete D.regles[d.regle]:D.regles[d.regle]=1;save();feuilleJour(d.regle)}
 else if(d.symp){const i=infos(d.s),k=i.s.indexOf(d.symp);k<0?i.s.push(d.symp):i.s.splice(k,1);save();feuilleJour(d.s)}
 else if(d.jh){const n=plus(jourH,+d.jh);if(n<=auj())jourH=n}
 else if('nouveau'in d)return feuilleHab();
 else if(d.edit)return feuilleHab(d.edit);
 else if(d.p){const x=h(d.p);x.log[jourH]=(x.log[jourH]||0)+1;save()}
 else if(d.m){const x=h(d.m);x.neg[jourH]=(x.neg[jourH]||0)+1;save()}
 else if(d.annul){const x=h(d.annul);if(--x.log[jourH]<=0)delete x.log[jourH];save()}
 else if(d.todo){const x=h(d.todo);x.fait=x.fait?null:jourH;save()}
 else if(d.suppr){if(!confirm('Supprimer ce tracker et son historique ?'))return;D.habitudes=D.habitudes.filter(x=>x.id!==d.suppr);save();fermer()}
 else if(d.ren){const x=D.symptomes.find(x=>x.id===d.ren),n=prompt('Nouveau nom',x.nom);if(n&&n.trim()){x.nom=n.trim();save()}}
 else if(d.ret){if(confirm("Retirer de la liste ? L'historique est conservé.")){D.symptomes.find(x=>x.id===d.ret).actif=false;save()}}
 else if('ns'in d)return feuilleSeance();
 else if(d.es)return feuilleSeance(d.es);
 else if('no'in d)return feuilleObj();
 else if(d.eo)return feuilleObj(d.eo);
 else if(d.esp)return feuilleSport(d.esp);
 else if(d.ecat)return feuilleCat(d.ecat);
 else if(d.sv){statVue=d.sv;saveUi()}
 else if(d.supprs){if(!confirm('Supprimer cette séance ?'))return;SP().seances=SP().seances.filter(x=>x.id!==d.supprs);save();fermer()}
 else if(d.supprobj){if(!confirm('Supprimer cet objectif ?'))return;SP().objectifs=SP().objectifs.filter(x=>x.id!==d.supprobj);save();fermer()}
 else if(d.supprsp){const t=SP().types.find(x=>x.id===d.supprsp);if(!confirm(`Supprimer « ${t.nom} » de la liste ? Les séances déjà enregistrées sont conservées.`))return;SP().types=SP().types.filter(x=>x.id!==d.supprsp);SP().objectifs.forEach(o=>o.types=o.types.filter(i=>i!==d.supprsp));save();fermer()}
 else if(d.supprcat){const c=SP().categories.find(x=>x.id===d.supprcat);if(!confirm(`Supprimer la catégorie « ${c.nom} » ? Ses sports passeront en « Sans catégorie ».`))return;SP().categories=SP().categories.filter(x=>x.id!==d.supprcat);SP().types.forEach(t=>{if(t.cat===d.supprcat)t.cat=''});save();fermer()}
 else if('export'in d){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download=`mon-suivi-${auj()}.json`;a.click();return}
 else if('import'in d)return $('#fichier').click();
 else return;
 rendre()});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));
 if(f.id==='fsymp'){const n=v.nom.trim();if(!n)return;let x=D.symptomes.find(x=>x.nom.toLowerCase()===n.toLowerCase());
  if(x)x.actif=true;else D.symptomes.push(x={id:uid(),nom:n,actif:true});
  if(f.dataset.s){const i=infos(f.dataset.s);if(!i.s.includes(x.id))i.s.push(x.id)}
  save();rendre();if(f.dataset.s)feuilleJour(f.dataset.s)}
 if(f.id==='fsport'){const n=v.nom.trim();if(n&&!SP().types.some(t=>t.nom.toLowerCase()===n.toLowerCase()))SP().types.push({id:uid(),nom:n,cat:v.cat||''});save();rendre()}
 if(f.id==='fesport'){const t=SP().types.find(t=>t.id===f.dataset.id);if(t){t.nom=v.nom.trim()||t.nom;t.cat=v.cat||''}save();fermer();rendre()}
 if(f.id==='fcat'){const n=v.nom.trim();if(n&&!SP().categories.some(c=>c.nom.toLowerCase()===n.toLowerCase()))SP().categories.push({id:uid(),nom:n,couleur:PAL[SP().categories.length%PAL.length]});save();rendre()}
 if(f.id==='fecat'){const c=SP().categories.find(c=>c.id===f.dataset.id);if(c){c.nom=v.nom.trim()||c.nom;c.couleur=v.couleur||c.couleur}save();fermer();rendre()}
 if(f.id==='fseance'){const x=SP().seances.find(s=>s.id===f.dataset.id),t=SP().types.find(t=>t.id===v.type);const o={date:v.date,typeId:v.type,typeNom:t?t.nom:(x&&x.typeNom)||'?',duree:Math.max(1,parseInt(v.duree)||1),note:v.note.trim()};x?Object.assign(x,o):SP().seances.push({id:uid(),...o});save();fermer();rendre()}
 if(f.id==='fobj'){const o={cible:Math.max(1,parseInt(v.cible)||1),mesure:v.mesure,periode:v.periode,types:new FormData(f).getAll('types'),nom:v.nom.trim()};const x=SP().objectifs.find(s=>s.id===f.dataset.id);x?Object.assign(x,o):SP().objectifs.push({id:uid(),...o});save();fermer();rendre()}
 if(f.id==='fsom'){const t=(parseInt(v.h)||0)*60+(parseInt(v.min)||0);if(t>1440)return alert('Durée supérieure à 24 h.');jourS=v.d;D.sommeil[v.d]=t;save();rendre()}
 if(f.id==='fhab'){if(!v.nom.trim())return;const sem=new FormData(f).getAll('sem').map(Number);
  const o={nom:v.nom.trim(),type:v.type,periode:v.periode,tous:Math.max(1,parseInt(v.tous)||1),objectif:Math.max(1,parseInt(v.objectif)||1),semaine:sem.length?sem:[0,1,2,3,4,5,6],plus:!!v.plus||!v.moins,moins:!!v.moins,debut:v.debut||jourH,echeance:v.echeance};
  const x=D.habitudes.find(x=>x.id===f.dataset.id);x?Object.assign(x,o):D.habitudes.push({id:uid(),log:{},neg:{},fait:null,...o});save();fermer();rendre()}});
document.addEventListener('input',e=>{if(e.target.id==='note'){infos(e.target.dataset.s).note=e.target.value;save()}});
document.addEventListener('change',async e=>{adapter();if(e.target.id==='stt'){statTemps=e.target.checked;saveUi();rendre()}if('cg'in e.target.dataset)e.target.closest('.ckg').querySelectorAll('[name=types]').forEach(c=>c.checked=e.target.checked);if(e.target.id==='dsom'&&e.target.value){jourS=e.target.value;rendre()}if(e.target.id==='fichier'&&e.target.files[0]){try{const n=JSON.parse(await e.target.files[0].text());if(!n.regles||!n.jours||!Array.isArray(n.symptomes)||!Array.isArray(n.habitudes))throw 0;if(confirm('Remplacer les données actuelles ?')){D=Object.assign(defaut(),n);migrer();save();rendre()}}catch(x){alert('Fichier de sauvegarde non valide.')}}});
$('#feuille').addEventListener('close',rendre);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vuAuj!==auj()){vuAuj=jourH=jourS=auj();rendre()}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
navigator.storage?.persist?.();
rendre();
