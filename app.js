firebase.initializeApp(CONFIG);
const A=firebase.auth(),R=p=>firebase.database().ref('smartexam/'+p),$=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const val=async p=>(await R(p).get()).val();
const link=new URLSearchParams(location.search).get('c');
let U,me,draft=[];
function show(h){app.innerHTML=h;scrollTo(0,0)}
const btn=(t,f)=>{const id='b'+Math.random().toString(36).slice(2);setTimeout(()=>{const e=$('#'+id);if(e)e.onclick=()=>Promise.resolve(f()).catch(x=>alert('تعذر التنفيذ: '+x.message))});return `<button id="${id}">${t}</button>`};
A.onAuthStateChanged(async u=>{U=u;if(!u)return show('<h1>اختباراتي</h1>'+btn('الدخول بحساب Google',()=>A.signInWithPopup(new firebase.auth.GoogleAuthProvider())));me=await val('users/'+U.uid)||{};me.role?home():pick()});
function pick(){show('<h2>من أنت؟</h2>'+btn('معلم',()=>role('t'))+' '+btn('طالب',()=>role('s')))}
async function role(r){me.role=r;await R('users/'+U.uid+'/role').set(r);home()}
function home(){document.body.className=me.role=='s'?'student':'';me.role=='t'?teacher():student()}
const out=()=>btn('خروج',()=>A.signOut());

function teacher(){const c=Object.entries(me.classes||{});
show('<h1>صفوفي</h1>'+c.map(([k,n])=>`<section><h3>${esc(n)}، الرمز ${k}</h3>${btn('اختبار جديد',()=>editor(k))} ${btn('النتائج',()=>report(k))}</section>`).join('')+'<section><input id="cn" placeholder="اسم صف جديد">'+btn('أنشئ الصف',async()=>{const n=$('#cn').value.trim();if(!n)return;const k=Math.random().toString(36).slice(2,8).toUpperCase();await R('classes/'+k).set({owner:U.uid,name:n,teacher:U.displayName});await R(`users/${U.uid}/classes/${k}`).set(n);me.classes={...me.classes,[k]:n};teacher()})+'</section>'+out())}

