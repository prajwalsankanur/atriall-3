const KEY='chittoor1',DAY=864e5,$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const SPECIES=['Neem','Mango','Tamarind','Jamun','Pongamia','Peepal'],today=()=>new Date().toISOString().slice(0,10);
async function hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let db,me,map,q='',fs='',cam;
const gpsText=r=>r.lat==null?'No GPS: '+esc(r.place):'GPS '+r.lat.toFixed(5)+', '+r.lng.toFixed(5);
function stopCam(){if(cam){cam.getTracks().forEach(x=>x.stop());cam=null}}
function openCode(text,src){const m=String(text).match(/CHT-\d+/i);if(!m)return toast('This QR is not a Chittoor tree tag.');const id=m[0].toUpperCase(),t=db.trees.find(x=>x.id==id);if(t&&src)snap(t,src);stopCam();location.hash='tree/'+id}
function snap(t,src){const w=src.videoWidth||src.width,h=src.videoHeight||src.height,c=document.createElement('canvas'),k=Math.min(1,700/w);c.width=w*k;c.height=h*k;c.getContext('2d').drawImage(src,0,0,c.width,c.height);
 const s={at:new Date().toLocaleString(),img:c.toDataURL('image/jpeg',.6),from:src.videoWidth?'Camera':'Uploaded photo'};t.scans=[s,...(t.scans||[])].slice(0,5);log('saved tag photo for '+t.id);save();toast('Tag photo saved');
 if(src.videoWidth){const done=p=>{const i=new Image();i.onload=()=>{const x=db.trees.find(y=>y.id==t.id)?.scans?.find(y=>y.at==s.at);if(!x)return;const o=document.createElement('canvas'),g=o.getContext('2d'),f=Math.max(12,i.width/32);o.width=i.width;o.height=i.height;g.drawImage(i,0,0);g.fillStyle='#000a';g.fillRect(0,o.height-f*4.6,o.width,f*4.6);g.fillStyle='#fff';g.font=f+'px sans-serif';
  if(p)x.gps=p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6);[t.id+' '+t.species,p?'GPS '+x.gps:'GPS not available',p?'Accuracy ±'+Math.round(p.coords.accuracy)+' m':'',x.at].forEach((l,n)=>g.fillText(l,f,o.height-f*(3.4-n*1.05),o.width-2*f));x.img=o.toDataURL('image/jpeg',.7);save();if(location.hash=='#tree/'+t.id)render()};i.src=s.img};
  navigator.geolocation?navigator.geolocation.getCurrentPosition(done,()=>done(),{enableHighAccuracy:true,timeout:15000,maximumAge:0}):done()}}
function decode(src,w,h){if(!window.jsQR){toast('Scanner did not load. Check the internet.');return}const c=document.createElement('canvas'),k=Math.min(1,800/w);c.width=w*k;c.height=h*k;const x=c.getContext('2d');x.drawImage(src,0,0,c.width,c.height);return jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data}
async function startCam(){stopCam();try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});if(!location.hash.startsWith('#scan'))return st.getTracks().forEach(x=>x.stop());cam=st;const v=$('#video');v.srcObject=st;await v.play();(function tick(){if(cam!==st)return;const d=v.videoWidth&&decode(v,v.videoWidth,v.videoHeight);if(d)openCode(d,v);if(cam===st)setTimeout(tick,250)})()}catch{toast('Camera unavailable. Allow access and use HTTPS, or scan a photo.')}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Phone storage is full. This change was not saved.');db=JSON.parse(localStorage.getItem(KEY))}}
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',3000)}
function log(a){db.audit.unshift({at:new Date().toLocaleString(),by:me?me.name:'system',a})}
async function seed(){
 const p=await hash('demo123');
 db={users:['admin','donor','worker','farmer'].map(r=>({email:r+'@demo.in',name:'Demo '+r,role:r,pw:p})),
 clusters:[...Array(20)].map((_,i)=>({name:'Demo Cluster '+(i+1),village:'Demo Village '+(i+1),lat:13.1+(i%5)*.07,lng:78.95+(i/5|0)*.08})),trees:[],audit:[]};
 for(let i=0;i<12;i++){const c=db.clusters[i%6],planted=i<9;
  const t={id:'CHT-'+(1001+i),species:SPECIES[i%6],cluster:c.name,demo:true,worker:'worker@demo.in',farmer:'farmer@demo.in',donor:i<4?'donor@demo.in':'',records:[],maint:[]};
  if(planted){const d=new Date(Date.now()-(i%3?10:60)*DAY).toISOString().slice(0,10);
   t.records.push({type:'Planting',date:d,lat:c.lat+i*.001,lng:c.lng+i*.001,status:i==5?'Attention':i==7?'Dead':'Alive',ok:i!=8,note:'Simulated demo record, no real evidence'})}
  db.trees.push(t)}
 save()}
