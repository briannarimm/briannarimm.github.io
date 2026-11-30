(function(){
'use strict';
var D=document,R=D.documentElement;
function $(s,r){return (r||D).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var mem={};
function load(k,d){if(k in mem)return mem[k];try{var v=localStorage.getItem('ps:'+k);return v?JSON.parse(v):d}catch(e){return d}}
function save(k,v){mem[k]=v;try{localStorage.setItem('ps:'+k,JSON.stringify(v))}catch(e){}}
function clone(o){return JSON.parse(JSON.stringify(o))}
function fmt(s){return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
var PEN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg>';
var XI='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ---------- settings, menu, view ---------- */
var th=$('#theme'),mo=$('#motion'),fab=$('#fab'),panel=$('#panel');
function paint(){th.setAttribute('aria-checked',R.dataset.theme==='dark');mo.setAttribute('aria-checked',R.dataset.motion==='reduce')}
th.onclick=function(){R.dataset.theme=R.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('theme',R.dataset.theme)}catch(e){}paint()};
mo.onclick=function(){var on=R.dataset.motion!=='reduce';if(on)R.dataset.motion='reduce';else delete R.dataset.motion;try{localStorage.setItem('motion',on?'reduce':'full')}catch(e){}paint()};
paint();
function menu(open){panel.hidden=!open;fab.setAttribute('aria-expanded',open)}
fab.onclick=function(){menu(panel.hidden)};
D.addEventListener('click',function(e){if(!panel.hidden&&!e.target.closest('#panel,#fab'))menu(false)});
D.addEventListener('keydown',function(e){if(e.key==='Escape')menu(false)});
var dp;addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;$('#install').hidden=false;$('#installnote').hidden=true});
$('#install').onclick=function(){if(dp)dp.prompt()};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});
var TOC={hair:[['kit','What I use'],['week','My week'],['wash','Wash day'],['dry','Drying and after'],['fix','Troubleshooting']],makeup:[['inventory','Inventory'],['routines','Routines']]};
var SUB={hair:'Thick, coarse, wavy, highlighted. Frizz lives at the ends.',makeup:'Inventory, routines, timers.'};
function go(id){var el=D.getElementById(id);if(el)el.scrollIntoView({behavior:R.dataset.motion==='reduce'?'auto':'smooth',block:'start'})}
function setView(v){
  if(v!=='makeup')v='hair';R.dataset.view=v;
  $('#hair').hidden=v!=='hair';$('#makeup').hidden=v!=='makeup';
  $$('.seg button').forEach(function(b){b.setAttribute('aria-selected',b.dataset.view===v)});
  $('#sub').textContent=SUB[v];
  $('#toc').innerHTML=TOC[v].map(function(t,i){return '<li><button type="button" data-go="'+t[0]+'"><span>0'+(i+1)+'</span>'+t[1]+'</button></li>'}).join('');
  try{history.replaceState(null,'','#'+v)}catch(e){}
  watch();
}
$$('.seg button').forEach(function(b){b.onclick=function(){setView(b.dataset.view)}});
$('#toc').onclick=function(e){var b=e.target.closest('[data-go]');if(b){menu(false);go(b.dataset.go)}};
var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08}):null;
function watch(){$$('.rv:not(.in)').forEach(function(el){if(io&&!el.closest('[hidden]'))io.observe(el);else if(!io)el.classList.add('in')})}

/* ---------- modal + combo ---------- */
var dlg=$('#dlg');
function modal(html){dlg.innerHTML='<button class="round x" type="button" aria-label="Close" data-close>'+XI+'</button>'+html;dlg.classList.remove('out');if(!dlg.open)dlg.showModal();return dlg}
function closeModal(){dlg.classList.add('out');setTimeout(function(){dlg.close();dlg.classList.remove('out')},R.dataset.motion==='reduce'?0:160)}
dlg.addEventListener('click',function(e){if(e.target===dlg||e.target.closest('[data-close]'))closeModal()});
dlg.addEventListener('cancel',function(e){e.preventDefault();closeModal()});
function combo(inp,list){
  var ul=D.createElement('ul');ul.className='sug';ul.hidden=true;inp.parentNode.appendChild(ul);inp.setAttribute('autocomplete','off');
  function show(){var q=inp.value.trim().toLowerCase();var items=list().filter(function(x){return !q||x[0].toLowerCase().indexOf(q)>=0}).slice(0,8);
    var exact=items.some(function(x){return x[0].toLowerCase()===q});
    ul.innerHTML=items.map(function(x){return '<li data-v="'+esc(x[0])+'">'+esc(x[0])+'<span>'+esc(x[1]||'')+'</span></li>'}).join('')+(q&&!exact?'<li data-v="'+esc(inp.value.trim())+'">Use “'+esc(inp.value.trim())+'”<span>new, saved to your list</span></li>':'');
    ul.hidden=!ul.innerHTML}
  inp.addEventListener('focus',show);inp.addEventListener('input',show);
  inp.addEventListener('blur',function(){setTimeout(function(){ul.hidden=true},150)});
  ul.addEventListener('mousedown',function(e){var li=e.target.closest('li');if(li){e.preventDefault();inp.value=li.dataset.v;ul.hidden=true;inp.dispatchEvent(new Event('change'))}});
}