const PROMPT=`رتّب الأسئلة التالية كنص عادي دون تغيير محتواها: كل سؤال يبدأ برقمه ونقطة، كل خيار في سطر يبدأ بـ a) b) c) d)، وضع * قبل الخيار الصحيح. ضع النص المقروء والتعليمات قبل أسئلتها:\n`;
async function pdfText(f){pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const d=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;let out='';
for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i),w=p.view[2],it=(await p.getTextContent()).items;
for(const left of[true,false]){const rows={};for(const x of it)if((x.transform[4]<w/2-5)==left){const y=Math.round(x.transform[5]/4);(rows[y]=rows[y]||[]).push(x)}
out+=Object.keys(rows).sort((a,b)=>b-a).map(y=>rows[y].sort((a,b)=>a.transform[4]-b.transform[4]).map(x=>x.str).join('')).join('\n')+'\n'}}return out}
function parse(text){const qs=[];let q,intro=[];
for(let l of text.split('\n')){l=l.trim();if(!l)continue;let m;
if(m=l.match(/^(\d{1,3})\s*[.\-)](?!\d)\s*(.*)/)){q={text:m[2],opts:[],ans:'',intro:intro.join('\n')};intro=[];qs.push(q)}
else if(q&&/^\*?\s*[a-dA-Dأ-د]\s*[.\-)]\s/.test(l)){for(const o of l.split(/\s+(?=\*?[a-dA-D]\s*[.\-)]\s)/)){const x=o.match(/^(\*)?\s*[a-dA-Dأ-د]\s*[.\-)]\s*(.*)/);if(x){if(x[1])q.ans=q.opts.length;q.opts.push(x[2])}else q.opts.push(o)}}
else if(/^([IVX]+\s*[.\-:–]|[*\-]?\s*(Read|Answer|Choose|Find|Rewrite|Complete|Correct|Write|Translat))/i.test(l)){q=null;intro.push(l)}
else if(q&&!q.opts.length&&!intro.length)q.text+=' '+l;else{q=null;intro.push(l)}}
return qs}
function editor(k){show('<h2>اختبار جديد</h2><section><input id="tt" placeholder="عنوان الاختبار"><input type="file" id="f" accept=".pdf,.txt"><textarea id="tx" rows="10" dir="auto" placeholder="أو الصق الأسئلة هنا"></textarea>'+btn('اقرأ الأسئلة',()=>{draft=parse($('#tx').value);preview(k)})+' '+btn('انسخ تعليمات التحويل',()=>navigator.clipboard.writeText(PROMPT+$('#tx').value).then(()=>alert('نُسخت')))+'</section><div id="pv"></div>'+btn('رجوع',teacher));
$('#f').onchange=async e=>{const f=e.target.files[0];$('#tx').value=/pdf$/i.test(f.name)?await pdfText(f):await f.text()}}
function preview(k){$('#pv').innerHTML=`<section><h3>المعاينة: ${draft.length} سؤالاً</h3>`+draft.map((q,i)=>`<div class="q"><textarea dir="auto" data-i="${i}" data-k="intro" placeholder="نص أو تعليمات قبل السؤال">${esc(q.intro)}</textarea><textarea dir="auto" data-i="${i}" data-k="text">${esc(q.text)}</textarea>`+(q.opts.length?q.opts.map((o,j)=>`<label dir="auto"><input type="radio" name="r${i}" data-i="${i}" value="${j}" ${q.ans===j?'checked':''}> ${esc(o)}</label>`).join(''):`<input data-i="${i}" data-k="ans" dir="auto" placeholder="الإجابة المقبولة (افصل بـ /)، أو اتركه فارغاً ليكون مقالياً" value="${esc(q.ans)}">`)+'</div>').join('')+'<label>مدة الاختبار بالدقائق (0 دون وقت)<input type="number" id="mn" value="30"></label><label>موعد الإغلاق<input type="datetime-local" id="cl"></label><label>عدد المحاولات (1-5)<input type="number" id="tr" value="3" min="1" max="5"></label>'+btn('انشر الاختبار',async()=>{const close=new Date($('#cl').value).getTime();if(!draft.length||!close)return alert('حدد موعد الإغلاق');if(draft.some(q=>q.opts.length&&q.ans===''))return alert('حدد الإجابة الصحيحة لكل سؤال اختيار');
await R('tests/'+k).push({title:$('#tt').value||'اختبار',qs:draft,min:+$('#mn').value,close,tries:Math.min(5,Math.max(1,+$('#tr').value))});const url=location.origin+location.pathname+'?c='+k;show(`<h2>نُشر الاختبار</h2><section dir="ltr">${url}</section>`+btn('شارك الرابط',()=>navigator.share?navigator.share({url}):navigator.clipboard.writeText(url))+btn('رجوع',teacher))})+'</section>';
$('#pv').oninput=e=>{const d=e.target.dataset;if(d.i==null)return;e.target.type=='radio'?draft[d.i].ans=+e.target.value:draft[d.i][d.k]=e.target.value}}
async function report(k){const T=await val('tests/'+k)||{},S=await val('results/'+k)||{},E=await val('essays/'+k)||{};
show('<h2>النتائج</h2>'+Object.entries(T).map(([t,x])=>`<section><h3>${esc(x.title)}</h3>`+Object.entries(S[t]||{}).map(([u,a])=>{const l=Object.values(a),b=l.reduce((m,v)=>v.score>m.score?v:m);const es=Object.entries(E[t]?.[u]||{});return `<div class="q">${esc(b.name)}: ${b.score} من ${b.of}، المحاولات ${l.length}${es.length?'<details><summary>الإجابات المقالية</summary>'+es.map(([i,v])=>`<p dir="auto">${esc(x.qs[i.slice(1)].text)}\n${esc(v)}</p>`).join('')+'</details>':''}</div>`}).join('')+'</section>').join('')+btn('رجوع',teacher))}

