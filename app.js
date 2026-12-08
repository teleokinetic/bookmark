'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',keep:'<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
 maybe:'<path d="M8.6 8.2a3.6 3.6 0 0 1 7 .9c0 2.8-3.6 3-3.6 5.7M12 18.6h.01"/>',
 dash:'<circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/>',
 undo:'<path d="M9 5 4 10l5 5"/><path d="M4 10h10a6 6 0 0 1 0 12h-2"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M8 10.5h5M10.5 8v5"/>',
 share:'<path d="M12 15V3M8 7l4-4 4 4"/><path d="M7 10H5v11h14V10h-2"/>',
 print:'<path d="M7 8V3h10v5M7 17H3V9h18v8h-4"/><path d="M7 14h10v7H7z"/>',
 check:'<path d="m4.5 12.5 4.5 4.5L19.5 6.5"/>',
 link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',text:'<path d="M5 6h14M5 10h14M5 14h10M5 18h7"/>',chevd:'<path d="m7 10 5 5 5-5"/>',chevl:'<path d="m15 5-7 7 7 7"/>',chevr:'<path d="m9 5 7 7-7 7"/>'
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>'}
$('.close').innerHTML=icon('x');

/* ---------- data (bookmark.family.v1 — schema unchanged: {decisions, edits, history:[{id,prev,from}], current}) ---------- */
const byId=new Map(BOOKS.map(b=>[b.id,b])), choices=['Keep','Maybe','Pass'], key='bookmark.family.v1';
const initial=BOOKS.find(b=>b.cover);
let data={decisions:{},edits:{},history:[],current:initial.id},filter='Sorted',editId='';
try{const s=JSON.parse(localStorage.getItem(key)||'null');if(s&&typeof s.decisions==='object'&&s.edits&&Array.isArray(s.history))data=s}catch{}
function saved(){if(shared)return;try{localStorage.setItem(key,JSON.stringify(data));$('#warn').hidden=true}catch{$('#warn').hidden=false}}
/* shared link (#view=…): a read-only snapshot of decisions + edits, carried in the URL; nothing stored online */
const b64e=str=>{let bin='';new TextEncoder().encode(str).forEach(c=>bin+=String.fromCharCode(c));return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const b64d=str=>{const bin=atob(str.replace(/-/g,'+').replace(/_/g,'/'));return new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))};
const codes={Keep:'k',Maybe:'m',Pass:'p'},decode={k:'Keep',m:'Maybe',p:'Pass'};
function shareCode(){const e={};for(const [id,v] of Object.entries(data.edits||{}))if(byId.has(id)&&(v?.title||v?.note))e[id]=[v.title&&v.title!==byId.get(id).title?v.title:'',v.note||''];
 return b64e(JSON.stringify({v:1,t:Date.now(),d:BOOKS.map(b=>codes[state(b)]||'-').join(''),e}))}
function readShared(h){try{const o=JSON.parse(b64d(h.slice(6)));if(o.v!==1||typeof o.d!=='string')throw 0;const decisions={},edits={};
 BOOKS.forEach((b,i)=>{if(decode[o.d[i]])decisions[b.id]=decode[o.d[i]]});for(const [id,[t,n]] of Object.entries(o.e||{}))if(byId.has(id))edits[id]={title:t||byId.get(id).title,note:n||''};
 return {data:{decisions,edits,history:[],current:null},when:o.t}}catch{return {bad:true}}}
