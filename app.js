'use strict';
const $=i=>document.getElementById(i),A=GAME.animals,NAMES=Object.keys(A),[X0,X1,Z0,Z1]=GAME.map,MW=(X1-X0+1)*8,MH=(Z1-Z0+1)*8;
const ZN={Forest:'ป่า',Desert:'ทะเลทราย',Snow:'หิมะ',Volcano:'ภูเขาไฟ',Storm:'พายุ',Swamp:'หนองน้ำ',Ocean:'ทะเล'},ZALL={...ZN,Mythic:'สัตว์พิเศษ'};
const RC={Common:'#7C8893',Uncommon:'#3B9640',Rare:'#2F7FE0',Epic:'#8E44D6',Legendary:'#D07A06',Mythic:'#D8343F'},RAR=Object.keys(RC);
const KN={fix:'ตัวประจำ',rnd:'ตัวสุ่ม',boss:'บอส'};
const PXZ={'93,181,87':'Forest','233,242,250':'Snow','235,194,119':'Desert','122,75,72':'Volcano','115,120,168':'Storm','78,130,98':'Swamp','62,143,214':'Ocean'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),copy=o=>JSON.parse(JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const pct=v=>(v*100).toFixed(1).replace('.0','')+'%',num=v=>+(+v).toFixed(2);
// one animal: x, z, r = where, k = fix/rnd/boss, z0 = zone it is drawn in, q = rarity, n = how many (fix), w = own weight, t = own time in seconds
const start=n=>{const a=A[n];return a.p?{x:a.p[0],z:a.p[1],r:a.p[2],k:a.k,z0:a.z,q:a.r,n:null,w:a.k=='boss'?a.s*100:null,t:null}:null};
const BASE={g:{w:{Common:15,...GAME.weights},fix:3,spots:2,max:4,sec:8,boss:300,turn:0},a:Object.fromEntries(NAMES.map(n=>[n,start(n)])),note:''};
// Common animals are all fixed today: the game has no draw weight for them, 15 is only a first value for this page
let st=copy(BASE),sel='Forest-Bear',past=[],next=[],tab='one',V={k:.4,x:0,y:0};
const clampN=(v,a,b,d)=>{v=parseFloat(v);return isFinite(v)?Math.min(b,Math.max(a,v)):d};
const clean=o=>{ // a plan from a link or from the browser's memory: only known names and sane numbers
  const s=copy(BASE);if(!o||typeof o!='object')return s;const g=o.g||{};
  for(const r of RAR)if(g.w&&r in g.w)s.g.w[r]=clampN(g.w[r],0,1000,s.g.w[r]);
  for(const [k,a,b] of [['fix',0,20],['spots',0,20],['max',1,50],['sec',0,86400],['boss',0,86400],['turn',0,1440]])if(k in g)s.g[k]=clampN(g[k],a,b,s.g[k]);
  for(const n of NAMES)if(o.a&&n in o.a){const v=o.a[n];if(!v){s.a[n]=null;continue}
    const opt=(q,a,b)=>q==null?null:clampN(q,a,b,null),d=BASE.a[n]||{x:0,z:50,r:40,k:'rnd',z0:'Forest',q:A[n].r};
    s.a[n]={x:clampN(v.x,X0*10,X1*10,d.x),z:clampN(v.z,Z0*10,Z1*10,d.z),r:clampN(v.r,10,300,d.r),k:v.k in KN?v.k:d.k,z0:v.z0 in ZN?v.z0:d.z0,q:v.q in RC?v.q:d.q,n:opt(v.n,0,20),w:opt(v.w,0,1000),t:opt(v.t,0,86400)}}
  s.note=typeof o.note=='string'?o.note.slice(0,1500):'';return s};
const diff=()=>{const a={};for(const n of NAMES)if(!same(st.a[n],BASE.a[n]))a[n]=st.a[n];return{g:st.g,a,note:st.note}};
const pack=()=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(diff())))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unpack=s=>clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))));
const KEY='at-map-plan',keep=()=>{try{localStorage.setItem(KEY,pack())}catch{}};
const say=t=>{const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>e.hidden=true,2600)};
const change=f=>{const b=copy(st);f();if(same(b,st)){draw();return}past.push(b);if(past.length>200)past.shift();next=[];keep();draw()};
const color=n=>RC[(st.a[n]||{q:A[n].r}).q],changed=n=>!same(st.a[n],BASE.a[n]);
const weight=(a,g)=>a.w??(a.k=='boss'?100:g.w[a.q]);
const odds=(n,s=st)=>{const a=s.a[n];if(!a)return 0;if(a.k=='fix')return 1;let t=0;for(const m of NAMES){const b=s.a[m];if(b&&b.k==a.k&&b.z0==a.z0)t+=weight(b,s.g)}return t?weight(a,s.g)/t:0};
const secs=(a,g)=>a.t??(a.k=='boss'?g.boss:g.sec),time=s=>s>=60?num(s/60)+' นาที':num(s)+' วินาที';
// what the ground is, read from the map picture
let px=null;const ground=(x,z)=>{if(!px)return null;const i=Math.round(x/10-X0),j=Math.round(z/10-Z0);if(i<0||j<0||i>X1-X0||j>Z1-Z0)return'Ocean';
  for(let r=0;r<5;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!=r)continue;const X=i+a,Y=j+b;if(X<0||Y<0||X>X1-X0||Y>Z1-Z0)continue;const o=(Y*(X1-X0+1)+X)*4,q=`${px[o]},${px[o+1]},${px[o+2]}`;if(q=='166,224,140')return'Hub';if(PXZ[q])return PXZ[q]}return null};