/* ---------- technique animations (placeholder aides) ---------- */
var ST='<g class="st"><path d="M70 12c-10 18 10 28 0 46s10 28 0 46"/><path d="M100 12c-10 18 10 28 0 46s10 28 0 46"/><path d="M130 12c-10 18 10 28 0 46s10 28 0 46"/></g>';
var CH='<path class="ol" d="M30 110q70-80 140 0"/>';
var AID={
 glide:ST+'<rect class="hd g1" x="50" y="8" width="14" height="34" rx="7"/><rect class="hd g1" x="136" y="8" width="14" height="34" rx="7"/>',
 scrunch:'<g class="sq">'+ST+'</g><path class="hl up" d="M52 124q48 26 96 0"/>',
 massage:'<path class="ol" d="M36 126q64-140 128 0"/><g class="circ"><circle class="hd" cx="74" cy="66" r="8"/><circle class="hd" cx="100" cy="52" r="8"/><circle class="hd" cx="126" cy="66" r="8"/></g>',
 comb:ST+'<g class="cb"><path class="hl" d="M58 0h84M64 0v12M76 0v12M88 0v12M100 0v12M112 0v12M124 0v12M136 0v12"/></g>',
 rinse:ST+'<path class="hl" d="M70 4h60"/><g class="rain"><path d="M80 10v118M100 10v118M120 10v118"/></g>',
 spray:'<g transform="translate(40 0)">'+ST+'</g><path class="ol" d="M14 60h22v56a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6zM20 60V46h14l8 4"/><g class="mist"><circle cx="50" cy="44" r="3"/><circle cx="56" cy="54" r="3"/><circle cx="52" cy="64" r="3"/><circle cx="62" cy="48" r="2"/><circle cx="64" cy="60" r="2"/></g>',
 diffuse:'<g class="sq2">'+ST+'</g><g class="dif"><path class="hl" d="M50 134q50-36 100 0"/></g>',
 airdry:'<g class="sway">'+ST+'</g><path class="hl" d="M62 10h76"/>',
 drops:'<path class="hl" d="M50 110q50 30 100 0"/><g class="fall"><circle class="hd" cx="88" cy="24" r="6"/><circle class="hd d2" cx="104" cy="14" r="6"/><circle class="hd d3" cx="116" cy="28" r="6"/></g>',
 sleep:'<path class="ol" d="M40 132q60-120 120 0"/><circle class="hl bun" cx="100" cy="40" r="16"/>',
 dab:CH+'<circle class="dot" cx="60" cy="86" r="4"/><circle class="dot" cx="100" cy="73" r="4"/><circle class="dot" cx="140" cy="86" r="4"/><circle class="hd dabf" cx="60" cy="68" r="12"/>',
 bounce:CH+'<ellipse class="hd dabf fast" cx="60" cy="62" rx="14" ry="18"/>',
 sweep:CH+'<path class="trail" pathLength="100" d="M52 96l74-36"/><g class="swp"><path class="hl" d="M52 96l-22 30"/><ellipse class="hd" cx="52" cy="94" rx="9" ry="6"/></g>',
 line:'<path class="lip" pathLength="100" d="M40 76q30-26 60-10q30-16 60 10q-60 44-120 0z"/>'
};
function aide(t){return '<svg class="aide" viewBox="0 0 200 144" role="img" aria-label="Technique animation, placeholder">'+(AID[t]||AID.dab)+'</svg>'}

/* ================= HAIR ================= */
var P={
 tube:["M14 14h20l2 8v32a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V22z","M16 14V8h16v6","M16 32h16v14H16z"],
 jar:["M8 28h32v24a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z","M10 20h28v8H10z","M13 38h22v12H13z"],
 spray:["M15 26h18v30a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z","M19 26v-8h12l5 3h-6v5","M18 36h12v14H18z"],
 pump:["M13 28h22v28a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z","M22 28v-8h6v8M20 20h12M32 20l5 2","M16 38h16v12H16z"],
 drop:["M14 32h20v24a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z","M20 32V16a4 4 0 0 1 8 0v16M24 12V6","M17 40h14v10H17z"],
 towel:["M10 16h28a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM10 30h28a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM10 44h28a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z","M33 16v12M33 30v12M33 44v12","M12 34h14v4H12z"],
 duo:["M6 26h16v30a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3zM26 20h16v36a3 3 0 0 1-3 3H29a3 3 0 0 1-3-3z","M10 26v-6h8v6M30 20v-6h8v6","M9 36h10v10H9zM29 32h10v14H29z"],
 can:["M15 22h18v36a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3z","M20 22v-6h8v6M22 16v-4h4v4","M18 34h12v16H18z"],
 scalp:["M13 24h22v32a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z","M18 24v-8h12v8","M24 32c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"]};