let shared=location.hash.startsWith('#view=')?readShared(location.hash):null;
if(shared?.data)data=shared.data;
let page=shared?'view':location.hash==='#list'?'list':'sort';
function state(b){return choices.includes(data.decisions[b.id])?data.decisions[b.id]:'Unsorted'}
function title(b){return data.edits[b.id]?.title||b.title}
function note(b){return data.edits[b.id]?.note||''}
function hasCover(b){return b.cover&&title(b)===b.title}
function total(){return BOOKS.filter(b=>state(b)!=='Unsorted').length}
const num=n=>String(n).padStart(2,'0');
const group=p=>BOOKS.filter(b=>b.p===p);
const subOrder=p=>p===3?'left to right':'top to bottom';
const fromEnd=p=>p===3?'from left':'from top';
const imgPath=(b,type)=>type+'/'+b.id+'.jpg';
function next(p){for(let i=0;i<PILES.length;i++){const a=group((p+i)%PILES.length).filter(b=>state(b)==='Unsorted');if(a.length)return a[0]}return null}
function after(b){return group(b.p).find(item=>item.pos>b.pos&&state(item)==='Unsorted')||next(b.p)}
function current(){const b=byId.get(data.current);return b&&state(b)==='Unsorted'?b:next(b?.p||0)}
function announce(s){$('#live').textContent=s}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const choiceIcon={Keep:'keep',Maybe:'maybe',Pass:'x',Unsorted:'dash'};
function tag(s){return '<span class="tag t-'+s.toLowerCase()+'">'+icon(choiceIcon[s])+s+'</span>'}
const where=b=>PILES[b.p]+' · '+b.pos+' of '+group(b.p).length;

/* ---------- views ---------- */
function sortHeader(b){const t=total(),pct=Math.round(100*t/BOOKS.length);
 return '<header class="top"><div class="bar"><span class="brand">Bookmark</span><span class="tally"><b>'+t+'</b> of '+BOOKS.length+' sorted</span><button class="navbtn" data-go="list">'+icon('list')+'Family list</button></div>'+
 '<button class="where" data-do="guide" aria-haspopup="dialog" aria-label="'+(b?'Pile '+(b.p+1)+', '+esc(where(b))+', counted '+subOrder(b.p)+'. Open pile guide':'Open pile guide')+'">'+
 (b?'<span class="pnum" aria-hidden="true">'+(b.p+1)+'</span><span class="wtext">'+esc(where(b))+'</span><span class="order">'+fromEnd(b.p)+'</span>':'<span class="wtext">All piles</span>')+icon('chevd')+'</button>'+
 '<div class="rail" aria-hidden="true"><i style="width:'+pct+'%"></i></div></header>'}
function card(b){const cover=hasCover(b),named=!!data.edits[b.id]?.title,sub=cover||(!named&&b.author)?b.author:(named?'Named by you':'Not identified · outlined in your photo');
 const stamps='<span class="stamp keep" aria-hidden="true">'+icon('keep')+'Keep</span><span class="stamp pass" aria-hidden="true">'+icon('x')+'Pass</span>';
 if(cover)return '<article class="card is-cover" id="card" data-id="'+b.id+'" aria-label="Current book: '+esc(title(b))+'">'+stamps+
  '<button class="hero" data-photo="'+b.id+'" aria-label="Show your copy in the pile photo"><img src="covers/'+b.cover+'.jpg" alt="Cover of '+esc(title(b))+'" draggable="false"></button>'+
  '<div class="meta"><h1 class="title">'+esc(title(b))+'</h1><p class="author">'+esc(sub)+'</p></div>'+
  '<div class="tools"><button class="spine" data-photo="'+b.id+'" aria-label="Your copy: photographed spine. Tap to see it in the pile"><span class="spinewrap"><img src="'+imgPath(b,'strips')+'" alt="" draggable="false"></span><span class="spinelabel">Your copy'+icon('zoom')+'</span></button>'+
  '<button class="iconbtn" data-edit="'+b.id+'" aria-label="Edit name or add a note">'+icon('edit')+'</button></div></article>';
 return '<article class="card is-photo" id="card" data-id="'+b.id+'" aria-label="Current book: '+esc(title(b))+'">'+stamps+
  '<button class="hero" data-photo="'+b.id+'" aria-label="Enlarge the pile photo" style="--bg:url('+imgPath(b,'near')+')"><img src="'+imgPath(b,'near')+'" alt="Your book outlined among its neighbors" draggable="false"><span class="enl" aria-hidden="true">'+icon('zoom')+'</span></button>'+
  '<div class="meta"><h1 class="title">'+esc(title(b))+'</h1><p class="author">'+esc(sub)+'</p></div>'+
  '<div class="tools"><button class="pill" data-photo="'+b.id+'">'+icon('zoom')+'Enlarge</button><button class="pill" data-edit="'+b.id+'">'+icon('edit')+(named?'Rename':'Name it')+'</button></div></article>'}