const warns=n=>{const a=st.a[n],o=[];if(!a)return o;const g=ground(a.x,a.z),sea=A[n].z=='Ocean';if(sea&&g&&g!='Ocean')o.push('ตัวนี้ว่ายน้ำ แต่จุดเกิดอยู่บนบก');if(!sea&&g=='Ocean')o.push('ตัวนี้อยู่บนบก แต่จุดเกิดอยู่ในทะเล');if(g=='Hub'&&(!BASE.a[n]||moved(n)))o.push('จุดเกิดอยู่ใน Hub ซึ่งเป็นเขตปลอดภัย');if(!odds(n))o.push('โอกาสเกิดเป็น 0% ตัวนี้จะไม่ออกมา');return o};
const moved=n=>{const a=st.a[n],b=BASE.a[n];return a&&b&&(a.x!=b.x||a.z!=b.z)?Math.round(Math.hypot(a.x-b.x,a.z-b.z)):0};
const TX={fix:['ตัวประจำ: จำนวนต่อชนิด','ตัว'],spots:['ตัวสุ่ม: ที่เกิดต่อชนิด','ที่'],max:['ตัวสุ่ม: ชนิดเดียวกันพร้อมกันได้มากสุด','ตัว'],sec:['สัตว์ทั่วไป: เกิดใหม่หลังถูกจับ','วินาที'],boss:['บอส: เกิดใหม่หลังถูกจับ','นาที'],turn:['เปลี่ยนสัตว์เองทุก (0 = ไม่ใช้)','นาที']};
const gv=(k,g)=>k=='boss'?num(g.boss/60):g[k];
const report=()=>{const o=[];for(const k in TX)if(st.g[k]!=BASE.g[k])o.push({t:`${TX[k][0]}: ${gv(k,BASE.g)} → ${gv(k,st.g)} ${TX[k][1]}`});
  for(const r of RAR)if(st.g.w[r]!=BASE.g.w[r])o.push({c:RC[r],t:`น้ำหนักสุ่ม ${r}: ${BASE.g.w[r]} → ${st.g.w[r]}`});
  for(const n of NAMES)if(changed(n)){const a=st.a[n],b=BASE.a[n],p=[];
    if(!a)p.push('เอาออกจากแมพ');else if(!b)p.push(`เพิ่มเข้าแมพ เป็น${KN[a.k]} โซน${ZN[a.z0]} ที่ (${a.x}, ${a.z}) วง ${a.r}, ${a.k=='fix'?(a.n??st.g.fix)+' ตัว':'โอกาส '+pct(odds(n))}`);
    else{if(moved(n))p.push(`ย้าย (${b.x}, ${b.z}) → (${a.x}, ${a.z}) ไกล ${moved(n)} studs`);if(a.r!=b.r)p.push(`วงเดิน ${b.r} → ${a.r}`);if(a.z0!=b.z0)p.push(`โซน ${ZN[b.z0]} → ${ZN[a.z0]}`);if(a.k!=b.k)p.push(`${KN[b.k]} → ${KN[a.k]}`)}
    if(a){const q=b?b.q:A[n].r;if(a.q!=q)p.push(`${q} → ${a.q}`);if(a.n!=null&&a.k=='fix')p.push(`จำนวน ${a.n} ตัว`);if(a.w!=(b?b.w:null)&&a.k!='fix')p.push(`น้ำหนักสุ่ม ${a.w??'ตามความหายาก'}`);if(b&&a.k!='fix'&&pct(odds(n))!=pct(odds(n,BASE)))p.push(`โอกาส ${pct(odds(n,BASE))} → ${pct(odds(n))}`);if(a.t!=null)p.push(`เกิดใหม่ ${time(a.t)}`)}
    o.push({n,c:color(n),t:`${A[n].l}: ${p.join(', ')}`})}return o};
