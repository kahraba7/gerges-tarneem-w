(function () {
  const stats = document.querySelector('#panel-rsvp .stats'), box = document.createElement('div'); box.id = 'sum'; stats.append(box);
  function paint() {
    const ar = document.documentElement.lang === 'ar', t = (en, a) => ar ? a : en;
    const rs = window.__responses ? window.__responses() : [], m = window.__sum || {};
    const bar = parts => '<div class="sbar" aria-hidden="true">' + parts.map(([n, of, c]) => '<i style="width:' + (of ? n / of * 100 : 0) + '%;background:var(' + c + ')"></i>').join('') + '</div>';
    const yes = rs.filter(r => r.attending).length, no = rs.length - yes;
    box.dir = ar ? 'rtl' : 'ltr';
    box.innerHTML = m.has
      ? bar([[m.responded, m.total, '--green']]) + '<div class="srow"><span class="y">' + t(m.responded + ' replied', m.responded + ' ردوا') + '</span>'
        + (m.pending ? '<button type="button">' + t(m.pending + ' waiting ›', 'ما ردوش: ' + m.pending + ' ‹') + '</button>' : '<span>' + t('Everyone replied', 'الكل رد') + '</span>') + '</div>'
      : bar([[yes, rs.length, '--green'], [no, rs.length, '--red']]) + '<div class="srow"><span class="y">' + t(yes + ' accepted', yes + ' وافقوا') + '</span><span class="n">' + t(no + ' declined', no + ' معتذر') + '</span></div>';
  }
  box.addEventListener('click', e => { if (e.target.closest('button')) window.__showPending(); });
  new MutationObserver(paint).observe(document.getElementById('st-rate'), { childList: true, characterData: true, subtree: true });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  paint();
})();
;
(function(){var n=document.getElementById('tabs');n.classList.toggle('many',[].filter.call(n.querySelectorAll('.tab'),function(t){return getComputedStyle(t).display!=='none'}).length>2)})();
;
(function(){var W=window.WEDDING,L=W.locked||{},k={guests:'guests',invite:'card',media:'media'},PHONE='201099801995';
function T(a,e){return '<bdi class="ar">'+a+'</bdi><bdi class="en">'+e+'</bdi>'}
function D(s){return 'style="animation-delay:'+s+'s'}
var who=T(W.coupleAr||W.couple,W.couple),mona=T('منى أحمد','Mona Ahmed'),mah=T('أ. محمود','Mr. Mahmoud'),al=T('م','M'),be=T('أ','A'),si=T('س','S');
var q='M0 0h9v9H0zM12 0h9v9h-9zM0 12h9v9H0z',c='M3 3h3v3H3zM15 3h3v3h-3zM3 15h3v3H3zM12 12h3v3h-3zM18 12h3v3h-3zM15 15h3v3h-3zM12 18h3v3h-3zM18 18h3v3h-3zM10 2h1v5h-1zM2 10h5v1H2zM10 10h2v1h-2z';
var H='<div class="g3"><div class="hd"><i>'+al+'</i><b>'+mona+'</b><span class="tb">'+T('ترابيزة ٧','Table 7')+'<small>'+T('اختياري','Optional')+'</small></span></div>'
+'<div class="p k0"><div class="wb"><div class="pv"><span class="th"><i></i><i></i></span><span><b>'+T('دعوة فرحنا','Our wedding')+'</b><small>'+T('أهلاً يا منى','Welcome, Mona')+'</small></span></div><div class="ft"><u>'+T('افتح دعوتك','Open your invitation')+'</u><s>✓✓</s></div></div><em>'+T('دعوة بلينك باسمها','Her own personal link')+'</em></div>'
+'<div class="p k1"><div class="rs"><div class="ok">'+T('هحضر','Attending')+'<i></i></div><div class="no">'+T('أعتذر','Decline')+'</div></div><em>'+T('ردها يوصلكم فوراً','You see her reply instantly')+'</em></div>'
+'<div class="p k2"><div class="scan"><svg viewBox="0 0 21 21"><path fill-rule="evenodd" d="M8 0h1v1h-1zM9 0h1v1h-1zM11 0h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM11 1h1v1h-1zM12 1h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM10 2h1v1h-1zM12 2h1v1h-1zM8 3h1v1h-1zM12 3h1v1h-1zM9 4h1v1h-1zM11 4h1v1h-1zM12 4h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM11 5h1v1h-1zM9 6h1v1h-1zM11 6h1v1h-1zM12 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM11 7h1v1h-1zM0 8h1v1h-1zM1 8h1v1h-1zM4 8h1v1h-1zM9 8h1v1h-1zM11 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM16 8h1v1h-1zM0 9h1v1h-1zM4 9h1v1h-1zM9 9h1v1h-1zM14 9h1v1h-1zM15 9h1v1h-1zM17 9h1v1h-1zM18 9h1v1h-1zM19 9h1v1h-1zM20 9h1v1h-1zM0 10h1v1h-1zM2 10h1v1h-1zM3 10h1v1h-1zM4 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM17 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM2 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM12 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM0 12h1v1h-1zM1 12h1v1h-1zM2 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM20 12h1v1h-1zM9 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM14 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM20 13h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM14 14h1v1h-1zM18 14h1v1h-1zM19 14h1v1h-1zM13 15h1v1h-1zM15 15h1v1h-1zM16 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM9 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM15 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM11 17h1v1h-1zM17 17h1v1h-1zM19 17h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM18 18h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM12 19h1v1h-1zM17 19h1v1h-1zM20 19h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM20 20h1v1h-1zM0 0h7v7h-7zM1 1v5h5v-5zM2 2h3v3h-3zM14 0h7v7h-7zM15 1v5h5v-5zM16 2h3v3h-3zM0 14h7v7h-7zM1 15v5h5v-5zM2 16h3v3h-3z"/></svg><u></u><div class="done"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div></div><em>'+T('أهلاً يا منى','Welcome, Mona')+'</em></div></div>';
function hd(i,n,t,sm){return '<div class="g3"><div class="hd"><i>'+i+'</i><b>'+n+'</b><span class="tb">'+t+'<small>'+sm+'</small></span></div>'}
function pn(k,x,cap){return '<div class="p k'+k+'">'+x+'<em>'+cap+'</em></div>'}
var C=hd(be,mah,'JPG · PDF',T('صورة أو ملف','Image or file'))
+pn(0,'<div class="cardx"><small>'+T('دعوة زفاف','Wedding invitation')+'</small><b>'+who+'</b><hr><strong>'+mah+'</strong></div>',T('اسمه بيتكتب على الكارت','Their name goes on the card'))
+pn(1,'<div class="wb att"><div class="shot"><div class="mc"><small>'+T('دعوة زفاف','Wedding invitation')+'</small><hr><b>'+mah+'</b></div></div><div class="file"><span>PDF</span><bdi>'+T('كارت الدعوة','Invitation card')+'</bdi><s>✓✓</s></div></div>',T('الكارت نفسه، صورة أو PDF','The card itself, as image or PDF'))
+pn(2,'<div class="seen"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>',T('وصله وفتحه بسهولة','Received and easy to open'))+'</div>';
var tiles=function(n){var x='';for(var i=0;i<n;i++)x+='<i class="ti'+i%3+'" style="animation-delay:'+i*.12+'s"></i>';return x};
var M=hd(al,T('صور الفرح','Wedding photos'),T('+٤٨','+48'),T('صورة وفيديو','photos & videos'))
+pn(0,'<div class="scan s1"><svg viewBox="0 0 21 21"><path fill-rule="evenodd" d="M8 0h1v1h-1zM9 0h1v1h-1zM11 0h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM11 1h1v1h-1zM12 1h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM10 2h1v1h-1zM12 2h1v1h-1zM8 3h1v1h-1zM12 3h1v1h-1zM9 4h1v1h-1zM11 4h1v1h-1zM12 4h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM11 5h1v1h-1zM9 6h1v1h-1zM11 6h1v1h-1zM12 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM11 7h1v1h-1zM0 8h1v1h-1zM1 8h1v1h-1zM4 8h1v1h-1zM9 8h1v1h-1zM11 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM16 8h1v1h-1zM0 9h1v1h-1zM4 9h1v1h-1zM9 9h1v1h-1zM14 9h1v1h-1zM15 9h1v1h-1zM17 9h1v1h-1zM18 9h1v1h-1zM19 9h1v1h-1zM20 9h1v1h-1zM0 10h1v1h-1zM2 10h1v1h-1zM3 10h1v1h-1zM4 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM17 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM2 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM12 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM0 12h1v1h-1zM1 12h1v1h-1zM2 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM20 12h1v1h-1zM9 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM14 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM20 13h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM14 14h1v1h-1zM18 14h1v1h-1zM19 14h1v1h-1zM13 15h1v1h-1zM15 15h1v1h-1zM16 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM9 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM15 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM11 17h1v1h-1zM17 17h1v1h-1zM19 17h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM18 18h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM12 19h1v1h-1zM17 19h1v1h-1zM20 19h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM20 20h1v1h-1zM0 0h7v7h-7zM1 1v5h5v-5zM2 2h3v3h-3zM14 0h7v7h-7zM15 1v5h5v-5zM16 2h3v3h-3zM0 14h7v7h-7zM1 15v5h5v-5zM2 16h3v3h-3z"/></svg><u></u></div>',T('المعازيم يعملوا سكان','Guests scan the code'))
+pn(1,'<div class="upl">'+tiles(3)+'</div><div class="pbar"><u></u></div>',T('يرفعوا على طول','They upload right away'))
+pn(2,'<div class="gal">'+tiles(8)+'</div>',T('كله يتجمع في مكان واحد','Everything in one place'))+'</div>';
function steps(a){return '<div class="stps">'+a.map(function(s,i){return '<span class="s'+i+'"><i>'+(i+1)+'</i>'+T(s[0],s[1])+'</span>'}).join('')+'</div>'}
H+=steps([['ابعت','Send'],['يرد','Reply'],['يدخل','Check in']]);
C+=steps([['الاسم','Name'],['ابعت','Send'],['يوصل','Seen']]);
M+=steps([['سكان','Scan'],['ارفع','Upload'],['اتجمعت','Saved']]);
var F={
guests:{art:H,ar:['قائمة المعازيم',['الدعوة بتتبعت لكل ضيف باسمه','رسالة ترحيب باسمه بشكل شيك جوه الدعوة','QR code خاص بيه في الدعوة لو حابين','تحددوا لكل ضيف عدد مرافقين','تعرفوا مين رد ومين لسه','وأي طلب خاص يناسب فرحكم نقدر نعمله']],en:['Guest list',['Each invitation is sent in the guest’s name','An elegant personal welcome inside the invitation','Their own QR code in the invitation, if you like','Set how many extra people each guest may bring','See who replied and who has not','Any special request for your wedding']]},
card:{art:C,ar:['كارت دعوة باسم الضيف',['على تصميم دعوتكم ومكتوب عليه اسمه','يتبعت صورة أو PDF على واتساب','مناسب للكبار اللي صعب عليهم يفتحوا موقع']],en:['Personal invitation card',['Matches your invitation and carries their name','Sent as an image or PDF on WhatsApp','Ideal for older relatives who find websites hard']]},
media:{art:M,ar:['صور وفيديوهات الفرح',['المعازيم يرفعوا بـ QR في الفرح أو من الدعوة','كل الصور والفيديوهات في مكان واحد','تتفرجوا وتنزلوها وقت ما تحبوا']],en:['Photos and videos',['Guests upload by QR at the venue or from the invitation','Every photo and video in one place','View and download whenever you like']]}};
window.__features={F:F,PHONE:PHONE};
var last;
function close(){var e=document.getElementById('up');if(e){e.remove();if(last)last.focus()}}
function open(key){close();var f=F[key],ar=document.documentElement.lang==='ar',t=f[ar?'ar':'en'];
var msg=(ar?'مرحبًا، عايز أفتح ميزة "':'Hi, I want to unlock "')+t[0]+'" — '+(W.couple||W.slug);
var d=document.createElement('div');d.id='up';d.innerHTML='<div class="sh" role="dialog" aria-modal="true" aria-labelledby="up-t" dir="'+(ar?'rtl':'ltr')+'"><button type="button" class="x" aria-label="'+(ar?'إغلاق':'Close')+'">×</button><div class="st" aria-hidden="true">'+f.art+'</div><h3 id="up-t">'+t[0]+'</h3>'+(key==='guests'?'<p class="diff">'+(ar?'إيه الفرق عن الـ RSVP العادي؟':'How is it different from a normal RSVP?')+'</p>':'')+'<ul>'+t[1].map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul><a target="_blank" rel="noopener" href="https://wa.me/'+PHONE+'?text='+encodeURIComponent(msg)+'">'+(ar?'اطلب تفعيل الميزة':'Request this feature')+'</a></div>';
d.addEventListener('click',function(e){if(e.target===d||e.target.closest('.x'))close()});
document.body.appendChild(d);d.querySelector('.x').focus()}
document.querySelectorAll('#tabs .tab').forEach(function(b){if(L[k[b.dataset.tab]])b.classList.add('locked')});
window.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
window.addEventListener('click',function(e){var b=e.target.closest('#tabs .tab.locked');if(!b)return;e.preventDefault();e.stopImmediatePropagation();last=b;open(k[b.dataset.tab])},true);})();
