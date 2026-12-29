firebase.initializeApp(CONFIG);
const A=firebase.auth(),R=p=>firebase.database().ref('smartexam/'+p),$=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const val=async p=>(await R(p).get()).val();
const link=new URLSearchParams(location.search).get('c');
let U,me,draft=[];
function show(h){app.innerHTML=h;scrollTo(0,0)}
const btn=(t,f)=>{const id='b'+Math.random().toString(36).slice(2);setTimeout(()=>{const e=$('#'+id);if(e)e.onclick=()=>Promise.resolve(f()).catch(x=>alert('تعذر التنفيذ: '+x.message))});return `<button id="${id}">${t}</button>`};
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

let ADM=false;const DAY2=1728e5;
const fix=x=>({...x,qs:(x.qs||[]).map(q=>({...q,opts:q.opts||[],ans:q.ans??'',intro:q.intro||''}))});
const out=()=>btn('خروج',()=>A.signOut());
A.onAuthStateChanged(async u=>{U=u;document.body.className='';if(!u)return show('<h1>اختباراتي</h1><section>'+btn('الدخول بحساب Google',()=>A.signInWithPopup(new firebase.auth.GoogleAuthProvider()))+'</section><section><h3>دخول المهندس</h3><input id="un" placeholder="اسم المستخدم" dir="ltr"><input id="pw" type="password" placeholder="كلمة السر" dir="ltr">'+btn('دخول',()=>A.signInWithEmailAndPassword($('#un').value.trim()+'@exam.app',$('#pw').value))+'</section>');
try{ADM=!!await val('admins/'+U.uid)}catch(e){ADM=false}me=await val('users/'+U.uid)||{};if(ADM)me.role='t';me.role?home():show('<h2>من أنت؟</h2>'+btn('معلم',()=>role('t'))+' '+btn('طالب',()=>role('s')))});
async function role(r){me.role=r;await R('users/'+U.uid+'/role').set(r);home()}
function home(){document.body.className=me.role=='s'?'student':ADM?'admin':'';return me.role=='t'?teacher():student()}
async function teacher(){const all=ADM?await val('classes')||{}:null,list=ADM?Object.entries(all).map(([k,c])=>[k,c.name+' · '+(c.teacher||'المهندس')]):Object.entries(me.classes||{});let h=`<h1>${ADM?'لوحة المهندس':'اختباراتي'}</h1>`;
for(const[k,n]of list){const T=await val('tests/'+k)||{};h+=`<section><h3>${esc(n)} · ${k}</h3>${btn('＋ اختبار جديد',()=>editor(k))} ${btn('التقرير',()=>report(k))}`+Object.entries(T).reverse().map(([t,x])=>{x=fix(x);return `<div class="q"><b>${esc(x.title)}</b><br>${btn('معاينة',()=>take(k,t,x,0))} ${btn('تعديل',()=>editor(k,t,x))} ${btn('نسخ',()=>editor(k,null,{...x,title:x.title+' (نسخة)'}))} ${btn('إعادة إرسال',()=>share(k))} ${btn(x.show?'إخفاء الحل':'إظهار الحل',async()=>{await R(`tests/${k}/${t}/show`).set(!x.show);teacher()})}</div>`}).join('')+'</section>'}
show(h+'<section><input id="cn" placeholder="اسم صف جديد">'+btn('أنشئ الصف',async()=>{const n=$('#cn').value.trim();if(!n)return;const k=Math.random().toString(36).slice(2,8).toUpperCase();await R('classes/'+k).set({owner:U.uid,name:n,teacher:U.displayName||'المهندس'});await R(`users/${U.uid}/classes/${k}`).set(n);me.classes={...me.classes,[k]:n};teacher()})+'</section>'+out())}
function share(k){const url=location.origin+location.pathname+'?c='+k;show(`<h2>شارك الرابط</h2><section dir="ltr">${url}</section>`+btn('مشاركة',()=>navigator.share?navigator.share({url}):navigator.clipboard.writeText(url))+btn('رجوع',teacher))}
function editor(k,id,x){const d=x?JSON.parse(JSON.stringify(x)):{title:'',min:30,qs:[]};
const toQ=q=>({...q,o:q.opts.map((o,j)=>(q.ans===j?'*':'')+o).join('\n'),a:q.opts.length?'':q.ans});d.qs=d.qs.map(toQ);
const build=()=>({title:d.title||'اختبار',min:+d.min||0,show:!!d.show,qs:d.qs.map(q=>{const l=q.o.split('\n').map(v=>v.trim()).filter(Boolean),c=l.findIndex(v=>v[0]=='*');return{intro:q.intro||'',text:q.text,opts:l.map(v=>v.replace(/^\*\s*/,'')),ans:l.length?(c<0?'':c):q.a||''}})});
const area=(i,key,v,p)=>`<textarea dir="auto" data-i="${i}" data-k="${key}" placeholder="${p}">${esc(v)}</textarea>`;
function draw(){show(`<h2>${id?'تعديل الاختبار':'اختبار جديد'}</h2><section><input data-k="title" value="${esc(d.title)}" placeholder="عنوان الاختبار"><label>المدة بالدقائق (0 دون وقت)<input type="number" data-k="min" value="${d.min}"></label><input type="file" id="f" accept=".pdf,.txt"><textarea id="tx" rows="5" dir="auto" placeholder="أو الصق الأسئلة هنا"></textarea>${btn('اقرأ الأسئلة',()=>{d.qs.push(...parse($('#tx').value).map(toQ));draw()})} ${btn('انسخ تعليمات التحويل',()=>navigator.clipboard.writeText(PROMPT+$('#tx').value))}</section>`+d.qs.map((q,i)=>`<section><b>السؤال ${i+1}</b>${area(i,'intro',q.intro||'','نص أو تعليمات')}${area(i,'text',q.text,'السؤال')}${area(i,'o',q.o,'الخيارات: سطر لكل خيار و * قبل الصحيح')}<input dir="auto" data-i="${i}" data-k="a" value="${esc(q.a||'')}" placeholder="دون خيارات: الإجابة المقبولة، أو فارغ للمقالي">${btn('حذف السؤال',()=>{d.qs.splice(i,1);draw()})}</section>`).join('')+btn('＋ سؤال',()=>{d.qs.push({text:'',o:'',a:''});draw()})+' '+btn('معاينة كطالب',()=>take(k,null,build(),0,draw))+' '+btn('مراجعة وإرسال',async()=>{const v=build();if(!v.qs.length||v.qs.some(q=>q.opts.length&&q.ans===''))return alert('أضف أسئلة وضع * قبل كل إجابة صحيحة');if(!confirm(`إرسال ${v.qs.length} سؤالاً؟`))return;await(id?R(`tests/${k}/${id}`).set(v):R('tests/'+k).push(v));share(k)})+btn('رجوع',teacher));
$('#f').onchange=async e=>{const f=e.target.files[0];$('#tx').value=/pdf$/i.test(f.name)?await pdfText(f):await f.text()};
app.oninput=e=>{const s=e.target.dataset;if(!s.k)return;(s.i==null?d:d.qs[s.i])[s.k]=e.target.value}}draw()}
function sheet(sub,show_,back){show('<h2>معاينة التقديم</h2><section>'+(sub.items||[]).map((v,i)=>`<div class="q" dir="auto">${v.ok==null?'📝':v.ok?'✔':'✘'} ${i+1}. ${esc(v.q)}\nالإجابة: ${esc(v.a||'—')}${show_&&v.c?'\nالصحيح: '+esc(v.c):''}</div>`).join('')+'</section>'+btn('رجوع',back))}
async function report(k){const T=await val('tests/'+k)||{},S=await val('results/'+k)||{},B=await val('subs/'+k)||{};
show('<h2>التقرير</h2>'+Object.entries(T).map(([t,x])=>{const st=Object.entries(S[t]||{}),bad={};let p=0;for(const u in B[t]||{})for(const s of Object.values(B[t][u]))(s.items||[]).forEach((v,i)=>{if(v.ok===false)bad[i+1]=(bad[i+1]||0)+1});
const rows=st.map(([u,a])=>{const l=Object.values(a),b=Math.max(...l.map(v=>v.score));p+=l[0].of?b/l[0].of:0;return `<div class="q">${esc(l[0].name)}: ${b} من ${l[0].of} · محاولات ${l.length} `+Object.values(B[t]?.[u]||{}).map((s,i)=>btn('تقديم '+(i+1),()=>sheet(s,true,()=>report(k)))).join(' ')+'</div>'}).join('');
const hard=Object.entries(bad).sort((a,b)=>b[1]-a[1]).slice(0,3).map(v=>`سؤال ${v[0]} (${v[1]} خطأ)`).join('، ');
return `<section><h3>${esc(x.title)}</h3>مقدّمون: ${st.length} · المتوسط: ${st.length?Math.round(p/st.length*100):0}%${hard?'<br>الأصعب: '+hard:''}${rows}</section>`}).join('')+btn('رجوع',teacher))}
async function student(){const k=link||me.cls;if(link&&link!=me.cls){me.cls=link;await R(`users/${U.uid}/cls`).set(link)}
const C=k&&await val('classes/'+k);if(!C)return show('<h2>أدخل رمز الصف</h2><input id="c">'+btn('انضم',async()=>{const c=$('#c').value.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(c)||!await val('classes/'+c))return alert('الرمز غير صحيح');me.cls=c;await R(`users/${U.uid}/cls`).set(c);student()})+out());
const T=await val('tests/'+k)||{},S=await val('results/'+k)||{},all={},week={};let done=0,up=false,h='';
const add=(o,u,l)=>{if(!l.length)return;o[u]=o[u]||{n:l[0].name,p:0,s:0};o[u].p+=Math.max(...l.map(v=>v.score));o[u].s+=Math.min(...l.map(v=>v.secs))};
for(const t in S)for(const u in S[t]){const l=Object.values(S[t][u]);add(all,u,l);add(week,u,l.filter(v=>v.at>Date.now()-6048e5))}
for(const[t,raw]of Object.entries(T).reverse()){const x=fix(raw),l=Object.values(S[t]?.[U.uid]||{}).sort((a,b)=>a.at-b.at),last=l[l.length-1],wait=last?last.at+DAY2-Date.now():0;if(l.length){done++;if(l.length>1&&last.score>l[0].score)up=true}
h+=`<section><h3>${l.length?'':'🔔 جديد: '}${esc(x.title)}</h3>${l.map(v=>v.score+'/'+v.of).join('، ')}<br>${wait>0?`<small>الإعادة بعد ${Math.ceil(wait/36e5)} ساعة</small>`:btn(l.length?'أعد الاختبار':'ابدأ الآن',()=>take(k,t,x,l.length+1))} ${l.length?btn('معاينة تقديمي',async()=>{const b=Object.values(await val(`subs/${k}/${t}/${U.uid}`)||{});b.length?sheet(b[b.length-1],x.show,student):alert('لا يوجد تقديم محفوظ')}):''}</section>`}
const rank=o=>Object.values(o).sort((a,b)=>b.p-a.p||a.s-b.s).map((v,i)=>`<div>${['🥇','🥈','🥉'][i]||i+1} ${esc(v.n)}: ${v.p}</div>`).join('')||'كن أول المتنافسين';
show(`<h1>${esc(C.name)}</h1>${done>=3?'<section>🔥 وسام المواظبة</section>':''}${up?'<section>📈 وسام التحسّن</section>':''}${h}<section><h3>ترتيب الأسبوع</h3>${rank(week)}</section><section><h3>الترتيب العام</h3>${rank(all)}</section>`+out())}
const norm=s=>String(s).toLowerCase().replace(/[.!?,]/g,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
function take(k,t,x,n,back){const start=Date.now(),key=`d_${U.uid}_${t}_${n}`;let got={},sent=false,timer;
if(n)try{got=JSON.parse(localStorage.getItem(key))||{}}catch(e){}
const leave=back||home,stop=()=>{sent=true;clearInterval(timer);app.oninput=null};
const send=async()=>{if(sent)return;sent=true;clearInterval(timer);try{let score=0,of=0;const items=x.qs.map((q,i)=>{const a=got[i]??'',m=q.opts.length>0;let ok=null;if(m||q.ans){of++;ok=m?a!==''&&+a===q.ans:String(q.ans).split('/').some(v=>norm(v)==norm(a));if(ok)score++}return{q:q.text,a:m?q.opts[a]??'':a,c:m?q.opts[q.ans]:q.ans,ok}});
await R(`subs/${k}/${t}/${U.uid}/a${n}`).set({items});await R(`results/${k}/${t}/${U.uid}/a${n}`).set({name:U.displayName,score,of,secs:Math.round((Date.now()-start)/1000),at:firebase.database.ServerValue.TIMESTAMP});try{localStorage.removeItem(key)}catch(e){}stop();alert(`🌟 نتيجتك ${score} من ${of}`);student()}catch(e){sent=false;alert('لم تُرسل الإجابات، أعد المحاولة: '+e.message)}};
show(`<h2>${esc(x.title)}</h2><h3 id="tm"></h3><section>`+x.qs.map((q,i)=>(q.intro?`<div dir="auto"><b>${esc(q.intro)}</b></div>`:'')+`<div class="q"><div dir="auto">${i+1}. ${esc(q.text)}</div>`+(q.opts.length?q.opts.map((o,j)=>`<label dir="auto"><input type="radio" name="s${i}" data-i="${i}" value="${j}" ${got[i]==j&&got[i]!=null?'checked':''}> ${esc(o)}</label>`).join(''):`<textarea dir="auto" data-i="${i}">${esc(got[i]||'')}</textarea>`)+'</div>').join('')+'</section>'+(n?btn('سلّم الإجابات',send):btn('إنهاء المعاينة',()=>{stop();leave()})));
app.oninput=e=>{if(e.target.dataset.i==null)return;got[e.target.dataset.i]=e.target.value;if(n)try{localStorage.setItem(key,JSON.stringify(got))}catch(x){}};
if(n&&x.min)timer=setInterval(()=>{if(!$('#tm'))return clearInterval(timer);const r=Math.max(0,x.min*60-Math.floor((Date.now()-start)/1000));$('#tm').textContent='⏱ '+Math.floor(r/60)+':'+String(r%60).padStart(2,'0');if(!r)send()},1000)}