function dock(b){const h=data.history[data.history.length-1],lb=h&&byId.get(h.id);
 const rec=lb?'<button class="last" data-review="'+lb.id+'" aria-label="Last: '+esc(title(lb))+', '+state(lb)+'. Tap to change">'+tag(state(lb))+'<span class="ltitle">'+esc(title(lb))+'</span></button>':'<span class="last none">No decisions yet</span>';
 return '<footer class="dock"><div class="receipt">'+rec+'<button class="undo" data-do="undo" '+(h?'':'disabled')+'>'+icon('undo')+'Undo</button></div><div class="decide">'+
  [['Pass','x'],['Maybe','maybe'],['Keep','keep']].map(([v,k])=>'<button class="decision d-'+v.toLowerCase()+'" data-choice="'+v+'" '+(b?'':'disabled')+'>'+icon(k)+'<span>'+v+'</span></button>').join('')+'</div></footer>'}
function sortView(){const b=current();
 return '<div class="view sort">'+sortHeader(b)+'<section class="stage" id="stage">'+(b?card(b):'<div class="card done">'+icon('check')+'<h1 class="title">All '+BOOKS.length+' sorted</h1><p class="author">Your family list is ready, pile by pile.</p><button class="btn primary" data-go="list">'+icon('list')+'Open family list</button></div>')+'</section>'+dock(b)+'</div>'}
function matches(b){return filter==='Sorted'?state(b)!=='Unsorted':state(b)===filter}
function listed(){return BOOKS.filter(matches)}
const count=k=>BOOKS.filter(b=>k==='Sorted'?state(b)!=='Unsorted':state(b)===k).length;
function row(b){return '<button class="item" data-review="'+b.id+'"><span class="spot" aria-label="Spot '+b.pos+'">'+num(b.pos)+'</span><span class="body"><b>'+esc(title(b))+'</b><img class="istrip" src="'+imgPath(b,'strips')+'" alt="" loading="lazy">'+(note(b)?'<small>'+esc(note(b))+'</small>':'')+'</span>'+tag(state(b))+'</button>'}
function listView(){const a=listed(),ro=!!shared;
 if(shared?.bad)return '<div class="view list"><header class="top"><h1 class="pagetitle">Family list</h1></header><div class="scroll"><div class="emptylist"><h2>This link looks incomplete.</h2><p class="author">Ask for the list to be sent again, or copy the whole link.</p></div></div></div>';
 const when=ro&&shared.when?new Date(shared.when).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'';
 return '<div class="view list'+(ro?' shared':'')+'"><header class="top"><div class="bar">'+(ro?'<span class="brand">Bookmark</span>':'<button class="back" data-go="sort">'+icon('chevl')+'Sort</button>')+'<span class="tally right"><b>'+total()+'</b> of '+BOOKS.length+' sorted</span></div><h1 class="pagetitle">Family list</h1>'+(ro?'<p class="sharedline">Book choices'+(when?' as of '+when:'')+' · pile by pile, numbered the way the books sit</p>':'')+
 '<div class="chips" role="radiogroup" aria-label="Show">'+['Sorted',...choices,'Unsorted'].map(k=>'<button class="chip'+(k===filter?' on':'')+'" role="radio" aria-checked="'+(k===filter)+'" data-filter="'+k+'">'+(k==='Sorted'?'All sorted':icon(choiceIcon[k])+k)+'<span class="n">'+count(k)+'</span></button>').join('')+'</div></header>'+
 '<div class="scroll">'+(a.length?PILES.map((n,i)=>{const rows=a.filter(b=>b.p===i);return rows.length?'<section class="group"><h2><span class="pnum">'+(i+1)+'</span>'+n+'<small>spots '+subOrder(i)+'</small></h2>'+rows.map(row).join('')+'</section>':''}).join(''):'<div class="emptylist"><h2>'+(total()?'Nothing marked '+esc(filter)+' yet.':'Your choices will appear here.')+'</h2><button class="btn" data-go="sort">Back to sorting</button></div>')+'</div>'+
 '<footer class="dock ldock"><button class="btn" data-do="print" '+(a.length?'':'disabled')+'>'+icon('print')+'Print checklist</button><button class="btn primary" data-do="'+(ro?'sharetext':'sharemenu')+'" '+(total()?'':'disabled')+'>'+icon('share')+(ro?'Share text':'Share list')+'</button></footer></div>'}