// ---- map
const mapE=$('map'),sx=x=>(x/10-X0)*8*V.k+V.x,sy=z=>(z/10-Z0)*8*V.k+V.y,wx=x=>Math.round(((x-V.x)/V.k/8+X0)*10),wz=y=>Math.round(((y-V.y)/V.k/8+Z0)*10);
const pinS=n=>{const s=Math.min(58,Math.max(20,14+V.k*32));return st.a[n].k=='boss'?s*1.4:s};
const view=()=>{const w=mapE.clientWidth,h=mapE.clientHeight,m=Math.min(w/MW,h/MH);V.k=Math.min(4,Math.max(m*.9,V.k));V.x=Math.min(w*.5,Math.max(w*.5-MW*V.k,V.x));V.y=Math.min(h*.5,Math.max(h*.5-MH*V.k,V.y));
  $('mp').style.transform=`translate(${V.x}px,${V.y}px) scale(${V.k})`;$('mp').style.width=MW+'px';$('hub').style.transform=`translate(${sx(0)}px,${sy(0)}px) translate(-50%,-50%)`;
  let s='';const zoomed=V.k>.62;for(const n of NAMES){const a=st.a[n],b=BASE.a[n];if($('tr').checked&&a)s+=`<circle cx="${sx(a.x)}" cy="${sy(a.z)}" r="${a.r/10*8*V.k}" fill="${color(n)}" fill-opacity="${n==sel?.35:.13}" stroke="${color(n)}" stroke-opacity=".7"/>`;
    if($('to').checked&&b&&(!a||moved(n))){const x=sx(b.x),y=sy(b.z);s+=`<circle cx="${x}" cy="${y}" r="9" fill="#fff" fill-opacity=".75" stroke="#C2352B" stroke-width="2.5" stroke-dasharray="4 3"/>`;s+=a?`<line x1="${x}" y1="${y}" x2="${sx(a.x)}" y2="${sy(a.z)}" stroke="#C2352B" stroke-width="3" stroke-dasharray="7 5"/>`:`<text x="${x}" y="${y+24}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" stroke="#8c1d15" stroke-width="3" paint-order="stroke">${esc(A[n].l)} ออก</text>`}}
  $('sv').innerHTML=s;for(const e of $('pins').children){const n=e.dataset.n,a=st.a[n],p=pinS(n);e.style.width=e.style.height=p+'px';e.style.transform=`translate(${sx(a.x)-p/2}px,${sy(a.z)-p/2}px)`;e.lastChild.hidden=!($('tn').checked&&(zoomed||n==sel))}};
const pins=()=>{$('pins').innerHTML=NAMES.filter(n=>st.a[n]).map(n=>`<button class="pin${n==sel?' on':''}${changed(n)?' ch':''}" data-n="${n}" style="--c:${color(n)}" aria-label="${esc(A[n].l)}"><img src="img/${n}.webp" alt=""><span>${esc(A[n].l)}</span></button>`).join('')};
const zoom=(f,x=mapE.clientWidth/2,y=mapE.clientHeight/2)=>{const o=V.k,m=Math.min(mapE.clientWidth/MW,mapE.clientHeight/MH);V.k=Math.min(4,Math.max(m*.9,o*f));V.x=x-(x-V.x)*V.k/o;V.y=y-(y-V.y)*V.k/o;view()};
const fit=z=>{const w=mapE.clientWidth,h=mapE.clientHeight;let L=z?NAMES.filter(n=>st.a[n]&&st.a[n].z0==z).map(n=>st.a[n]):[];if(z&&!L.length)L=NAMES.filter(n=>BASE.a[n]&&A[n].z==z).map(n=>BASE.a[n]);
  let a=0,b=0,c=MW,d=MH;if(L.length){const X=L.map(p=>(p.x/10-X0)*8),Y=L.map(p=>(p.z/10-Z0)*8);a=Math.min(...X)-70;c=Math.max(...X)+70;b=Math.min(...Y)-90;d=Math.max(...Y)+80}
  V.k=Math.min(w/(c-a),h/(d-b),3);V.x=(w-(a+c)*V.k)/2;V.y=(h-(b+d)*V.k)/2;view()};
const see=n=>{const a=st.a[n];if(!a)return;const x=sx(a.x),y=sy(a.z),w=mapE.clientWidth,h=mapE.clientHeight;if(V.k<.62)V.k=.9;else if(x>30&&y>60&&x<w-30&&y<h-40){view();return}V.x=w/2-(a.x/10-X0)*8*V.k;V.y=h/2-(a.z/10-Z0)*8*V.k;view()};
const pick=(n,go)=>{sel=n;show('one');draw();if(go)see(n)};
const putIn=(n,x,z)=>change(()=>{const b=BASE.a[n],own=x==null&&b;x??=wx(mapE.clientWidth/2);z??=wz(mapE.clientHeight/2);if(own){st.a[n]=copy(b);return}
  const a=st.a[n]||(b?copy(b):{x:0,z:0,r:40,k:'rnd',z0:'Forest',q:A[n].r,n:null,w:null,t:null});place(a,x,z);st.a[n]=a});