function pic(n,w){var p=P[n]||P.tube;return '<svg class="pi" width="'+(w||38)+'" height="'+Math.round((w||38)*1.37)+'" viewBox="0 0 48 64" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p[0]+'"/><path d="'+p[1]+'"/><path class="lb" d="'+p[2]+'"/></svg>'}
var KIT0=[
 {id:'bond',icon:'tube',tag:'Bond repair',name:'Olaplex No.3PLUS',use:'Before shampoo, mid-lengths and ends. Weekly.'},
 {id:'mask',icon:'jar',tag:'Weekly mask',name:'Briogeo Don’t Despair, Repair!',use:'In place of conditioner. 10+ minutes.'},
 {id:'leavein',icon:'spray',tag:'Leave-in',name:'OUAI St. Barts Detangling & Frizz Control',use:'Ends, on wet hair. Doubles as heat protectant.'},
 {id:'gel',icon:'pump',tag:'Gel',name:'Not Your Mother’s Curl Talk Sculpting Gel',use:'Praying hands, then scrunch up. Forms the cast.'},
 {id:'oil',icon:'drop',tag:'Oil',name:'Olaplex No.7 Bonding Oil',use:'2–3 drops on dry ends to soften the cast.'},
 {id:'towel',icon:'towel',tag:'Towel',name:'Kitsch XL Quick-Dry Wrap',use:'Squeeze out water. Never rub.'},
 {id:'wash',icon:'duo',tag:'Daily wash',name:'Aussie Miracle Curls',use:'Shampoo on the scalp, conditioner on the ends.'},
 {id:'extras',icon:'can',tag:'Extras',name:'Aussie 3 Minute + Ultrawonder',use:'Detangler on non-mask days. Ultrawonder to refresh.'},
 {id:'scalp',icon:'scalp',tag:'Scalp',name:'Nizoral and Head & Shoulders',use:'Scalp only. Rotate, never both in one day.'}];
var kit=load('kit',clone(KIT0));
function kname(id){for(var i=0;i<kit.length;i++)if(kit[i].id===id)return kit[i].name;return ''}
function renderKit(){
  $('#kitlist').innerHTML=kit.map(function(k,i){return '<div class="row">'+pic(k.icon)+'<p class="eyebrow tag">'+esc(k.tag)+'</p><p class="nm">'+esc(k.name)+'</p><p class="us">'+esc(k.use)+'</p><button class="round" type="button" data-edit="'+i+'" aria-label="Edit '+esc(k.name)+'">'+PEN+'</button></div>'}).join('')||'<p class="note" style="padding:16px 0">No products yet. Add one.</p>';
}
function kitModal(i){
  var k=i<0?{id:'p'+Date.now(),icon:'tube',tag:'',name:'',use:''}:kit[i];
  modal('<h2>'+(i<0?'Add a product':'Edit product')+'</h2><p class="note">Wash day steps that use this product update when you save.</p><form>'+
   '<div class="fld"><label class="eyebrow" for="k-tag">Role</label><input id="k-tag" type="text" value="'+esc(k.tag)+'" placeholder="Leave-in, gel, mask"></div>'+
   '<div class="fld"><label class="eyebrow" for="k-name">Product</label><input id="k-name" type="text" required value="'+esc(k.name)+'"></div>'+
   '<div class="fld"><label class="eyebrow" for="k-use">How I use it</label><textarea id="k-use" rows="2">'+esc(k.use)+'</textarea></div>'+
   '<div class="fld"><span class="eyebrow">Icon</span><div class="icons">'+Object.keys(P).map(function(n){return '<label><input type="radio" name="k-icon" value="'+n+'"'+(n===k.icon?' checked':'')+'><span class="vh">'+n+'</span>'+pic(n,26)+'</label>'}).join('')+'</div></div>'+
   '<div class="mact"><button class="btn">Save</button>'+(i<0?'':'<button class="btn danger" type="button" id="k-del">Remove</button>')+'</div></form>');
  $('form',dlg).onsubmit=function(e){e.preventDefault();k.tag=$('#k-tag').value.trim();k.name=$('#k-name').value.trim();k.use=$('#k-use').value.trim();k.icon=($('input[name=k-icon]:checked',dlg)||{}).value||'tube';if(!k.name)return;if(i<0)kit.push(k);save('kit',kit);renderKit();renderWash();closeModal()};
  var del=$('#k-del');if(del)del.onclick=function(){kit.splice(i,1);save('kit',kit);renderKit();renderWash();closeModal()};
}
$('#kitlist').onclick=function(e){var b=e.target.closest('[data-edit]');if(b)kitModal(+b.dataset.edit)};
$('#kitadd').onclick=function(){kitModal(-1)};
$('#kitreset').onclick=function(){kit=clone(KIT0);save('kit',kit);renderKit();renderWash()};

/* week calendar */
var EV={repair:['Repair wash','Bond repair, shampoo, mask, style.'],regular:['Regular wash','Shampoo, conditioner, style.'],nizoral:['Scalp wash','Nizoral replaces shampoo.'],refresh:['Refresh','No shampoo. Mist, leave-in, scrunch, oil.'],off:['Off','']};
var DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],DAYL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
var week=load('week',['regular','refresh','refresh','regular','repair','refresh','refresh']);
function renderWeek(){
  var today=(new Date().getDay()+6)%7;
  $('#cal').innerHTML=week.map(function(t,i){var w=t==='repair'||t==='regular'||t==='nizoral';
    return '<div class="day'+(i===today?' today':'')+'"><p class="dn">'+DAYS[i]+(i===today?'<span>today</span>':'')+'</p>'+
    '<'+(w?'button type="button" data-open="'+t+'"':'div')+' class="ev '+t+'" style="animation-delay:'+i*60+'ms"><b>'+EV[t][0]+'</b><span>'+EV[t][1]+'</span>'+(w?'<em>Open checklist</em>':'')+'</'+(w?'button':'div')+'>'+
    '<label><span class="vh">Change '+DAYL[i]+'</span><select data-day="'+i+'">'+Object.keys(EV).map(function(k){return '<option value="'+k+'"'+(k===t?' selected':'')+'>'+EV[k][0]+'</option>'}).join('')+'</select></label></div>'}).join('');
  var n={};week.forEach(function(t){n[t]=(n[t]||0)+1});
  $('#calsum').textContent=Object.keys(EV).filter(function(k){return n[k]&&k!=='off'}).map(function(k){return n[k]+'× '+EV[k][0].toLowerCase()}).join(' · ')+'. Dusting trim every 8–12 weeks. Change any day with its menu.';
}
$('#cal').addEventListener('change',function(e){var s=e.target.closest('select');if(s){week[+s.dataset.day]=s.value;save('week',week);renderWeek()}});
$('#cal').addEventListener('click',function(e){var b=e.target.closest('[data-open]');if(b){wash={type:b.dataset.open,done:{}};save('wash',wash);renderWash();go('wash')}});

/* wash day checklist */
var WT=[['repair','Repair'],['regular','Regular'],['nizoral','Scalp']];
var wash=load('wash',{type:'repair',done:{}});
function stepsFor(t){var s=[];
  if(t==='repair')s.push({id:'bond',t:'Bond repair',ref:'bond',d:'On wet hair, in sections, mid-lengths to ends. Leave per label, then shampoo.',a:'glide',c:'Palms flat. Glide down each section.'});
  s.push({id:'shampoo',t:'Shampoo the scalp',ref:t==='nizoral'?'scalp':'wash',d:'Scalp only. The rinse cleans the lengths.',a:'massage',c:'Fingertips, small circles, scalp only.'});
  s.push({id:'cond',t:'Condition the ends',ref:t==='repair'?'mask':'wash',d:t==='repair'?'Mid-length down. 10+ minutes under a shower cap.':'Mid-length down.',a:'glide',c:'Smooth from mid-length to ends.'});
  s.push({id:'detangle',t:'Detangle',tool:'Fingers or wide-tooth comb',d:'Only while conditioner is in. Ends first, then up.',a:'comb',c:'Start at the ends. Work up.'});
  s.push({id:'rinse',t:'Rinse cool',tool:'Optional',d:'Finish with a cool rinse.',a:'rinse',c:'Cool water to finish.'});
  s.push({id:'squeeze',t:'Squeeze',ref:'towel',d:'Head flipped, scrunch into the towel. Leave it very wet.',a:'scrunch',c:'Cup and squeeze up. Never rub.'});
  s.push({id:'leavein',t:'Leave-in',ref:'leavein',d:'Sections, mostly on the ends. No separate heat protectant.',a:'spray',c:'Mist the ends, section by section.'});
  s.push({id:'gel',t:'Gel',ref:'gel',d:'Praying hands, scrunch up. A quarter-size per section, more if loose.',a:'glide',c:'Praying hands down, then scrunch up.'});
  s.push({id:'dry',t:'Dry, hands off',tool:'Air-dry or diffuse',d:'Don’t touch until completely dry.',a:'diffuse',c:'Cup, lift, hold. Hands off.'});
  s.push({id:'sotc',t:'Scrunch out the crunch',ref:'oil',d:'2–3 drops warmed in palms. Scrunch up until soft.',a:'drops',c:'Warm the drops in your palms first.'});
  return s}