function render(){const old=$('#screen .scroll'),keep=page!=='sort'&&old?old.scrollTop:0;
 document.body.dataset.page=page;$('#screen').innerHTML=page==='sort'?sortView():listView();if(shared)document.title='Family book list';
 const sc=$('#screen .scroll');if(sc)sc.scrollTop=keep;if(page==='sort')preload()}
function preload(){const b=current(),n=b&&after(b);if(!n)return;[hasCover(n)?'covers/'+n.cover+'.jpg':imgPath(n,'near'),imgPath(n,'strips')].forEach(s=>{const i=new Image();i.src=s})}
function go(p){page=p;if(location.hash!=='#'+p)location.hash=p;render()}
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#view=')||shared){location.reload();return}const p=location.hash==='#list'?'list':'sort';if(p!==page){page=p;closeModal();render()}});

/* ---------- actions ---------- */
let busy=false;
function decide(b,v){if(!b||!choices.includes(v)&&v!=='Unsorted')return;const prev=state(b);if(v===prev){closeModal();return}
 const cur=current();data.history.push({id:b.id,prev,from:data.current});if(v==='Unsorted')delete data.decisions[b.id];else data.decisions[b.id]=v;
 if(!cur||cur.id===b.id)data.current=after(b)?.id||null;
 saved();closeModal();render();enter();announce(title(b)+' marked '+v)}
function undo(){if(busy)return;const h=data.history.pop();if(!h)return;if(h.prev==='Unsorted')delete data.decisions[h.id];else data.decisions[h.id]=h.prev;data.current=h.prev==='Unsorted'?h.id:h.from;saved();render();enter('back');const b=byId.get(h.id);announce('Undone. '+(b?title(b)+' is back to '+state(b):''))}
function enter(dir){const c=$('#card');if(c&&!reduced.matches){c.classList.add(dir==='back'?'enter-back':'enter');c.addEventListener('animationend',()=>c.classList.remove('enter','enter-back'),{once:true})}}
function dialog(html,cls){const d=$('#dialog');$('#modalBody').innerHTML=html;d.className=cls||'';d.style.transform='';if(!d.open)d.showModal();$('#modalBody').scrollTop=0;d.scrollTop=0}
function closeModal(){const d=$('#dialog');if(d.open)d.close()}
function inspect(b){dialog('<h2 id="sheetTitle">'+esc(title(b))+'</h2><p class="sub">'+icon('zoom')+'<span>Pile '+(b.p+1)+' · '+esc(where(b))+', counted '+subOrder(b.p)+'. Your copy is outlined.</span></p><div class="zoomwell"><img src="'+imgPath(b,'details')+'" alt="Pile photo with your copy outlined"></div>'+(shared?'':'<div class="sheetrow"><button class="btn" data-edit="'+b.id+'">'+icon('edit')+(hasCover(b)?'Edit details':'Name it')+'</button></div>'),'photo')}
function edit(b){editId=b.id;dialog('<h2 id="sheetTitle">Edit details</h2><form id="editForm"><label>Title or description<input class="field" name="title" maxlength="180" required autocomplete="off" value="'+esc(title(b))+'"></label><label>Note for your parents<input class="field" name="note" maxlength="350" autocomplete="off" placeholder="Optional" value="'+esc(note(b))+'"></label><button class="btn primary wide">Save</button></form>')}
function review(b){const s=state(b);if(shared){dialog('<h2 id="sheetTitle">'+esc(title(b))+'</h2><p class="sub"><span class="pnum">'+(b.p+1)+'</span><span>'+esc(where(b))+' · counted '+subOrder(b.p)+'</span></p><button class="nearpic" data-photo="'+b.id+'" aria-label="Enlarge the pile photo"><img src="'+imgPath(b,'near')+'" alt="This copy outlined in the photo"></button><p class="nowis">Decision: '+tag(s)+'</p>'+(note(b)?'<p class="notep">'+esc(note(b))+'</p>':''));return}dialog('<h2 id="sheetTitle">'+esc(title(b))+'</h2><p class="sub"><span class="pnum">'+(b.p+1)+'</span><span>'+esc(where(b))+' · counted '+subOrder(b.p)+'</span></p><button class="nearpic" data-photo="'+b.id+'" aria-label="Enlarge the pile photo"><img src="'+imgPath(b,'near')+'" alt="Your copy outlined in the photo"></button>'+(note(b)?'<p class="notep">'+esc(note(b))+'</p>':'')+
 '<p class="nowis">Now: '+tag(s)+'</p><div class="decide">'+[['Pass','x'],['Maybe','maybe'],['Keep','keep']].map(([c,k])=>'<button class="decision d-'+c.toLowerCase()+'" data-set="'+b.id+'" data-val="'+c+'" aria-pressed="'+(s===c)+'">'+icon(s===c?'check':k)+'<span>'+c+'</span></button>').join('')+'</div><div class="sheetrow"><button class="btn" data-edit="'+b.id+'">'+icon('edit')+'Edit details</button>'+(s!=='Unsorted'?'<button class="btn" data-set="'+b.id+'" data-val="Unsorted">'+icon('dash')+'Mark unsorted</button>':'')+'</div>')}