const place=(a,x,z)=>{a.x=Math.round(Math.min(X1*10,Math.max(X0*10,x)));a.z=Math.round(Math.min(Z1*10,Math.max(Z0*10,z)));const g=ground(a.x,a.z);if(g&&g!='Hub')a.z0=g};
// pointers: one finger moves the map or an animal, two fingers zoom
{const P=new Map();let drag=null,far=0;
mapE.addEventListener('pointerdown',e=>{if(e.target.closest('.bar,.zm,.tg')||e.button>0)return;const r=mapE.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};P.set(e.pointerId,p);mapE.setPointerCapture(e.pointerId);far=0;
  if(P.size==2){if(drag?.n){st=drag.b;drag=null;pins();view()}drag=null;return}const pin=e.target.closest('.pin');drag=pin?{n:pin.dataset.n,b:copy(st),dx:p.x-sx(st.a[pin.dataset.n].x),dy:p.y-sy(st.a[pin.dataset.n].z)}:{}});
mapE.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const r=mapE.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};
  if(P.size==2){const q=[...P].find(([i])=>i!=e.pointerId)[1],d=Math.hypot(o.x-q.x,o.y-q.y),f=Math.hypot(p.x-q.x,p.y-q.y);V.x+=(p.x-o.x)/2;V.y+=(p.y-o.y)/2;zoom(d?f/d:1,(p.x+q.x)/2,(p.y+q.y)/2);P.set(e.pointerId,p);return}
  far+=Math.hypot(p.x-o.x,p.y-o.y);P.set(e.pointerId,p);if(!drag)return;if(drag.n){if(far<5)return;if(sel!=drag.n){sel=drag.n;pins()}place(st.a[drag.n],wx(p.x-drag.dx),wz(p.y-drag.dy));view()}else{V.x+=p.x-o.x;V.y+=p.y-o.y;view()}});
const up=e=>{if(!P.delete(e.pointerId))return;const d=drag;drag=null;if(!d?.n)return;if(far>=5&&!same(d.b,st)){past.push(d.b);if(past.length>200)past.shift();next=[];keep()}pick(d.n)};
mapE.addEventListener('pointerup',up);mapE.addEventListener('pointercancel',up)}
mapE.addEventListener('click',e=>{const p=e.target.closest('.pin');if(p&&e.detail==0)pick(p.dataset.n)});
mapE.addEventListener('wheel',e=>{e.preventDefault();const r=mapE.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
// ---- list
const rows=()=>{const q=$('q').value.trim().toLowerCase(),z=$('fz').value,s=$('fs').value;$('rows').innerHTML=NAMES.filter(n=>(!q||A[n].l.toLowerCase().includes(q))&&(!z||(st.a[n]?.z0==z||A[n].z==z))&&(!s||(s=='in'?st.a[n]:s=='out'?!st.a[n]:changed(n)))).sort((a,b)=>Object.keys(ZALL).indexOf(A[a].z)-Object.keys(ZALL).indexOf(A[b].z)||RAR.indexOf(A[a].r)-RAR.indexOf(A[b].r)||(A[a].l<A[b].l?-1:1)).map(n=>{const a=st.a[n];return`<div class="row${n==sel?' on':''}${a?'':' out'}" data-n="${n}" style="--c:${color(n)}"><img src="img/${n}.webp" alt="" loading=lazy><b>${esc(A[n].l)}<small>${a?ZN[a.z0]+' '+(a.k=='fix'?(a.n??st.g.fix)+' ตัว':pct(odds(n))):'ไม่อยู่ในแมพ'}</small></b><button data-b="${a?'out':'in'}">${a?'เอาออก':'ใส่'}</button></div>`}).join('')||'<p class=mu style="padding:12px">ไม่พบสัตว์ที่ค้นหา</p>'};
const take=n=>{sel=n;change(()=>{st.a[n]=null});say(`เอา ${A[n].l} ออกแล้ว กดย้อนกลับได้`)},add=n=>{sel=n;putIn(n);see(n);say(`ใส่ ${A[n].l} ลงแมพแล้ว ลากไปวางได้เลย`)};
$('rows').addEventListener('click',e=>{const r=e.target.closest('.row');if(!r)return;const n=r.dataset.n,b=e.target.dataset.b;if(b=='out')take(n);else if(b=='in')add(n);else if(!r.dragged)pick(n,true)});
$('rows').addEventListener('pointerdown',e=>{const r=e.target.closest('.row');if(!r||e.target.dataset.b||e.pointerType=='touch'||e.button)return;const n=r.dataset.n,x=e.clientX,y=e.clientY;let g=null;
  const mv=v=>{if(!g&&Math.hypot(v.clientX-x,v.clientY-y)<7)return;if(!g){g=new Image;g.src=`img/${n}.webp`;g.id='ghost';document.body.append(g)}g.style.left=v.clientX+'px';g.style.top=v.clientY+'px'};
  const end=v=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(!g)return;g.remove();r.dragged=true;setTimeout(()=>r.dragged=false);const m=mapE.getBoundingClientRect();if(v.type=='pointerup'&&v.clientX>m.left&&v.clientX<m.right&&v.clientY>m.top&&v.clientY<m.bottom){sel=n;show('one');putIn(n,wx(v.clientX-m.left),wz(v.clientY-m.top))}};
  addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end)});