const verified=t=>t.records.some(r=>r.type=='Planting'&&r.ok);
const last=t=>t.records.filter(r=>r.ok).at(-1);
function status(t){if(!t.records.length)return'Not planted';if(!verified(t))return'Unverified';return last(t).status}
const overdue=t=>verified(t)&&!['Dead','Missing'].includes(status(t))&&Date.now()-new Date(last(t).date)>30*DAY;
const attention=t=>overdue(t)||['Attention','Dead','Missing'].includes(status(t))||t.maint.some(m=>!m.done);
const tags=t=>`<span class="tag ${status(t)}">${status(t)}</span>${overdue(t)?'<span class="tag Overdue">Check overdue</span>':''}${t.demo?'<span class="tag">Demo data</span>':''}`;
const card=t=>`<div class="card"><h3><a href="#tree/${t.id}">${t.id}</a> ${esc(t.species)}</h3><p>${esc(t.cluster)}</p>${tags(t)}${!t.donor&&me?.role=='donor'?`<p><button data-a="sponsor" data-id="${t.id}">Sponsor this tree</button></p>`:''}</div>`;
const list=a=>a.length?`<div class="grid">${a.map(card).join('')}</div>`:'<div class="card">No trees here yet.</div>';
function stats(ts){const v=ts.filter(verified),al=v.filter(t=>['Alive','Attention'].includes(status(t))).length;
 const s=[['Sponsored',ts.filter(t=>t.donor).length],['Planted and verified',v.length],['Awaiting verification',ts.filter(t=>t.records.some(r=>!r.ok)).length],['Need attention',ts.filter(attention).length],['Active clusters',new Set(v.map(t=>t.cluster)).size],['Ground workers',db.users.filter(u=>u.role=='worker').length],['Survival',v.length?Math.round(al/v.length*100)+'%':'No data']];
 const n=['Alive','Attention','Dead','Missing','Unverified','Not planted'].map(k=>[k,ts.filter(t=>status(t)==k).length]);
 return`<div class="grid stats">${s.map(x=>`<div class="card"><b>${x[1]}</b>${x[0]}</div>`).join('')}</div><div class="card"><h3>Tree status</h3>${n.map(([k,c])=>`${k}: ${c}<div class="bar" style="width:${c/(ts.length||1)*100}%"></div>`).join('')}</div><p>${ts.some(t=>t.demo)?'Figures include demo data.':''}</p>`}