const mapPins=[[14,28],[36,29],[61,32],[78,36],[48,75],[65,79]];
function guide(){const cur=current(),sel=cur?.p;
 return '<h2 id="sheetTitle">Piles</h2><div class="map" role="group" aria-label="Pile locations in the original photo">'+PILES.map((n,i)=>'<button class="pin'+(sel===i?' here':'')+'" data-pile="'+i+'" aria-label="Pile '+(i+1)+', '+n+(sel===i?', you are here':'')+'" style="left:'+mapPins[i][0]+'%;top:'+mapPins[i][1]+'%">'+(i+1)+'</button>').join('')+'</div>'+
 '<div class="pilelist">'+PILES.map((n,i)=>{const g=group(i),left=g.filter(b=>state(b)==='Unsorted').length,here=sel===i;return '<button class="pilerow'+(here?' here':'')+'" data-pile="'+i+'"'+(here?' aria-current="true"':'')+'><span class="pnum">'+(i+1)+'</span><span class="pname">'+n+(here?'<small>You’re here · spot '+cur.pos+' of '+g.length+'</small>':'')+'</span><span class="pleft">'+(left?left+' left':icon('check')+'Done')+'</span>'+(here?'':icon('chevr'))+'</button>'}).join('')+'</div>'}
function jump(p){const cur=current();if(cur&&cur.p===p&&page==='sort'){closeModal();return}
 const b=group(p).find(b=>state(b)==='Unsorted');
 if(b){closeModal();data.current=b.id;saved();go('sort');enter();announce('Pile '+(p+1)+', '+PILES[p])}
 else dialog('<h2 id="sheetTitle">'+esc(PILES[p])+'</h2><p class="sub">'+icon('check')+'<span>Every book in this pile is sorted. Tap one to change it.</span></p><div class="plain">'+group(p).map(row).join('')+'</div>')}