for(const i of ['q','fz','fs'])$(i).addEventListener('input',rows);
// ---- panes
const show=t=>{if(t=='list'&&innerWidth>1020)t='one';tab=t;document.body.classList.toggle('pick',t=='list');for(const i of ['one','all','log'])$(i).hidden=i!=t;document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t==t))};
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.dataset.t)});
const opts=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}"${k==v?' selected':''}>${t}</option>`).join('');
const oddsList=(z,k)=>NAMES.filter(n=>st.a[n]?.z0==z&&st.a[n].k==k).sort((a,b)=>odds(b)-odds(a)).map(n=>`<div class=od style="--c:${color(n)}"><span>${esc(A[n].l)}</span><i><u style="width:${odds(n)*100}%"></u></i><b>${pct(odds(n))}</b></div>`).join('');
const one=()=>{const n=sel,a=st.a[n],l=esc(A[n].l),hd=`<div class=hd><img src="img/${n}.webp" alt=""><div><h2>${l}</h2><span class=tag style="--c:${color(n)}">${a?a.q:A[n].r}</span></div></div>`;
  if(!a){$('one').innerHTML=hd+`<p>ตัวนี้ไม่อยู่ในแมพ</p><div class=bt><button class=go data-a=in>ใส่ลงแมพ</button></div>`;return}
  const f=(id,t,v,p='')=>`<label for=e_${id}>${t}</label><input id=e_${id} data-k=${id} type=number step=any value="${v??''}" placeholder="${p}">`;
  $('one').innerHTML=hd+warns(n).map(w=>`<p class=warn>${w}</p>`).join('')+`<div class=big>${a.k=='fix'?`<b>${a.n??st.g.fix} ตัว</b>มีประจำเสมอ`:`<b>${pct(odds(n))}</b>โอกาสต่อการเกิดใหม่ 1 ครั้งใน${a.k=='boss'?'จุดบอส':''}โซน${ZN[a.z0]}`}, เกิดใหม่ ${time(secs(a,st.g))}หลังถูกจับ</div><div class=fd>
<label for=e_k>แบบการเกิด</label><select id=e_k data-k=k>${opts(KN,a.k)}</select><label for=e_z0>โซนที่ใช้สุ่ม</label><select id=e_z0 data-k=z0>${opts(ZN,a.z0)}</select><label for=e_q>ความหายาก</label><select id=e_q data-k=q>${opts(Object.fromEntries(RAR.map(r=>[r,r])),a.q)}</select>
${a.k=='fix'?f('n','จำนวนตัว',a.n,st.g.fix):f('w',a.k=='boss'?'น้ำหนักสุ่มบอส':'น้ำหนักสุ่ม',a.w,a.k=='boss'?100:st.g.w[a.q])}${f('t','เกิดใหม่ (วินาที)',a.t,a.k=='boss'?st.g.boss:st.g.sec)}${f('r','วงเดิน (studs)',a.r)}${f('x','ตำแหน่ง X',a.x)}${f('z','ตำแหน่ง Z',a.z)}</div><p class=mu style="margin-top:7px">ช่องที่เว้นว่างจะใช้ค่ารวม</p>
<div class=bt><button data-a=see>ซูมไปหา</button>${changed(n)?`<button data-a=back>คืนค่าเดิม</button>`:''}<button class=red data-a=out>เอาออกจากแมพ</button></div>${a.k!='fix'?`<h3>${a.k=='boss'?'บอส':'ตัวสุ่ม'}ในโซน${ZN[a.z0]}</h3>`+oddsList(a.z0,a.k):''}`};
$('one').addEventListener('click',e=>{const a=e.target.dataset.a;if(a=='in')add(sel);if(a=='out')take(sel);if(a=='see')see(sel);if(a=='back')change(()=>{st.a[sel]=copy(BASE.a[sel])})});
$('one').addEventListener('change',e=>{const k=e.target.dataset.k,v=e.target.value;if(!k)return;change(()=>{const a=st.a[sel],o=copy(a);if(k=='x'||k=='z')place(a,k=='x'?clampN(v,-9e9,9e9,a.x):a.x,k=='z'?clampN(v,-9e9,9e9,a.z):a.z);else a[k]=v===''?(k=='r'?o.r:null):v;if(k=='k')a.w=null;st=clean(diff())})});
const all=()=>{const g=st.g;$('all').innerHTML=`<h2>ค่ารวมทั้งเกม</h2><h3>จำนวนและเวลา</h3><div class=fd>${Object.keys(TX).map(k=>`<label for=g_${k}>${TX[k][0]} (${TX[k][1]})</label><input id=g_${k} data-g=${k} type=number min=0 step=any value="${gv(k,g)}">`).join('')}</div><h3>น้ำหนักสุ่มตามความหายาก</h3><div class=fd>${RAR.map(r=>`<label for=w_${r}><span class=tag style="--c:${RC[r]}">${r}</span></label><input id=w_${r} data-w=${r} type=number min=0 step=any value="${g.w[r]}">`).join('')}</div><p class=mu style="margin-top:7px">ตอนนี้ Common เป็นตัวประจำทั้งหมด ค่าสุ่มของ Common (15) จึงเป็นค่าตั้งต้นของเว็บนี้เท่านั้น<br>"เปลี่ยนสัตว์เอง" เป็นระบบใหม่ที่เกมยังไม่มี</p>${Object.keys(ZN).map(z=>{const L=NAMES.filter(n=>st.a[n]?.z0==z),r=L.filter(n=>st.a[n].k=='rnd').length;return`<h3>โซน${ZN[z]}: ประจำ ${L.filter(n=>st.a[n].k=='fix').reduce((t,n)=>t+(st.a[n].n??g.fix),0)} ตัว, สุ่ม ${num(r*g.spots)} ที่, บอส ${L.filter(n=>st.a[n].k=='boss').length} ชนิด</h3>${oddsList(z,'rnd')}`}).join('')}`};
$('all').addEventListener('change',e=>{const {g,w}=e.target.dataset,v=e.target.value;if(v===''){draw();return}change(()=>{if(w)st.g.w[w]=v;else if(g)st.g[g]=g=='boss'?v*60:v;st=clean(diff())})});
const log=()=>{const L=report();$('cn').textContent=L.length;$('log').innerHTML=`<h2>สิ่งที่แก้ ${L.length} รายการ</h2><ul style="margin-top:10px">${L.map(o=>`<li${o.n?` data-n="${o.n}"`:''} style="--c:${o.c||'#174A3B'}">${esc(o.t)}</li>`).join('')||'<p class=mu>ยังไม่ได้แก้อะไร</p>'}</ul><h3><label for=note>ข้อความถึงนิว</label></h3><textarea id=note maxlength=1500 placeholder="เช่น อยากให้ป่ามีบอสเพิ่ม">${esc(st.note)}</textarea><div class=bt><button class=go data-a=shot>สรุปเป็นรูป</button><button data-a=text>คัดลอกข้อความ</button><button data-a=share>คัดลอกลิงก์แผนนี้</button></div>`};
$('log').addEventListener('change',e=>{if(e.target.id=='note')change(()=>{st.note=e.target.value})});
$('log').addEventListener('click',e=>{const a=e.target.dataset.a,n=e.target.dataset.n;if(a=='shot')shot();if(a=='share')share();if(a=='text')clip(words(),'คัดลอกข้อความแล้ว');if(n)pick(n,true)});
const draw=()=>{const f=document.activeElement?.id;pins();view();rows();one();all();log();$('undo').disabled=!past.length;$('redo').disabled=!next.length;if(f&&document.activeElement.id!=f)$(f)?.focus({preventScroll:true})};
// ---- buttons
const undo=()=>{if(past.length){next.push(copy(st));st=past.pop();keep();draw()}},redo=()=>{if(next.length){past.push(copy(st));st=next.pop();keep();draw()}};
$('undo').onclick=undo;$('redo').onclick=redo;addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||$('dg').open)return;const c=e.ctrlKey||e.metaKey,k=e.code;if(c&&k=='KeyZ'){e.preventDefault();e.shiftKey?redo():undo()}else if(c&&k=='KeyY'){e.preventDefault();redo()}else if(k=='Delete'&&st.a[sel])take(sel)});
const words=()=>`แผนสัตว์ Animal Tamer\n${report().map(o=>'- '+o.t).join('\n')||'ไม่มีการแก้'}${st.note?'\n\nข้อความ: '+st.note:''}`;
const clip=async(t,m)=>{try{await navigator.clipboard.writeText(t);say(m)}catch{const d=$('dg');d.innerHTML='<h2>คัดลอกข้อความนี้</h2><textarea id=ct style="width:min(80vw,600px);height:200px"></textarea><div class=bt><button data-x>ปิด</button></div>';d.showModal();$('ct').value=t;$('ct').select()}};
const share=()=>clip(location.href.split('#')[0]+'#p='+pack(),'คัดลอกลิงก์แล้ว ส่งให้นิวได้เลย');$('share').onclick=share;
$('dg').addEventListener('click',e=>{if('x' in e.target.dataset||e.target==$('dg'))$('dg').close()});
$('reset').onclick=()=>{const d=$('dg');d.innerHTML='<h2>เริ่มใหม่ทั้งหมด?</h2><p style="margin-top:8px">แผนที่จะกลับเป็นค่าในเกมตอนนี้ กดย้อนกลับเพื่อเอาแผนเดิมคืนได้</p><div class=bt><button data-x>ยกเลิก</button><button class=red id=yes>เริ่มใหม่</button></div>';d.showModal();$('yes').onclick=()=>{d.close();change(()=>{st=copy(BASE)})}};
const help=()=>{$('dg').innerHTML='<h2>วิธีใช้</h2><ol><li>ลากสัตว์บนแผนที่ไปวางที่ใหม่ โซนจะเปลี่ยนตามพื้นที่วาง</li><li>เอาสัตว์เข้าหรือออกด้วยปุ่ม "ใส่" และ "เอาออก" ในรายชื่อ</li><li>กดที่ตัวสัตว์เพื่อแก้โอกาสเกิด จำนวน เวลา วงเดิน และความหายาก</li><li>แก้ค่าของทั้งเกมที่แท็บ "ค่ารวม"</li><li>เสร็จแล้วกด "สรุปเป็นรูป" หรือ "คัดลอกลิงก์แผนนี้" แล้วส่งให้นิว</li></ol><p class=mu>แผนเก็บไว้ในเครื่องนี้เอง และไม่ได้เปลี่ยนเกมทันที เส้นประแดงคือที่เดิม</p><div class=bt><button class=go data-x>เริ่มจัด</button></div>';$('dg').showModal()};$('help').onclick=help;
$('zi').onclick=()=>zoom(1.4);$('zo').onclick=()=>zoom(1/1.4);for(const i of ['tn','tr','to'])$(i).onchange=view;
// ---- the picture: whole map with old and new places, and the list of changes under it
const load=s=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=j;i.src=s});
const paint=async()=>{await Promise.all(['700 20px Sarabun','20px Sarabun'].map(f=>document.fonts.load(f,'กA1→').catch(()=>{})));const L=report(),W=1500,H=Math.round(W*MH/MW),c=document.createElement('canvas'),x=c.getContext('2d'),cw=W/2-50;
  const wrap=(t,w)=>{const o=[];let l='';const seg=self.Intl?.Segmenter?[...new Intl.Segmenter('th',{granularity:'word'}).segment(t)].map(s=>s.segment):[...t];for(const s of seg){if(s=='\n'){o.push(l);l='';continue}if(l&&x.measureText(l+s).width>w){o.push(l);l=s.trimStart()}else l+=s}o.push(l);return o};
  x.font='20px Sarabun,Tahoma';const T=L.map(o=>({...o,b:wrap(o.t,cw-24)})),nt=st.note?wrap('ข้อความ: '+st.note,W-60):[],hs=T.map(o=>o.b.length*27+16),half=hs.reduce((a,b)=>a+b,0)/2;let h1=0,h2=0,cut=0;for(;cut<T.length&&h1<half;cut++)h1+=hs[cut];for(let i=cut;i<T.length;i++)h2+=hs[i];
  c.width=W;c.height=70+H+70+Math.max(h1,h2,T.length?0:40)+(nt.length?nt.length*27+24:0)+24;x.fillStyle='#F4F1E8';x.fillRect(0,0,W,c.height);x.fillStyle='#174A3B';x.fillRect(0,0,W,70);x.fillStyle='#FFD54A';x.font='700 32px Sarabun,Tahoma';x.fillText('แผนสัตว์ Animal Tamer',30,47);x.fillStyle='#fff';x.font='20px Sarabun,Tahoma';x.textAlign='right';x.fillText(new Date().toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}),W-30,45);x.textAlign='left';
  x.save();x.translate(0,70);x.beginPath();x.rect(0,0,W,H);x.clip();x.imageSmoothingEnabled=false;x.drawImage(await load('img/map.png'),0,0,W,H);x.imageSmoothingEnabled=true;const k=W/MW*8,X=v=>(v/10-X0)*k,Y=v=>(v/10-Z0)*k,im={};
  await Promise.all(NAMES.filter(n=>st.a[n]||changed(n)).map(async n=>im[n]=await load(`img/${n}.webp`)));
  const tag=(t,a,b,q)=>{x.font='700 15px Sarabun,Tahoma';const w=x.measureText(t).width+12,l=Math.min(W-w,Math.max(0,a-w/2));x.fillStyle=q;x.fillRect(l,b,w,21);x.fillStyle='#fff';x.fillText(t,l+6,b+16)},disc=(n,a,b,r,o=1)=>{x.globalAlpha=o;x.beginPath();x.arc(a,b,r,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=4;x.strokeStyle=color(n);x.stroke();x.drawImage(im[n],a-r+4,b-r+4,2*r-8,2*r-8);x.globalAlpha=1};
  for(const n of NAMES)if(st.a[n]&&!changed(n))disc(n,X(st.a[n].x),Y(st.a[n].z),st.a[n].k=='boss'?24:16,.75);
  for(const n of NAMES)if(changed(n)&&BASE.a[n]&&(!st.a[n]||moved(n))){const b=BASE.a[n],a=st.a[n];x.setLineDash([9,6]);x.strokeStyle='#C2352B';x.lineWidth=4;if(a){x.beginPath();x.moveTo(X(b.x),Y(b.z));x.lineTo(X(a.x),Y(a.z));x.stroke()}x.beginPath();x.arc(X(b.x),Y(b.z),a?9:20,0,7);x.fillStyle='#fffc';x.fill();x.stroke();x.setLineDash([]);if(!a){x.globalAlpha=.45;x.drawImage(im[n],X(b.x)-16,Y(b.z)-16,32,32);x.globalAlpha=1;tag(A[n].l+' ออก',X(b.x),Y(b.z)+22,'#C2352B')}}
  for(const n of NAMES)if(changed(n)&&st.a[n]){const a=st.a[n];disc(n,X(a.x),Y(a.z),26);tag(A[n].l+(BASE.a[n]?'':' ใหม่'),X(a.x),Y(a.z)+28,BASE.a[n]?'#1d2a30':'#2E7D32')}
  x.fillStyle='#fff';x.fillRect(X(0)-34,Y(0)-15,68,30);x.fillStyle='#174A3B';x.font='700 20px Sarabun,Tahoma';x.textAlign='center';x.fillText('HUB',X(0),Y(0)+7);x.textAlign='left';x.restore();
  let y=70+H+42;x.fillStyle='#174A3B';x.font='700 26px Sarabun,Tahoma';x.fillText(T.length?`สิ่งที่แก้ ${T.length} รายการ`:'ยังไม่ได้แก้อะไร',30,y);y+=26;const y0=y;x.font='20px Sarabun,Tahoma';T.forEach((o,i)=>{if(i==cut)y=y0;const l=i<cut?30:W/2+20;x.fillStyle=o.c||'#174A3B';x.fillRect(l,y,6,hs[i]-10);x.fillStyle='#1d2a30';o.b.forEach((t,j)=>x.fillText(t,l+18,y+21+j*27));y+=hs[i]});
  y=y0+Math.max(h1,h2)+24;x.fillStyle='#1d2a30';nt.forEach((t,j)=>x.fillText(t,30,y+j*27));return c};