var wsteps=[];
function renderWash(){
  wsteps=stepsFor(wash.type);
  $('#washtype').innerHTML=WT.map(function(w){return '<button type="button" role="tab" data-t="'+w[0]+'" aria-selected="'+(w[0]===wash.type)+'">'+w[1]+'</button>'}).join('');
  $('#checks').innerHTML=wsteps.map(function(s){var pn=s.ref?kname(s.ref):s.tool;
    return '<li data-id="'+s.id+'"><label><input type="checkbox" data-id="'+s.id+'"'+(wash.done[s.id]?' checked':'')+'><span class="box"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="tx"><b>'+s.t+'</b><em>'+(pn?esc(pn):'No product set')+'</em><small>'+s.d+'</small></span></label></li>'}).join('');
  updWash();
}
function updWash(){
  var n=0,cur=null;wsteps.forEach(function(s){if(wash.done[s.id])n++;else if(!cur)cur=s});
  $$('#checks li').forEach(function(li){li.classList.toggle('done',!!wash.done[li.dataset.id]);li.classList.toggle('cur',!!cur&&li.dataset.id===cur.id)});
  $('#washbar').style.width=(wsteps.length?n/wsteps.length*100:0)+'%';
  $('#washcount').textContent=n+' of '+wsteps.length+' done';
  var box=$('#washaide');
  var key=cur?cur.id:'end';if(box.dataset.k===key+wash.type)return;box.dataset.k=key+wash.type;
  box.innerHTML=cur?'<div class="swap"><p class="eyebrow">Now · how to</p>'+aide(cur.a)+'<h3>'+cur.t+'</h3><p class="d">'+cur.c+'</p><p class="note" style="margin-top:10px">Placeholder animation. Final art replaces it.</p></div>'
    :'<div class="swap"><p class="eyebrow">Done</p>'+aide('airdry')+'<h3>All steps checked</h3><p class="d">Hands off until dry.</p></div>';
}
$('#washtype').onclick=function(e){var b=e.target.closest('[data-t]');if(b){wash={type:b.dataset.t,done:{}};save('wash',wash);renderWash()}};
$('#checks').addEventListener('change',function(e){var c=e.target.closest('input');if(c){wash.done[c.dataset.id]=c.checked;save('wash',wash);updWash()}});
$('#washreset').onclick=function(){wash.done={};save('wash',wash);renderWash()};

/* drying and after */
var DRY=[['Diffuse','Medium heat, low speed. Head flipped, cup a section, hold 30–60 seconds. Roots and underside first. Stop at 80–90% dry.','diffuse'],['Air-dry','Clip roots up for lift. Never sleep on wet hair.','airdry']];
var dry=load('dry',0);
function renderDry(){
  $('#drypills').innerHTML=DRY.map(function(d,i){return '<button type="button" role="tab" data-i="'+i+'" aria-selected="'+(i===dry)+'">'+d[0]+'</button>'}).join('');
  $('#drybody').innerHTML='<div class="swap" style="margin-top:16px"><div class="stage" style="margin:0"><div><p class="eyebrow">Drying</p><h3 style="font-size:1.35rem;margin:2px 0 8px">'+DRY[dry][0]+'</h3><p class="d">'+DRY[dry][1]+'</p></div>'+aide(DRY[dry][2])+'</div></div>';
}
$('#drypills').onclick=function(e){var b=e.target.closest('[data-i]');if(b){dry=+b.dataset.i;save('dry',dry);renderDry()}};
$('#afterbody').className='card after';
$('#afterbody').innerHTML='<div><p class="eyebrow">Between washes</p><h3 style="font-size:1.35rem;margin:2px 0 8px">Refresh</h3><p class="d">Mist to damp. Leave-in on frizzy sections, scrunch, drop of oil. Lost shape: re-wet, a little gel, scrunch.</p></div><div><p class="eyebrow">Overnight</p><h3 style="font-size:1.35rem;margin:2px 0 8px">Sleep</h3><p class="d">Loose top knot with a soft scrunchie. Satin pillowcase.</p></div>';

/* troubleshooting */
var FIX=[['Ends still frizz','More gel on wetter hair, hands off until dry. Still rough: trim.'],['Limp, mushy, stretchy','Skip the mask for a week.'],['Brittle, straw-like','Leave the mask on longer. More leave-in on the ends.'],['Still crunchy','Not fully dry, or too much gel. Add oil, use less gel.'],['Flat or greasy roots','Keep leave-in and oil below the ears. Diffuse roots first.'],['Buildup','Shampoo twice in a row, then back to the routine.'],['Flakes return','Nizoral twice a week. No change: dermatologist.']];
var fs=$('#fixsel');
fs.innerHTML=FIX.map(function(f,i){return '<option value="'+i+'">'+f[0]+'</option>'}).join('');
function renderFix(){var f=FIX[+fs.value];$('#fixout').innerHTML='<div class="swap"><p class="eyebrow">Fix</p><h3>'+f[0]+'</h3><p class="d">'+f[1]+'</p></div>'}
fs.onchange=renderFix;