function exportTitle(){return 'Family book list · '+(filter==='Sorted'?'All sorted':filter)}
function exportMeta(){return total()+' of '+BOOKS.length+' photo entries sorted. Spot numbers follow the original pile, including books omitted by this filter.'}
function asText(){const a=listed();return [exportTitle(),exportMeta(),...PILES.flatMap((n,i)=>{const g=a.filter(b=>b.p===i);return g.length?['','Pile '+(i+1)+' · '+n+' ('+subOrder(i)+')',...g.map(b=>num(b.pos)+'. '+state(b).toUpperCase()+' — '+title(b)+(note(b)?' · '+note(b):''))]:[]})].join('\n')}
function shareMenu(){dialog('<h2 id="sheetTitle">Share the list</h2><button class="choicerow primaryrow" data-do="sharelink">'+icon('link')+'<span><b>Send a link</b><small>Opens a neat list of every choice and note, pile by pile. Read-only and printable. Send a new link after more sorting.</small></span></button><button class="choicerow" data-do="sharetext">'+icon('text')+'<span><b>Send as text</b><small>'+esc(filter==='Sorted'?'All sorted books':filter+' only')+', as a plain message.</small></span></button>')}
async function shareLink(){const url=location.href.split('#')[0]+'#view='+shareCode(),msg='Book choices from the six piles, sorted pile by pile:';
 if(navigator.share){try{await navigator.share({title:'Family book list',text:msg,url});closeModal();return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(msg+'\n'+url);dialog('<h2 id="sheetTitle">Link copied</h2><p class="sub">'+icon('check')+'<span>Paste it into a message. It opens the list exactly as it is now.</span></p>')}catch{dialog('<h2 id="sheetTitle">Copy this link</h2><textarea class="field area" rows="5" readonly id="textList">'+esc(url)+'</textarea>');$('#textList').select()}}
async function share(){const text=asText();if(navigator.share){try{await navigator.share({title:'Family book list',text});closeModal();return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text);dialog('<h2 id="sheetTitle">List copied</h2><p class="sub">'+icon('check')+'<span>Paste it into a message to your parents.</span></p><pre class="preview">'+esc(text)+'</pre>')}catch{dialog('<h2 id="sheetTitle">Copy your family list</h2><textarea class="field area" rows="12" readonly id="textList">'+esc(text)+'</textarea>');$('#textList').select()}}
async function printList(){let node=$('#print');if(!node){node=document.createElement('div');node.id='print';document.body.append(node)}const a=listed();
 node.innerHTML='<h1>'+esc(exportTitle())+'</h1><p class="pmeta">'+esc(exportMeta())+'</p>'+PILES.map((n,i)=>{const g=a.filter(b=>b.p===i);return g.length?'<section><h2>Pile '+(i+1)+' · '+n+' <span>spots '+subOrder(i)+'</span></h2>'+g.map(b=>'<div class="prow"><span class="pbox"></span><span class="pspot">'+num(b.pos)+'</span><span class="pstate">'+state(b)+'</span><img class="pic" src="'+imgPath(b,'strips')+'" alt=""><span class="ptitle">'+esc(title(b))+(note(b)?'<em> — '+esc(note(b))+'</em>':'')+'</span></div>').join('')+'</section>':''}).join('');
 await Promise.allSettled([...node.querySelectorAll('img')].map(i=>i.decode()));window.print()}

/* ---------- events ---------- */
document.addEventListener('submit',e=>{if(e.target.id!=='editForm')return;e.preventDefault();const f=new FormData(e.target),b=byId.get(editId),t=String(f.get('title')).trim();if(!t)return;data.edits[b.id]={title:t,note:String(f.get('note')).trim()};saved();closeModal();render();announce('Details saved')});
let lastDrag=-1e9;
function choose(v){const b=current();if(!b||busy)return;fly($('#card'),v,b)}
document.addEventListener('click',e=>{if(performance.now()-lastDrag<450&&e.target.closest('#card')){e.preventDefault();return}
 const btn=e.target.closest('button');if(!btn){if(e.target===$('#dialog'))closeModal();return}const d=btn.dataset;
 if(d.go){if(!shared)go(d.go)}else if(d.pile!==undefined)jump(Number(d.pile));else if(d.choice)choose(d.choice);else if(d.set)decide(byId.get(d.set),d.val);else if(d.photo)inspect(byId.get(d.photo));else if(d.edit)edit(byId.get(d.edit));else if(d.review)review(byId.get(d.review));else if(d.filter){filter=d.filter;render();$('#screen .scroll').scrollTop=0}else if(d.do==='close')closeModal();else if(d.do==='undo')undo();else if(d.do==='guide')dialog(guide(),'guide');else if(d.do==='sharemenu')shareMenu();else if(d.do==='sharelink')shareLink();else if(d.do==='sharetext'||d.do==='share')share();else if(d.do==='print')printList()});

/* swipe: the card follows the finger, previews Keep/Pass, springs back or commits once */
let drag=null;
const threshold=()=>Math.min(120,innerWidth*.3);
function arm(v){document.querySelectorAll('.dock .decision').forEach(b=>b.classList.toggle('armed',b.dataset.choice===v))}
function paint(c,dx){const p=Math.min(1,Math.abs(dx)/threshold());c.style.setProperty('--p',p.toFixed(3));c.dataset.dir=Math.abs(dx)>6?(dx>0?'keep':'pass'):'';
 if(!reduced.matches)c.style.transform='translate3d('+dx+'px,'+(Math.abs(dx)*.04).toFixed(1)+'px,0) rotate('+(dx*.035).toFixed(2)+'deg)';arm(p>=1?(dx>0?'Keep':'Pass'):'')}
function springBack(c){if(!c)return;c.classList.remove('dragging');c.style.transform='';c.style.setProperty('--p','0');c.dataset.dir='';arm('')}
function fly(c,v,b){if(busy||!b)return;busy=true;arm('');
 if(!c||reduced.matches){busy=false;decide(b,v);return}
 const dir=v==='Keep'?1:v==='Pass'?-1:0;c.classList.remove('dragging');c.classList.add('leaving');c.dataset.dir=v.toLowerCase();c.style.setProperty('--p','1');
 c.style.transform=dir?'translate3d('+dir*(innerWidth+80)+'px,30px,0) rotate('+dir*14+'deg)':'translate3d(0,-14px,0) scale(.95)';c.style.opacity=dir?'':'0';
 setTimeout(()=>{busy=false;decide(b,v)},dir?200:170)}
document.addEventListener('pointerdown',e=>{if(busy||drag||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;const c=e.target.closest('#card');if(!c||!c.dataset.id||e.target.closest('[data-edit]'))return;
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,book:c.dataset.id,lock:null,dx:0,s:[[e.timeStamp,e.clientX]],el:c}});
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.lock){if(Math.hypot(dx,dy)<8)return;drag.lock=Math.abs(dx)>Math.abs(dy)*1.15?'x':'y';if(drag.lock==='y'){drag=null;return}try{drag.el.setPointerCapture(e.pointerId)}catch{}drag.el.classList.add('dragging');drag.x+=Math.sign(dx)*8}
 drag.dx=e.clientX-drag.x;drag.s.push([e.timeStamp,e.clientX]);if(drag.s.length>5)drag.s.shift();paint(drag.el,drag.dx)});