const opt=(a,v)=>a.map(x=>`<option ${x==v?'selected':''}>${esc(x)}</option>`).join('');
const evidence=(id,type)=>`<form data-f="record" data-id="${id}" data-type="${type}" class="card"><h3>${type=='Planting'?'Record planting':'Health check'}</h3>
<label>Condition<select name="status">${opt(type=='Planting'?['Alive']:['Alive','Attention','Dead','Missing'])}</select></label>
<label>Date<input type="date" name="date" value="${today()}" max="${today()}" required></label>
<button type="button" data-a="gps">Capture GPS</button><input name="gps" placeholder="GPS not captured" readonly required>
<label>Photo${type=='Check'?' (optional only if missing)':''}<input type="file" name="photo" accept="image/*" capture="environment"></label><textarea name="note" placeholder="Notes"></textarea><button>Send for verification</button></form>`;
function detail(t){if(!t)return'<div class="card">Tree not found on this device.</div>';
 const mine=me?.role=='worker'&&t.worker==me.email,adm=me?.role=='admin',l=last(t);
 return`<h2>${t.id} ${esc(t.species)}</h2>${tags(t)}<div class="grid"><div class="card">Cluster: ${esc(t.cluster)}<br>Village: ${esc(db.clusters.find(c=>c.name==t.cluster)?.village)}<br>Worker: ${esc(t.worker)}<br>Planted: ${t.records.find(r=>r.type=='Planting'&&r.ok)?.date||'Not verified'}<br>GPS: ${verified(t)?l.lat.toFixed(5)+', '+l.lng.toFixed(5):'Not verified'}<br>Next check: ${verified(t)?new Date(+new Date(l.date)+30*DAY).toLocaleDateString():'After planting is verified'}</div><div class="card"><div id="qr"></div><button data-a="dl" data-id="${t.id}">Download QR</button> <button data-a="print">Print tag</button><br><small>QR opens this record on devices that hold this data.</small></div></div>
${t.scans?.length?`<h3>Tag photos from scans</h3><div class="grid">${t.scans.map(s=>`<div class="card"><img class="ph" src="${s.img}" alt="Tag scan of ${t.id}"><br>${s.from}, ${s.at}<br><small>${s.gps?'GPS '+s.gps:'No GPS'}</small><br><a href="${s.img}" download="${t.id}-geotag.jpg">Download photo</a></div>`).join('')}</div>`:''}
<h3>Journey</h3>${t.records.map((r,i)=>`<div class="card"><b>${r.date} ${r.type}</b> <span class="tag">${r.ok?'Verified':'Awaiting verification'}</span><br>${r.status}. ${esc(r.note)}<br><small>${gpsText(r)}${r.height?', height '+esc(r.height)+' cm':''}${r.by?', tagged by '+esc(r.by):''}</small>${r.photo?`<br><img class="ph" src="${r.photo}" alt="Evidence for ${t.id}">`:''}${adm&&!r.ok?`<br><button data-a="verify" data-id="${t.id}" data-i="${i}">Verify</button> <button data-a="reject" data-id="${t.id}" data-i="${i}">Reject</button>`:''}</div>`).join('')||'<div class="card">Sponsored or listed, not yet planted.</div>'}
<h3>Maintenance</h3>${t.maint.map((m,i)=>`<div class="card">${m.date}: ${esc(m.text)} ${m.done?'(done)':me&&me.role!='donor'?`<button data-a="done" data-id="${t.id}" data-i="${i}">Mark done</button>`:''}</div>`).join('')}
${mine&&!t.records.some(r=>!r.ok)?evidence(t.id,verified(t)?'Check':'Planting'):''}
${mine||adm||(me?.role=='farmer'&&t.farmer==me.email)?`<form data-f="maint" data-id="${t.id}" class="card"><input name="text" placeholder="Report damage, water need, or activity done" required><select name="kind"><option value="">Needs action</option><option value="1">Activity completed</option></select><button>Save report</button></form>`:''}
${adm?`<form data-f="assign" data-id="${t.id}" class="card">Assign worker<select name="worker">${opt(db.users.filter(u=>u.role=='worker').map(u=>u.email),t.worker)}</select>Assign farmer<select name="farmer">${opt(db.users.filter(u=>u.role=='farmer').map(u=>u.email),t.farmer)}</select><button>Save</button></form>`:''}
${verified(t)&&t.donor&&(adm||me?.email==t.donor)?`<div class="card cert"><h2>Plantation certificate${t.demo?' (demo, not valid)':''}</h2><p>${esc(db.users.find(u=>u.email==t.donor)?.name)} sponsored ${esc(t.species)} ${t.id}, planting verified on record. Current status: ${status(t)}.</p><button data-a="print">Print or save PDF</button></div>`:''}`}
const views={
more:()=>`<h2>More</h2>${[['check','📋 Check a tree'],['map','🗺️ Plantation map'],['dash','📊 My dashboard'],['reports','📈 Impact reports'],['about','ℹ️ About the project'],['login','👤 Log in or register']].map(([k,n])=>`<a class="card row" href="#${k}">${n}<span>›</span></a>`).join('')}`,
tag:()=>`<h2>Tag a tree</h2><p>Saves on this phone first. It counts as planted only after an admin verifies it.</p><form data-f="tag" class="card"><label>Species<select name="species">${opt(SPECIES)}</select></label><label>Who tagged this tree?<select name="by">${opt(['Farmer','Ground worker','Volunteer'])}</select></label><label>Cluster<select name="cluster">${opt(db.clusters.map(c=>c.name))}</select></label><button type="button" data-a="gps">Capture GPS location</button><input name="gps" placeholder="GPS not captured" readonly><input name="place" placeholder="Or type village and plot (GPS needed to verify)"><label>Planting date<input type="date" name="date" value="${today()}" max="${today()}" required></label><label>Height in cm (optional)<input type="number" name="height" min="1"></label><label>Photo<input type="file" name="photo" accept="image/*" capture="environment" required></label><button>Save and make QR</button></form>`,
check:id=>{const t=db.trees.find(t=>t.id==id);return`<h2>Check a tree</h2><select id="pick"><option value="">Choose a Tree ID</option>${db.trees.map(x=>`<option ${x.id==id?'selected':''}>${x.id}</option>`).join('')}</select><p><a class="btn" href="#scan">Scan its QR instead</a></p>${!t?'':t.records.some(r=>!r.ok)?'<div class="card">This tree already has a record awaiting verification.</div>':verified(t)?evidence(t.id,'Check'):'<div class="card">Planting is not recorded yet. A ground worker records it from the tree page.</div>'}`},
scan:()=>`<h2>Scan a tree tag</h2><video id="video" playsinline muted style="width:100%;max-height:60vh;background:#000;border-radius:14px"></video><button data-a="cam">Start camera</button><label class="card" style="display:block">Or scan from a photo<input type="file" id="qrfile" accept="image/*"></label>`,
home:()=>{const v=db.trees.filter(verified),al=v.filter(t=>['Alive','Attention'].includes(status(t))).length,pc=v.length?Math.round(al/v.length*100):0;
return`<section class="hero"><h1>One Tree. One Future. One Greener World.</h1><p>Plant a tree, track its journey, and create a measurable impact on our planet.</p><p><a class="btn light" href="#explore">Sponsor a tree</a> <a class="btn glass" href="#scan">Scan a tree tag</a></p></section>
<form data-f="find" class="find"><input name="code" placeholder="Track a tree, e.g. CHT-1001" aria-label="Tree ID" required><button>Track</button></form>
<div class="quick">${[['tag','🌱','Tag'],['check','📋','Check'],['map','🗺️','Map'],['reports','📈','Impact']].map(([k,i,n])=>`<a href="#${k}"><span>${i}</span>${n}</a>`).join('')}</div>
<div class="impact"><div class="ring" style="--p:${pc}"><b>${v.length?pc+'%':'–'}</b></div><div><h2>Survival of verified trees</h2><p><b data-n="${v.length}">0</b> verified, <b data-n="${al}">0</b> alive, <b data-n="${db.trees.filter(attention).length}">0</b> need attention</p><small>${db.trees.some(t=>t.demo)?'Includes demo data':'From records on this device'}</small></div></div>
<h2>Trees to follow</h2><div class="rail">${db.trees.slice(-8).reverse().map(t=>`<a class="card" href="#tree/${t.id}"><span class="leaf">🌳</span><h3>${esc(t.species)}</h3>${t.id}<br>${tags(t)}</a>`).join('')}</div>
<h2>Choose a species</h2><div class="chips">${SPECIES.map(x=>`<button data-a="sp" data-id="${x}">${x}</button>`).join('')}</div>
<h2>How a tree is proven alive</h2>${[['Sponsor','Pick a listed tree and get its Tree ID.'],['Plant','A ground worker records GPS, date and a photo.'],['Verify','An admin approves the evidence before it counts.'],['Follow up','A new check is due every 30 days.']].map(([a,b],i)=>`<details name="how" class="card" ${i?'':'open'}><summary>${i+1}. ${a}</summary><p>${b}</p></details>`).join('')}`},
about:()=>`<h2>About Project Chittoor</h2><div class="card">A rural plantation effort working across about 20 clusters, with around 50 ground workers and 250 families. These figures describe the project brief, not the demo records in this app.</div><div class="card">Sponsor, plant, verify, then check every 30 days.</div>`,
explore:()=>`<h2>Explore and sponsor trees</h2><input id="q" placeholder="Search ID, species, cluster" value="${esc(q)}"><select id="fs"><option value="">All statuses</option>${opt(['Alive','Attention','Dead','Missing','Unverified','Not planted'],fs)}</select>${me?'':'<p><a href="#login">Log in as a donor to sponsor.</a></p>'}<div id="res">${results()}</div>`,
map:()=>`<h2>Plantation map</h2><p>Circles are approximate demo cluster areas. Only verified trees have markers.</p><div id="map"></div>`,
dash:()=>{if(!me)return views.login();const r=me.role,ts=db.trees.filter(t=>r=='admin'||t[r]==me.email);
 let h=`<h2>${r[0].toUpperCase()+r.slice(1)} dashboard</h2>${stats(ts)}`;
 if(r=='donor')h+='<a class="btn" href="#explore">Sponsor another tree</a><h3>Your trees</h3>';
 if(r=='admin')h+=`<form data-f="tree" class="card"><h3>List a new tree</h3><select name="species">${opt(SPECIES)}</select><select name="cluster">${opt(db.clusters.map(c=>c.name))}</select><button>Add tree</button></form><form data-f="cluster" class="card"><h3>Add cluster</h3><input name="name" placeholder="Cluster name" required><input name="village" placeholder="Village" required><input name="lat" type="number" step="any" placeholder="Latitude" required><input name="lng" type="number" step="any" placeholder="Longitude" required><button>Add cluster</button></form><div class="card"><h3>Users and workers</h3>${db.users.map(u=>`${esc(u.name)}, ${esc(u.email)}<select data-role="${esc(u.email)}" ${u.email==me.email?'disabled':''}>${opt(['admin','donor','worker','farmer'],u.role)}</select>`).join('')}</div><p><button data-a="wipe">Remove demo trees</button></p>`;
 h+=list([...ts].sort((a,b)=>b.records.some(x=>!x.ok)-a.records.some(x=>!x.ok)||attention(b)-attention(a)));return h},
reports:()=>`<h2>Impact reports</h2>${stats(db.trees)}<button data-a="csv">Download CSV</button> <button data-a="print">Print report</button>${me?.role=='admin'?`<h3>Audit history</h3><div class="card">${db.audit.map(a=>`<p>${a.at}: ${esc(a.by)} ${esc(a.a)}</p>`).join('')||'No actions yet.'}</div>`:''}`,
login:()=>`<h2>Log in</h2><div class="card">Demo accounts: admin@demo.in, donor@demo.in, worker@demo.in, farmer@demo.in. Password: demo123</div><form data-f="login" class="card"><input name="email" type="email" placeholder="Email" required><input name="pw" type="password" placeholder="Password" required><button>Log in</button></form><form data-f="register" class="card"><h3>Register</h3><input name="name" placeholder="Name" required><input name="email" type="email" placeholder="Email" required><input name="pw" type="password" minlength="6" placeholder="Password (6+ characters)" required><select name="role">${opt(['donor','farmer','worker'])}</select><button>Create account</button></form>`};
function results(){return list(db.trees.filter(t=>(t.id+t.species+t.cluster).toLowerCase().includes(q.toLowerCase())&&(!fs||status(t)==fs)))}
function render(){const [v,id]=(location.hash.slice(1)||'home').split('/');
 stopCam();if(map){map.remove();map=null}
 $('#app').innerHTML=v=='tree'?detail(db.trees.find(t=>t.id==id)):(views[v]||views.home)(id);
 $('#who').innerHTML=me?`${esc(me.name)} <a href="#home" data-a="logout">Log out</a>`:'<a href="#login">Log in</a>';
 const tab=['home','explore','scan','tag'];
 $('#nav').innerHTML=[['home','🏠','Home'],['explore','🌳','Trees'],['scan','📷','Scan'],['tag','🌱','Tag'],['more','☰','More'],['check','📋','Check'],['map','🗺️','Map'],['dash','📊','Dashboard'],['reports','📈','Reports'],['about','ℹ️','About']].map(([k,i,n])=>`<a href="#${k}" class="${k} ${tab.includes(k)||k=='more'?'':'wide'} ${k==v||(k=='more'&&!tab.includes(v))?'on':''}"><span>${i}</span>${n}</a>`).join('');
 document.querySelectorAll('[data-n]').forEach(el=>{const n=+el.dataset.n,t0=performance.now(),step=t=>{const k=Math.min(1,(t-t0)/800);el.textContent=Math.round(n*k);if(k<1)requestAnimationFrame(step)};matchMedia('(prefers-reduced-motion:reduce)').matches?el.textContent=n:requestAnimationFrame(step)});
 if($('#qr')&&window.QRCode)new QRCode($('#qr'),{text:location.href.split('#')[0]+'#tree/'+id,width:128,height:128});
 if(v=='map'){if(!window.L)return toast('Map needs internet.');map=L.map('map').setView([13.24,79.07],10);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
  db.clusters.forEach(c=>{const n=db.trees.filter(t=>t.cluster==c.name);L.circle([c.lat,c.lng],{radius:2500,color:'#1f4d36'}).bindTooltip(`${esc(c.name)}: ${n.filter(verified).length}/${n.length} verified`).addTo(map)});
  db.trees.filter(verified).forEach(t=>{const r=last(t),s=status(t);L.circleMarker([r.lat,r.lng],{radius:9,fillOpacity:1,color:s=='Alive'?'green':s=='Attention'?'orange':'red'}).on('click',()=>location.hash='tree/'+t.id).addTo(map)})}}