/* ================= MAKEUP ================= */
var BRANDS0=['Anastasia Beverly Hills','Armani Beauty','Benefit','Bobbi Brown','Charlotte Tilbury','Clinique','Colourpop','Dior','Dose of Colors','e.l.f.','Estée Lauder','Fenty Beauty','Glossier','Haus Labs','Hourglass','Huda Beauty','Illamasqua','Jane Iredale','Kosas','Kylie Cosmetics','L’Oréal Paris','Laura Mercier','Lancôme','Lisa Eldridge','MAC','Makeup by Mario','Maybelline','Milani','NARS','NYX','Natasha Denona','Patrick Ta','Pat McGrath Labs','Rare Beauty','Revlon','Saie','Sephora Collection','Smashbox','Tarte','Too Faced','Tom Ford Beauty','Urban Decay','Westman Atelier','Wet n Wild','Yves Saint Laurent'];
var CAT={'Haus Labs':['Triclone Skin Tech Foundation','Bio-Radiant Gel-Powder Foundation','Le Monster Lip Crayon'],'Fenty Beauty':['Pro Filt’r Soft Matte Foundation','Match Stix Contour','Gloss Bomb Lip Luminizer'],'Rare Beauty':['Soft Pinch Liquid Blush','Positive Light Liquid Luminizer'],'NARS':['Radiant Creamy Concealer','Orgasm Blush'],'e.l.f.':['Halo Glow Liquid Filter','Camo Concealer'],'Charlotte Tilbury':['Hollywood Flawless Filter','Pillow Talk Lipstick'],'Maybelline':['Fit Me Foundation','Instant Age Rewind Concealer']};
var TYPES0=['Primer','Foundation','Concealer','Contour','Blush','Highlighter','Bronzer','Powder','Eyeshadow','Mascara','Brow','Lipstick'];
var GROUP={Primer:'Base',Foundation:'Base',Concealer:'Base',Powder:'Base',Contour:'Cheeks',Blush:'Cheeks',Highlighter:'Cheeks',Bronzer:'Cheeks',Eyeshadow:'Eyes',Mascara:'Eyes',Brow:'Eyes',Lipstick:'Lips'};
var INV0=[
 {id:'i1',brand:'Haus Labs',product:'Triclone Skin Tech Foundation',type:'Foundation',shade:'240',hex:'#d9b08c',notes:'Two pumps, buff with a damp sponge.',photo:''},
 {id:'i2',brand:'NARS',product:'Radiant Creamy Concealer',type:'Concealer',shade:'Medium',hex:'#e0b894',notes:'Under eyes and around the nose.',photo:''},
 {id:'i3',brand:'Fenty Beauty',product:'Match Stix Contour',type:'Contour',shade:'Mocha',hex:'#a8795a',notes:'Cheek hollows and jaw.',photo:''},
 {id:'i4',brand:'Rare Beauty',product:'Soft Pinch Liquid Blush',type:'Blush',shade:'Joy',hex:'#e58f9a',notes:'One dot per cheek, tap out.',photo:''},
 {id:'i5',brand:'e.l.f.',product:'Halo Glow Liquid Filter',type:'Highlighter',shade:'Medium',hex:'#f0d2b6',notes:'Tops of the cheekbones.',photo:''},
 {id:'i6',brand:'Charlotte Tilbury',product:'Pillow Talk Lipstick',type:'Lipstick',shade:'Original',hex:'#c97b84',notes:'',photo:''}];