document.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.lock!=='x')return;lastDrag=performance.now();
 const [t0,x0]=d.s[0],[t1,x1]=d.s[d.s.length-1],v=(x1-x0)/Math.max(16,t1-t0),b=current();
 const commit=Math.abs(d.dx)>=threshold()||(Math.abs(v)>.5&&Math.abs(d.dx)>40&&Math.sign(v)===Math.sign(d.dx));
 if(commit&&b&&b.id===d.book)fly(d.el,d.dx>0?'Keep':'Pass',b);else springBack(d.el)});
document.addEventListener('pointercancel',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.lock==='x'){lastDrag=performance.now();springBack(d.el)}});

/* sheet: drag the handle down to dismiss */
let sheet=null;
document.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-grab]')||e.target.closest('.close'))return;sheet={y:e.clientY,id:e.pointerId,dy:0};$('#dialog').classList.add('dragging')});
document.addEventListener('pointermove',e=>{if(!sheet||e.pointerId!==sheet.id)return;sheet.dy=Math.max(0,e.clientY-sheet.y);$('#dialog').style.transform='translateY('+sheet.dy+'px)'});
function endSheet(e){if(!sheet||e.pointerId!==sheet.id)return;const d=$('#dialog');d.classList.remove('dragging');if(sheet.dy>90)closeModal();d.style.transform='';sheet=null}
document.addEventListener('pointerup',endSheet);document.addEventListener('pointercancel',endSheet);
$('#dialog').addEventListener('close',()=>{const d=$('#dialog');d.style.transform='';d.classList.remove('dragging')});

document.addEventListener('keydown',e=>{if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||$('#dialog').open||page!=='sort'||e.target.closest('input,select,textarea'))return;
 const c={ArrowLeft:'Pass',ArrowRight:'Keep',ArrowDown:'Maybe'}[e.key];if(c&&current()){e.preventDefault();choose(c)}else if(e.key==='u'||e.key==='Backspace'){e.preventDefault();undo()}});
render();