const shot=async()=>{say('กำลังทำรูป');try{const c=await paint(),b=await new Promise(r=>c.toBlob(r,'image/png')),u=URL.createObjectURL(b),d=$('dg'),f=new File([b],'animal-plan.png',{type:'image/png'}),can=navigator.canShare?.({files:[f]});
  d.innerHTML=`<h2>รูปสรุปแผน</h2><img src="${u}" alt="รูปสรุปแผน"><div class=bt><button data-x>ปิด</button>${self.ClipboardItem?'<button id=ci>คัดลอกรูป</button>':''}${can?'<button id=sh>แชร์รูป</button>':''}<button class=go id=dl>บันทึกรูป</button></div>`;d.showModal();d.scrollTop=0;d.addEventListener('close',()=>URL.revokeObjectURL(u),{once:true});
  $('dl').onclick=()=>{const a=document.createElement('a');a.href=u;a.download='animal-plan.png';a.click()};if($('ci'))$('ci').onclick=async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);say('คัดลอกรูปแล้ว วางในแชทได้เลย')}catch{say('เบราว์เซอร์นี้คัดลอกรูปไม่ได้ ใช้ปุ่มบันทึกรูปแทน')}};if($('sh'))$('sh').onclick=()=>navigator.share({files:[f]}).catch(()=>{})}catch(e){console.error(e);say('ทำรูปไม่สำเร็จ ลองอีกครั้ง')}};
