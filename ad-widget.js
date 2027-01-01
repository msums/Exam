/* شريط إعلاني يتغير من GitHub - Mustafa 0955759545
   الاستعمال: MustafaAd(العنصر, رابط ملف ad.json)
   ad.json: {"show":true,"text":"","image":"","link":"","ticker":false} */
(function(){
var css='.mad{background:#e1eafa;color:#10305f;border:1px solid #c9d8f3;border-radius:16px;max-height:130px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;flex:none;direction:rtl;text-align:center;font-size:16px;line-height:1.8}'
+'.mad .t{padding:10px 14px;white-space:pre-line;overflow-wrap:anywhere}.mad img{display:block;width:100%;height:auto}'
+'.mad.tk{overflow:hidden;direction:ltr}.mad.tk .t{display:inline-block;white-space:nowrap;direction:rtl;padding:10px 0}'
+'.mad.tk img{max-height:80px;object-fit:contain}'
+'[data-n="1"] .mad{background:#1a2347;color:#f2f0ff;border-color:#46508a}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var cache={},asked={},DEF={show:true,text:'مساحة إعلانية'};
function draw(d,url){
 var a=cache[url]||DEF;d.innerHTML='';d.className='mad';d.onclick=null;
 d.style.display=a.show===false||!(a.text||a.image)?'none':'';
 if(a.image){var m=new Image();m.alt=a.text||'';m.onerror=function(){m.remove();if(!a.text)d.style.display='none'};m.src=new URL(a.image,url).href;d.appendChild(m)}
 if(a.text){var t=document.createElement('div');t.className='t';d.appendChild(t);
  if(a.ticker){d.className='mad tk';t.textContent=a.text.replace(/\s*\n\s*/g,'  •  ');
   requestAnimationFrame(function(){var w=t.offsetWidth,W=d.clientWidth;if(!w)return;
    var an=t.animate([{transform:'translateX('+(-w)+'px)'},{transform:'translateX('+W+'px)'}],{duration:(w+W)*18,iterations:Infinity});
    var go=function(){an.play()};d.ontouchstart=function(){an.pause()};d.ontouchend=go;d.ontouchcancel=go})}
  else t.textContent=a.text}
 if(/^https?:/.test(a.link||''))d.onclick=function(){location.href=a.link};
}
window.MustafaAdPreview=function(d,a){var u=location.href;cache[u]=a;d.ontouchstart=d.ontouchend=d.ontouchcancel=null;draw(d,u)};
window.MustafaAd=function(d,url){
 var k='mad:'+url;
 if(!cache[url])try{cache[url]=JSON.parse(localStorage.getItem(k))}catch(e){}
 d.ontouchstart=d.ontouchend=d.ontouchcancel=null;draw(d,url);
 if(asked[url])return;asked[url]=1;
 fetch(url.indexOf('firebaseio')>0?url:url+'?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  cache[url]=j;try{localStorage.setItem(k,JSON.stringify(j))}catch(e){}
  var all=document.querySelectorAll('[data-mad]');for(var i=0;i<all.length;i++)draw(all[i],url);
 }).catch(function(){asked[url]=0});
 d.setAttribute('data-mad','1');
};
})();