const photo=f=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,700/i.width);c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.6))};i.onerror=rej;i.src=URL.createObjectURL(f)});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f)),k=f.dataset.f,t=db.trees.find(x=>x.id==f.dataset.id);
 if(k=='login'){const u=db.users.find(u=>u.email==d.email.toLowerCase()),h=await hash(d.pw);if(!u||u.pw!=h)return toast('Email or password is wrong.');me=u;sessionStorage.u=u.email;location.hash='dash'}
 if(k=='register'){const email=d.email.toLowerCase();if(db.users.some(u=>u.email==email))return toast('That email is already registered.');me={...d,email,pw:await hash(d.pw)};db.users.push(me);sessionStorage.u=email;log('registered');location.hash='dash'}
 if(k=='record'){const [lat,lng]=d.gps.split(',').map(Number),has=d.photo&&d.photo.size;if(!has&&d.status!='Missing')return toast('Add a photo of the tree.');
  let img='';try{if(has)img=await photo(d.photo)}catch{return toast('That photo could not be read. Try a JPG.')}
  t.records.push({type:f.dataset.type,date:d.date,lat,lng,status:d.status,note:d.note,photo:img,ok:false});log('submitted evidence for '+t.id)}
 if(k=='find'){const c=d.code.trim().toUpperCase(),x=db.trees.find(t=>t.id==c||t.id=='CHT-'+c);if(!x)return toast('No tree with that ID on this device.');location.hash='tree/'+x.id;return}
 if(k=='tag'){if(!d.gps&&!d.place.trim())return toast('Capture GPS or type the location.');let img;try{img=await photo(d.photo)}catch{return toast('That photo could not be read. Try a JPG.')}
  const [lat,lng]=d.gps?d.gps.split(',').map(Number):[null,null],id='CHT-'+(Math.max(1000,...db.trees.map(x=>+x.id.slice(4)))+1);
  db.trees.push({id,species:d.species,cluster:d.cluster,donor:'',worker:'worker@demo.in',farmer:'farmer@demo.in',maint:[],records:[{type:'Planting',date:d.date,lat,lng,place:d.place,by:d.by,height:d.height,status:'Alive',note:d.place,photo:img,ok:false}]});log('tagged '+id);save();location.hash='tree/'+id;return}
 if(k=='maint'){t.maint.push({date:today(),text:d.text,done:!!d.kind});log('report on '+t.id)}
 if(k=='assign'){Object.assign(t,d);log('assigned '+t.id)}
 if(k=='tree'){const n=Math.max(1000,...db.trees.map(x=>+x.id.slice(4)))+1;db.trees.push({...d,id:'CHT-'+n,donor:'',worker:'worker@demo.in',farmer:'farmer@demo.in',records:[],maint:[]});log('listed CHT-'+n)}
 if(k=='cluster'){if(db.clusters.some(c=>c.name==d.name))return toast('Cluster already exists.');db.clusters.push({...d,lat:+d.lat,lng:+d.lng});log('added cluster '+d.name)}
 save();render();toast('Saved')});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,t=db.trees.find(x=>x.id==b.dataset.id),i=+b.dataset.i;
 if(a=='print')return print();
 if(a=='cam')return startCam();
 if(a=='sp'){q=b.dataset.id;fs='';location.hash='explore';return}
 if(a=='dl'){const c=$('#qr canvas');if(!c)return toast('QR did not load. Check the internet.');const o=document.createElement('canvas');o.width=o.height=160;const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,160,160);x.drawImage(c,16,16);const l=document.createElement('a');l.href=o.toDataURL();l.download=t.id+'.png';return l.click()}
 if(a=='gps'){if(!navigator.geolocation)return toast('This device has no GPS support.');const inp=b.form.gps;return navigator.geolocation.getCurrentPosition(p=>inp.value=p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6),()=>toast('Allow location access, and open the site over HTTPS.'),{enableHighAccuracy:true,timeout:15000})}
 if(a=='csv'){const x=['ID,Species,Cluster,Status,Sponsored,Demo',...db.trees.map(t=>[t.id,t.species,'"'+t.cluster.replace(/"/g,'""').replace(/^[=+@-]/,"'$&")+'"',status(t),!!t.donor,!!t.demo])].join('\n');const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([x],{type:'text/csv'}));l.download='chittoor-trees.csv';return l.click()}
 if(a=='logout'){me=null;sessionStorage.removeItem('u')}
 if(a=='sponsor'){t.donor=me.email;log('sponsored '+t.id);toast('Sponsored. Your Tree ID is '+t.id)}
 if(a=='verify'){if(t.records[i].lat==null)return toast('No GPS on this record. Reject it and capture GPS again.');t.records[i].ok=true;log('verified record on '+t.id)}
 if(a=='reject'){t.records.splice(i,1);log('rejected record on '+t.id)}
 if(a=='done'){t.maint[i].done=true;log('closed report on '+t.id)}
 if(a=='wipe'){if(!confirm('Remove all demo trees?'))return;db.trees=db.trees.filter(t=>!t.demo);log('removed demo trees')}
 save();setTimeout(render)});
document.addEventListener('input',e=>{if(e.target.id=='q')q=e.target.value;else if(e.target.id=='fs')fs=e.target.value;else return;$('#res').innerHTML=results()});
document.addEventListener('change',e=>{if(e.target.id=='pick'){location.hash='check/'+e.target.value;return}
 if(e.target.id=='qrfile'&&e.target.files[0]){const i=new Image();i.onload=()=>{const d=decode(i,i.width,i.height);d?openCode(d,i):toast('No QR found. Take a closer, sharper photo.')};i.src=URL.createObjectURL(e.target.files[0]);return}
 const m=e.target.dataset.role;if(m){db.users.find(u=>u.email==m).role=e.target.value;log('changed role of '+m);save();toast('Role saved')}});
addEventListener('hashchange',render);
(async()=>{try{db=JSON.parse(localStorage.getItem(KEY))}catch{}if(!db)await seed();me=db.users.find(u=>u.email==sessionStorage.u);render()})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