var inv=load('inv',clone(INV0)),xb=load('xb',[]),xt=load('xt',[]),filt='All';
function saveInv(){save('inv',inv.map(function(c){var o=clone(c);if(o.photo&&o.photo.length>200000)o.photo='';return o}))}
function prod(id){for(var i=0;i<inv.length;i++)if(inv[i].id===id)return inv[i];return null}
function renderInv(){
  $('#filters').innerHTML=['All','Base','Cheeks','Eyes','Lips'].map(function(g){var n=g==='All'?inv.length:inv.filter(function(c){return (GROUP[c.type]||'Base')===g}).length;return '<button class="chip" type="button" data-g="'+g+'" aria-pressed="'+(g===filt)+'">'+g+' <span style="opacity:.7">'+n+'</span></button>'}).join('');
  var list=inv.filter(function(c){return filt==='All'||(GROUP[c.type]||'Base')===filt});
  $('#inv').innerHTML=list.map(function(c,j){var hx=c.hex||'#c9a58a';
    return '<article style="animation-delay:'+j*50+'ms"><div class="ph"'+(c.photo?' style="background-image:url(&quot;'+esc(c.photo)+'&quot;)"':'')+'>'+(c.photo?'':'Your photo')+'<label class="swl" style="background:'+esc(hx)+'" title="Change swatch color"><input type="color" value="'+esc(hx)+'" data-sw="'+c.id+'" aria-label="Swatch color for '+esc(c.product)+'"></label></div>'+
    '<div class="tx2"><p class="eyebrow">'+esc(c.brand)+'</p><h3>'+esc(c.product)+'</h3><p class="m">'+esc([c.type,c.shade].filter(Boolean).join(' · '))+'</p><p class="m">'+esc(c.notes)+'</p></div>'+
    '<div class="ft"><button class="round" type="button" data-pe="'+c.id+'" aria-label="Edit '+esc(c.product)+'">'+PEN+'</button></div></article>'}).join('')||'<p class="note">Nothing here yet.</p>';
}
$('#filters').onclick=function(e){var b=e.target.closest('[data-g]');if(b){filt=b.dataset.g;renderInv()}};
$('#inv').addEventListener('input',function(e){var i=e.target.closest('[data-sw]');if(i){var c=prod(i.dataset.sw);c.hex=i.value;i.parentNode.style.background=i.value;saveInv()}});
$('#inv').addEventListener('click',function(e){var b=e.target.closest('[data-pe]');if(b)prodModal(b.dataset.pe)});
$('#add').onclick=function(){prodModal(null)};
function prodModal(id){
  var c=id?prod(id):{id:'i'+Date.now(),brand:'',product:'',type:'',shade:'',hex:'',notes:'',photo:''};var hex=c.hex,photo=c.photo;
  modal('<h2>'+(id?'Edit product':'Add a product')+'</h2><p class="note">Type or pick. New brands and types join your lists.</p><form>'+
   '<div class="fld"><label class="eyebrow" for="f-brand">Brand</label><input id="f-brand" type="text" required value="'+esc(c.brand)+'"></div>'+
   '<div class="fld"><label class="eyebrow" for="f-prod">Product</label><input id="f-prod" type="text" required value="'+esc(c.product)+'"></div>'+
   '<div class="fld"><label class="eyebrow" for="f-shade">Shade</label><input id="f-shade" type="text" value="'+esc(c.shade)+'"></div>'+
   '<div class="fld"><label class="eyebrow" for="f-type">Type</label><input id="f-type" type="text" value="'+esc(c.type)+'"></div>'+
   '<div class="fld"><span class="eyebrow">Swatch color</span><div style="display:flex;gap:12px;align-items:center"><label class="swl" id="f-swl" style="position:relative;right:auto;bottom:auto;flex:none"><input id="f-hex" type="color" aria-label="Swatch color"></label><span class="note" id="hexl" style="flex:1"></span><button type="button" class="chip" id="auto">Auto</button></div></div>'+
   '<div class="fld"><span class="eyebrow">Photo</span><div class="drop" id="drop"><img id="pv" alt="" hidden><span id="dname">Drag a picture here</span><label class="chip" for="f-file">Choose a file</label><input id="f-file" class="vh" type="file" accept="image/*"></div><label class="note" for="f-link" style="margin-top:10px">Or paste a link to an image</label><input id="f-link" type="url" placeholder="https://"></div>'+
   '<div class="fld"><label class="eyebrow" for="f-notes">Notes, optional</label><textarea id="f-notes" rows="2">'+esc(c.notes)+'</textarea></div>'+
   '<div class="mact"><button class="btn">'+(id?'Save':'Add to inventory')+'</button>'+(id?'<button class="btn danger" type="button" id="p-del">Remove</button>':'')+'</div></form>');
  function pHex(){$('#f-swl').style.background=hex||'linear-gradient(160deg,#a5c5e2,#e3b7c3)';$('#f-hex').value=hex||'#c9a58a';$('#hexl').textContent=hex?'Custom '+hex:'Auto: default swatch'}
  function pPhoto(){var im=$('#pv');im.hidden=!photo;if(photo){im.src=photo;$('#dname').textContent='Photo added'}}
  pHex();pPhoto();if(photo&&photo.indexOf('http')===0)$('#f-link').value=photo;
  $('#f-hex').oninput=function(){hex=this.value;pHex()};$('#auto').onclick=function(){hex='';pHex()};
  function file(f){if(!f||f.type.indexOf('image')!==0)return;var r=new FileReader();r.onload=function(){photo=r.result;pPhoto()};r.readAsDataURL(f)}
  var dr=$('#drop');
  dr.ondragover=function(e){e.preventDefault();dr.classList.add('over')};dr.ondragleave=function(){dr.classList.remove('over')};
  dr.ondrop=function(e){e.preventDefault();dr.classList.remove('over');file(e.dataTransfer.files[0])};
  $('#f-file').onchange=function(){file(this.files[0])};
  $('#f-link').onchange=function(){if(/^https?:\/\//.test(this.value.trim())){photo=this.value.trim();pPhoto()}};
  var fb=$('#f-brand'),fp=$('#f-prod');
  combo(fb,function(){return BRANDS0.concat(xb).sort(function(a,b){return a.localeCompare(b)}).map(function(b){return [b,CAT[b]?'catalog':'']})});
  combo(fp,function(){var b=fb.value.trim();return (CAT[b]||[]).concat(inv.filter(function(x){return x.brand===b}).map(function(x){return x.product})).filter(function(x,i,a){return a.indexOf(x)===i}).map(function(p){return [p,b]})});
  combo($('#f-shade'),function(){return inv.filter(function(x){return x.brand===fb.value.trim()&&x.product===fp.value.trim()&&x.shade}).map(function(x){return [x.shade,'from your cards']})});
  combo($('#f-type'),function(){return TYPES0.concat(xt).sort().map(function(t){return [t,GROUP[t]||'']})});
  $('form',dlg).onsubmit=function(e){e.preventDefault();
    c.brand=fb.value.trim();c.product=fp.value.trim();if(!c.brand||!c.product)return;
    c.shade=$('#f-shade').value.trim();c.type=$('#f-type').value.trim()||'Foundation';c.notes=$('#f-notes').value.trim();c.hex=hex;c.photo=photo;
    if(BRANDS0.concat(xb).indexOf(c.brand)<0){xb.push(c.brand);save('xb',xb)}
    if(TYPES0.concat(xt).indexOf(c.type)<0){xt.push(c.type);save('xt',xt)}
    if(!id)inv.push(c);saveInv();filt='All';renderInv();renderRt();closeModal()};
  var del=$('#p-del');if(del)del.onclick=function(){inv=inv.filter(function(x){return x.id!==id});saveInv();renderInv();renderRt();closeModal()};
}

/* routines */
var ZONES=[['none','No zone'],['base','Whole face'],['concealer','Under eyes'],['contour','Cheek hollows'],['blush','Cheeks'],['highlight','Cheekbones'],['lips','Lips']];
var TECH=[['bounce','Sponge: bounce'],['dab','Fingers: dab'],['sweep','Brush: sweep'],['line','Bullet: trace']];
var TCAP={bounce:'Bounce the sponge. Don’t drag.',dab:'Tap with a fingertip to blend.',sweep:'Sweep the brush up and back.',line:'Trace the outline, then fill.'};
var RT0=[{id:'r1',name:'Everyday face',steps:[
 {t:'Prep',d:'Moisturizer, then primer.',prod:'',secs:60,zone:'base',tech:'dab'},
 {t:'Base',d:'Buff in from the center out.',prod:'i1',secs:120,zone:'base',tech:'bounce'},
 {t:'Conceal',d:'Under eyes, around the nose.',prod:'i2',secs:90,zone:'concealer',tech:'dab'},
 {t:'Contour',d:'Cheek hollows and jaw.',prod:'i3',secs:90,zone:'contour',tech:'sweep'},
 {t:'Blush',d:'One dot per cheek, tap out.',prod:'i4',secs:45,zone:'blush',tech:'dab'},
 {t:'Highlight',d:'Tops of the cheekbones.',prod:'i5',secs:45,zone:'highlight',tech:'dab'},
 {t:'Lips',d:'',prod:'i6',secs:30,zone:'lips',tech:'line'}]},{id:'r2',name:'Full glam',steps:[]}];
var rts=load('rts',clone(RT0)),rid=load('rid','r1'),rmode='run',ri=0,left=0,running=false,tm=null;
function rt(){for(var i=0;i<rts.length;i++)if(rts[i].id===rid)return rts[i];rid=rts[0].id;return rts[0]}
function total(r){return r.steps.reduce(function(a,s){return a+s.secs},0)}
function saveRt(){save('rts',rts);save('rid',rid)}
function stop(){running=false;clearInterval(tm)}
function resetRun(){stop();ri=0;left=rt().steps.length?rt().steps[0].secs:0}
function opts(list,v){return list.map(function(o){return '<option value="'+esc(o[0])+'"'+(o[0]===v?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')}
var FACE='<svg class="face" viewBox="0 0 200 240" width="100%" style="max-width:170px;display:block;margin:0 auto" role="img" aria-label="Generic face map"><ellipse cx="100" cy="120" rx="70" ry="95" fill="none" stroke="var(--muted)" stroke-width="1.5"/><path d="M72 108q12-8 24 0M104 108q12-8 24 0M92 150q8 6 16 0" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-linecap="round"/>'+
 '<ellipse class="z" data-z="base" cx="100" cy="120" rx="68" ry="93" fill="#d9b08c"/><ellipse class="z" data-z="concealer" cx="72" cy="124" rx="16" ry="7" fill="#f3d9bd"/><ellipse class="z" data-z="concealer" cx="128" cy="124" rx="16" ry="7" fill="#f3d9bd"/>'+
 '<path class="z" data-z="contour" d="M38 132q22 20 40 28l-4 10q-24-8-40-28zM162 132q-22 20-40 28l4 10q24-8 40-28z" fill="#a8795a"/>'+
 '<ellipse class="z" data-z="blush" cx="62" cy="144" rx="16" ry="10" fill="#e58f9a"/><ellipse class="z" data-z="blush" cx="138" cy="144" rx="16" ry="10" fill="#e58f9a"/>'+
 '<path class="z" data-z="highlight" d="M46 128q16-10 32-2M154 128q-16-10-32-2" stroke="#fff3df" stroke-width="7" fill="none" stroke-linecap="round"/>'+
 '<ellipse class="z" data-z="lips" cx="100" cy="184" rx="18" ry="7" fill="#c97b84"/></svg>';
function renderRt(){
  var r=rt();
  $('#rmode').innerHTML=[['run','Run'],['edit','Edit']].map(function(m){return '<button type="button" role="tab" data-m="'+m[0]+'" aria-selected="'+(m[0]===rmode)+'">'+m[1]+'</button>'}).join('');
  $('#rlist').innerHTML=rts.map(function(x){return '<button class="chip" type="button" data-r="'+x.id+'" aria-pressed="'+(x.id===rid)+'">'+esc(x.name||'Untitled')+' <span style="opacity:.7">'+(x.steps.length?fmt(total(x)):'draft')+'</span></button>'}).join('')+'<button class="chip" type="button" id="rnew">+ New routine</button>';
  if(rmode==='edit')renderEdit(r);else renderRun(r);
}
function renderRun(r){
  var b=$('#rbody');
  if(!r.steps.length){b.innerHTML='<div class="card swap" style="text-align:center"><h3>No steps yet</h3><p class="d">Switch to Edit and add the first step.</p><button class="btn" type="button" data-toedit style="margin-top:14px">Edit this routine</button></div>';return}
  if(ri>=r.steps.length)ri=0;var s=r.steps[ri],p=prod(s.prod);
  b.innerHTML='<div class="run"><div class="card"><p class="eyebrow">'+esc(r.name)+' · '+fmt(total(r))+'</p><ol class="rail">'+r.steps.map(function(x,j){return '<li class="'+(j===ri?'on':j<ri?'past':'')+'"><button type="button" data-j="'+j+'"><b>'+(j+1)+'</b><span>'+esc(x.t)+'</span><span class="note">'+fmt(x.secs)+'</span></button></li>'}).join('')+'</ol></div>'+
   '<div class="card" style="text-align:center"><div class="ring'+(running?' go':'')+'" id="ring"><svg width="170" height="170" viewBox="0 0 170 170" aria-hidden="true"><circle cx="85" cy="85" r="74" fill="none" stroke="var(--bd)" stroke-width="9"/><circle id="arc" cx="85" cy="85" r="74" fill="none" stroke="var(--ab)" stroke-width="9" stroke-linecap="round" stroke-dasharray="465" stroke-dashoffset="'+(465*(1-left/s.secs))+'"/></svg><b id="clock" aria-live="off">'+fmt(left)+'</b></div>'+
   '<div class="swap"><h3 style="margin-top:12px;font-size:1.4rem">'+esc(s.t)+'</h3><p class="d">'+esc(s.d)+'</p>'+(p?'<span class="linked"><i style="background:'+esc(p.hex||'#c9a58a')+'"></i>'+esc(p.brand+' '+p.product)+'</span>':'')+
   '<div class="stage"><div>'+FACE+'<p class="note">Generic outline. Your face pic and tracing swap in here.</p></div><div>'+aide(s.tech)+'<p class="note"><b>'+esc(TCAP[s.tech]||'')+'</b><br>Placeholder animation.</p></div></div></div>'+
   '<div class="acts" style="justify-content:center"><button class="btn" type="button" id="rgo">'+(running?'Pause':'Start')+'</button><button class="btn ghost" type="button" id="rback">Back</button><button class="btn ghost" type="button" id="rskip">Skip</button><button class="btn ghost" type="button" id="rre">Restart</button></div></div></div>';
  var seen={};for(var k=0;k<ri;k++)seen[r.steps[k].zone]=1;
  $$('.face .z',b).forEach(function(z){z.classList.toggle('on',!!seen[z.dataset.z]);z.classList.toggle('now',z.dataset.z===s.zone)});
}
function jump(j){var r=rt();ri=Math.max(0,Math.min(r.steps.length-1,j));left=r.steps[ri].secs;renderRun(r)}
function tick(){var r=rt();if(left>0){left--;var c=$('#clock');if(c){c.textContent=fmt(left);$('#arc').style.strokeDashoffset=465*(1-left/r.steps[ri].secs)}}
  else if(ri<r.steps.length-1)jump(ri+1);else{stop();renderRun(r)}}
function renderEdit(r){
  var T=total(r)||1;
  $('#rbody').innerHTML='<div class="swap"><div class="two" style="align-items:end"><div class="fld" style="margin:0"><label class="eyebrow" for="rname">Routine name</label><input id="rname" type="text" value="'+esc(r.name)+'"></div><p class="note" style="text-align:right">'+r.steps.length+' steps · '+fmt(total(r))+' total</p></div>'+
   '<div class="flow" aria-hidden="true">'+r.steps.map(function(s){return '<i style="flex:'+s.secs/T+'"></i>'}).join('')+'</div>'+
   r.steps.map(function(s,j){return '<div class="card stepc" data-j="'+j+'" style="animation-delay:'+j*40+'ms"><div class="ord"><button class="round sm" type="button" data-a="up" aria-label="Move up"'+(j?'':' disabled')+'><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button><button class="round sm" type="button" data-a="down" aria-label="Move down"'+(j<r.steps.length-1?'':' disabled')+'><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div>'+
    '<div><div class="g"><label>Step<input class="inp" data-f="t" value="'+esc(s.t)+'"></label><label>Note<input class="inp" data-f="d" value="'+esc(s.d)+'"></label></div><div class="g" style="margin-top:8px"><label>Linked product<select class="sel" data-f="prod">'+opts([['','None']].concat(inv.map(function(c){return [c.id,c.brand+' · '+c.product]})),s.prod)+'</select></label><label>Technique<select class="sel" data-f="tech">'+opts(TECH,s.tech)+'</select></label><label>Face zone<select class="sel" data-f="zone">'+opts(ZONES,s.zone)+'</select></label></div></div>'+
    '<div style="display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;gap:8px"><button class="round sm" type="button" data-a="rm" aria-label="Remove step">'+XI+'</button><div class="tm"><button class="round sm" type="button" data-a="minus" aria-label="15 seconds less">−</button><b>'+fmt(s.secs)+'</b><button class="round sm" type="button" data-a="plus" aria-label="15 seconds more">+</button></div></div></div>'}).join('')+
   '<div class="acts"><button class="btn" type="button" id="sadd">Add a step</button><button class="btn ghost" type="button" data-torun>Run it</button><button class="btn danger" type="button" id="rdel">Delete routine</button></div></div>';
}
$('#rmode').onclick=function(e){var b=e.target.closest('[data-m]');if(b){rmode=b.dataset.m;resetRun();renderRt()}};
$('#rlist').onclick=function(e){var b=e.target.closest('[data-r]');
  if(b){rid=b.dataset.r;saveRt();resetRun();renderRt()}
  else if(e.target.closest('#rnew')){var n={id:'r'+Date.now(),name:'New routine',steps:[]};rts.push(n);rid=n.id;rmode='edit';saveRt();resetRun();renderRt()}};
$('#rbody').addEventListener('click',function(e){var r=rt(),t=e.target;
  if(t.closest('[data-toedit]')){rmode='edit';renderRt();return}
  if(t.closest('[data-torun]')){rmode='run';resetRun();renderRt();return}
  if(t.closest('#rgo')){running=!running;clearInterval(tm);if(running){if(left<=0)jump(ri>=r.steps.length-1?0:ri);tm=setInterval(tick,1000)}renderRun(r);return}
  if(t.closest('#rback'))return jump(ri-1);if(t.closest('#rskip'))return jump(ri+1);
  if(t.closest('#rre')){resetRun();return renderRun(r)}
  var jb=t.closest('.rail [data-j]');if(jb)return jump(+jb.dataset.j);
  if(t.closest('#sadd')){r.steps.push({t:'New step',d:'',prod:'',secs:60,zone:'none',tech:'dab'});saveRt();return renderRt()}
  if(t.closest('#rdel')){if(rts.length>1){rts=rts.filter(function(x){return x.id!==rid});rid=rts[0].id}else r.steps=[];saveRt();resetRun();return renderRt()}
  var a=t.closest('[data-a]');if(a){var j=+a.closest('.stepc').dataset.j,s=r.steps[j],k=a.dataset.a;
    if(k==='up'&&j>0){r.steps.splice(j-1,0,r.steps.splice(j,1)[0])}
    else if(k==='down'&&j<r.steps.length-1){r.steps.splice(j+1,0,r.steps.splice(j,1)[0])}
    else if(k==='rm')r.steps.splice(j,1);
    else if(k==='minus')s.secs=Math.max(15,s.secs-15);
    else if(k==='plus')s.secs=Math.min(1800,s.secs+15);
    saveRt();renderRt()}});
$('#rbody').addEventListener('input',function(e){var r=rt(),t=e.target;
  if(t.id==='rname'){r.name=t.value;saveRt();var c=$('#rlist [aria-pressed=true]');if(c)c.firstChild.nodeValue=(t.value||'Untitled')+' ';return}
  var f=t.dataset.f;if(f){r.steps[+t.closest('.stepc').dataset.j][f]=t.value;saveRt()}});

/* ---------- boot ---------- */
renderKit();renderWeek();renderWash();renderDry();renderFix();renderInv();resetRun();renderRt();
setView(location.hash==='#makeup'?'makeup':'hair');
})();