async function student(){const k=link||me.cls;if(link&&link!=me.cls){me.cls=link;await R(`users/${U.uid}/cls`).set(link)}
const C=k&&await val('classes/'+k);if(!C)return show('<h2>أدخل رمز الصف</h2><input id="c">'+btn('انضم',async()=>{const c=$('#c').value.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(c)||!await val('classes/'+c))return alert('الرمز غير صحيح');me.cls=c;await R(`users/${U.uid}/cls`).set(c);student()})+out());
const T=await val('tests/'+k)||{},S=await val('results/'+k)||{},all={},week={};
for(const t in S)for(const u in S[t]){const l=Object.values(S[t][u]),best=x=>x.length?Math.max(...x.map(v=>v.score)):0;all[u]=all[u]||{n:l[0].name,p:0,s:0};all[u].p+=best(l);all[u].s+=Math.min(...l.map(v=>v.secs));const w=l.filter(v=>v.at>Date.now()-6048e5);if(w.length){week[u]=week[u]||{n:l[0].name,p:0,s:0};week[u].p+=best(w);week[u].s+=Math.min(...w.map(v=>v.secs))}}
const rank=o=>Object.values(o).sort((a,b)=>b.p-a.p||a.s-b.s).map((x,i)=>`<div>${['🥇','🥈','🥉'][i]||i+1} ${esc(x.n)}: ${x.p}</div>`).join('')||'كن أول المتنافسين';
show(`<h1>${esc(C.name)}</h1>`+Object.entries(T).reverse().map(([t,x])=>{const l=Object.values(S[t]?.[U.uid]||{}),open=Date.now()<x.close;return `<section><h3>${l.length?'':'🔔 جديد: '}${esc(x.title)}</h3>${l.length?'<div>محاولاتك: '+l.map(v=>v.score+'/'+v.of).join('، ')+'</div>':''}${open&&l.length<x.tries?btn('ابدأ',()=>take(k,t,x,l.length+1)):''}${!open?btn('الإجابات الصحيحة',()=>answers(x)):''}</section>`}).join('')+`<section><h3>ترتيب الأسبوع</h3>${rank(week)}</section><section><h3>الترتيب العام</h3>${rank(all)}</section>`+out())}
function answers(x){show('<h2>الإجابات</h2><section>'+x.qs.map((q,i)=>`<div class="q" dir="auto">${i+1}. ${esc(q.text)}\n✔ ${esc(q.opts.length?q.opts[q.ans]:q.ans||'يصححه المعلم')}</div>`).join('')+'</section>'+btn('رجوع',student))}
const norm=s=>String(s).toLowerCase().replace(/[.!?,]/g,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
function take(k,t,x,n){const start=Date.now(),got={};let done=false,timer;
const send=async()=>{if(done)return;done=true;clearInterval(timer);try{let s=0,of=0;const es={};x.qs.forEach((q,i)=>{const a=got[i]??'';if(q.opts.length){of++;if(a!==''&&+a===q.ans)s++}else if(q.ans){of++;if(q.ans.split('/').some(v=>norm(v)==norm(a)))s++}else es['q'+i]=a});
if(Object.keys(es).length&&n==1)await R(`essays/${k}/${t}/${U.uid}`).set(es);await R(`results/${k}/${t}/${U.uid}/a${n}`).set({name:U.displayName,score:s,of,secs:Math.round((Date.now()-start)/1000),at:Date.now()});alert(`🌟 نتيجتك ${s} من ${of}`);student()}catch(e){done=false;alert('لم تُرسل الإجابات، أعد المحاولة: '+e.message)}};
show(`<h2>${esc(x.title)}</h2><h3 id="tm"></h3><section>`+x.qs.map((q,i)=>{const essay=!q.opts.length&&!q.ans;return (q.intro?`<div dir="auto"><b>${esc(q.intro)}</b></div>`:'')+`<div class="q"><div dir="auto">${i+1}. ${esc(q.text)}</div>`+(q.opts.length?q.opts.map((o,j)=>[Math.random(),`<label dir="auto"><input type="radio" name="s${i}" data-i="${i}" value="${j}"> ${esc(o)}</label>`]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]).join(''):essay&&n>1?'<small>المقالي يُجاب في المحاولة الأولى فقط</small>':`<textarea dir="auto" data-i="${i}"></textarea>`)+'</div>'}).join('')+'</section>'+btn('سلّم الإجابات',send));
app.oninput=e=>{if(e.target.dataset.i!=null)got[e.target.dataset.i]=e.target.value};
if(x.min)timer=setInterval(()=>{if(!$('#tm'))return clearInterval(timer);const r=Math.max(0,x.min*60-Math.floor((Date.now()-start)/1000));$('#tm').textContent='⏱ '+Math.floor(r/60)+':'+String(r%60).padStart(2,'0');if(!r)send()},1000)}