$('shot').onclick=shot;
// ---- start
$('zb').innerHTML='<button data-z="">ทั้งแมพ</button>'+Object.entries(ZN).map(([k,t])=>`<button data-z=${k}>${t}</button>`).join('');$('zb').onclick=e=>{const z=e.target.dataset.z;if(z!=null)fit(z)};
$('fz').innerHTML='<option value="">ทุกโซน</option>'+opts(ZALL);
const openHash=()=>{const m=location.hash.match(/^#p=([\w-]+)$/);if(!m)return false;try{const s=unpack(m[1]);past.push(copy(st));st=s;keep();history.replaceState(null,'',location.pathname+location.search);show('log');say('เปิดแผนจากลิงก์แล้ว');return true}catch{say('ลิงก์แผนไม่ครบ');return false}};
let first=true;try{const s=localStorage.getItem(KEY);if(s){st=unpack(s);first=false}}catch{}
show('one');if(openHash())first=false;addEventListener('hashchange',()=>{if(openHash())draw()});draw();fit();
load('img/map.png').then(i=>{const c=document.createElement('canvas');c.width=X1-X0+1;c.height=Z1-Z0+1;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(i,0,0,c.width,c.height);px=x.getImageData(0,0,c.width,c.height).data;draw()}).catch(()=>{});
new ResizeObserver(()=>{if(innerWidth>1020&&tab=='list')show('one');view()}).observe(mapE);if(first)help();
