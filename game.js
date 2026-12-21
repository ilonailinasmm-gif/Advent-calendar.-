/* Город Слов — игра (v2) */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
let C=window.GAME_DATA;let PREVIEW=!!C?.draft;let KEY='';const PAD=n=>String(n).padStart(2,'0');let TOTAL=0;const DAYS={};let MARK=[];
function loadExam(){TOTAL=C.days.length;Object.keys(DAYS).forEach(k=>delete DAYS[k]);C.days.forEach((d,i)=>DAYS[i+1]={...d,reward:{...d.reward,image:toy(i)}});MARK=C.days.map((d,i)=>({day:i+1,x:COORDS[i][0],y:COORDS[i][1],name:d.location}));}
const sceneUrl=d=>asset('scene_day'+PAD(d)+'.jpg');
const CFG={};
const mem={};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return mem[k]||null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){mem[k]=v}}};

function moscowISO(){return new Intl.DateTimeFormat('sv-SE',{timeZone:C.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function diffDays(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5)}
let S;
function fresh(){return {exam:'oge',name:'',sound:false,seen:false,prog:{oge:{done:{},part:{}}}}}
function loadState(){KEY='winter-fixed-v1:'+C.id+':'+C.revision;S=fresh();if(!PREVIEW)try{const r=JSON.parse(store.get(KEY)||'null');if(r&&r.prog?.oge?.done&&r.prog?.oge?.part)S=r}catch(e){} }
function save(){if(!PREVIEW)store.set(KEY,JSON.stringify(S))}
const P=()=>S.prog.oge;
function unlocked(d){return d>=1&&d<=TOTAL&&(PREVIEW||diffDays(C.startDate,moscowISO())>=d-1)}
const doneCount=()=>Object.keys(P().done).filter(d=>Number(d)>=1&&Number(d)<=TOTAL).length;
/* звук */
let AC=null;
function tone(seq){if(!S.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();let t=AC.currentTime;seq.forEach(([f,d])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);t+=d*.8})}catch(e){}}
const SND={ok:()=>tone([[660,.12],[880,.2]]),no:()=>tone([[300,.18]]),win:()=>tone([[523,.12],[659,.12],[784,.12],[1047,.35]]),tap:()=>tone([[500,.05]])};

/* экраны */
function show(id){['home','day','coll'].forEach(x=>$('#'+x).hidden=x!==id);window.scrollTo(0,0);}
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const LOCK='<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const CHECK='<svg viewBox="0 0 24 24"><path d="M5 13l4 4 10-11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ГЛАВНАЯ */
function renderHome(){
  const d=new Date(moscowISO()+'T12:00:00');
  $('#date-chip').textContent=d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  $$('.exam-btn').forEach(b=>b.classList.toggle('is-on',b.dataset.exam===S.exam));
  $('#exam-tag').textContent=C.subject;
  /* маркеры */
  const mk=$('#markers');mk.innerHTML='';
  MARK.forEach(m=>{const b=document.createElement('button');b.type='button';b.className='marker';b.style.left=m.x+'%';b.style.top=m.y+'%';
    const un=unlocked(m.day),dn=!!P().done[m.day];
    if(dn){b.classList.add('done');b.innerHTML=CHECK}else if(un){b.classList.add('new');b.textContent=m.day}else{b.classList.add('locked');b.innerHTML=LOCK}
    b.setAttribute('aria-label','День '+m.day+': '+m.name);
    b.addEventListener('mouseenter',()=>tip(m.name+(dn?' — пройдено':un?'':' — пока закрыто')));b.addEventListener('mouseleave',()=>tip(''));
    b.addEventListener('click',()=>{if(mapMoved)return;clickDay(m.day)});mk.appendChild(b)});
  /* календарь */
  const cg=$('#cal-grid');cg.innerHTML='';
  const N=TOTAL;
  for(let i=1;i<=N;i++){const b=document.createElement('button');b.type='button';b.className='cal';b.textContent=i;
    if(i<=TOTAL&&P().done[i]){b.classList.add('done');b.insertAdjacentHTML('beforeend','<i>★</i>')}
    else if(i<=TOTAL&&unlocked(i))b.classList.add('open');
    else{b.classList.add('lock');b.insertAdjacentHTML('beforeend',LOCK)}
    b.addEventListener('click',()=>clickDay(i));cg.appendChild(b)}
  $('#cal-note').textContent=PREVIEW?'Все '+TOTAL+' дней доступны для проверки.':('Начало: '+C.startDate+' · '+C.timeZone+' · следующий день открывается в полночь.');
  /* прогресс */
  const n=doneCount();
  /* елка */
  const N24=TOTAL;
  $('#prog-num').textContent=n+' / '+N24;$('#prog-bar').style.width=(n/N24*100)+'%';
  buildTree();
  $('#tree').classList.toggle('lit',n>=TOTAL);if(n>=TOTAL&&!$('#certificate-btn')){const b=document.createElement('button');b.id='certificate-btn';b.className='btn wide';b.textContent='Мой сертификат';b.onclick=certificate;$('.side-card').append(b)}else if(n<TOTAL)$('#certificate-btn')?.remove();
  $('#tree-cap').textContent=n>=TOTAL?'Все игрушки собраны. Новый год спасен!':'Игрушек на елке: '+n+' из '+TOTAL;
  $('#helper-say').textContent=helperHome();
}
const POS=[];[2,3,4,5,5,6,6].forEach((count,row)=>{for(let k=0;k<count;k++)POS.push([50+(k/(count-1)-.5)*(12+row*9),23+row*10]);});
let lastDone=null;
function buildTree(){const box=$('#tree-slots');box.innerHTML='';
  Array.from({length:TOTAL},(_,i)=>i+1).forEach((d,i)=>{const [x,y]=POS[TOTAL===1?12:Math.round(i*30/(TOTAL-1))];const e=document.createElement('div');e.className='tslot';e.style.left=x+'%';e.style.top=y+'%';
    const rd=d<=TOTAL?DAYS[d].reward:null,got=rd&&!!P().done[d];
    e.title=got?rd.name:(rd?'День '+d+': здесь повисит «'+rd.name+'»':'День '+d+': продолжение скоро');
    e.innerHTML='<img src="'+(rd?rd.image:DAYS[1].reward.image)+'" alt=""'+(got?'':' class="ghost"')+'>'+(got?'':'<b>'+d+'</b>');
    if(got&&d!==lastDone)e.dataset.old='1';box.appendChild(e)});
  $$('.tslot[data-old] img').forEach(i=>i.style.animation='none');lastDone=null}
function helperHome(){
  const next=Array.from({length:TOTAL},(_,i)=>i+1).find(i=>unlocked(i)&&!P().done[i]);
  if(n7()) return 'Ты спас праздник! Все игрушки на месте.';
  if(!next&&!doneCount())return 'Начало приключения — '+C.startDate;if(!doneCount()&&next)return 'Начнем с локации «'+DAYS[next].location+'». Получим первую игрушку!';
  if(next) return 'Открыто здание №'+next+': «'+DAYS[next].location+'». Реши задания и повесь игрушку на елку!';
  return 'На сегодня все. Новое здание откроется завтра — не пропусти!';
}
const n7=()=>doneCount()>=TOTAL;
function tip(t){const e=$('#map-tip');e.textContent=t;e.classList.toggle('on',!!t)}
function clickDay(d){
  if(d>TOTAL||!unlocked(d)){SND.no();const left=d>TOTAL?null:d-1-diffDays(C.startDate,moscowISO());
    modal('<h2>Пока закрыто</h2><p>'+(d>TOTAL?'Это здание появится в продолжении. Загляни позже!':'Это здание откроется через '+left+' '+plural(left,'день','дня','дней')+'. Решай сегодняшнее и возвращайся завтра!')+'</p><div class="row"><button class="btn btn-gold" data-close>Понятно</button></div>');return}
  SND.tap();openDay(d);
}
const plural=(n,a,b,c)=>{n=Math.abs(n)%100;const m=n%10;return n>10&&n<20?c:m>1&&m<5?b:m===1?a:c};

/* ЗУМ И ПЕРЕТАСКИВАНИЕ КАРТЫ */
let mapMoved=false;const MV={s:1,x:0,y:0};
function applyMap(){const vp=$('#map-viewport');const w=vp.clientWidth,h=vp.clientHeight;MV.s=Math.min(3,Math.max(1,MV.s));
  MV.x=Math.min(0,Math.max(w-w*MV.s,MV.x));MV.y=Math.min(0,Math.max(h-h*MV.s,MV.y));
  $('#map-canvas').style.transform='translate('+MV.x+'px,'+MV.y+'px) scale('+MV.s+')';
  const k=1/Math.sqrt(MV.s);$$('.marker').forEach(m=>m.style.scale=k)}
function zoomAt(f,cx,cy){const s0=MV.s;MV.s=Math.min(3,Math.max(1,MV.s*f));const r=MV.s/s0;MV.x=cx-(cx-MV.x)*r;MV.y=cy-(cy-MV.y)*r;applyMap()}
function initMap(){const vp=$('#map-viewport');const ptr=new Map();let last=null,pd=0,start=null;
  vp.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,e);start={x:e.clientX,y:e.clientY};mapMoved=false;last={x:e.clientX,y:e.clientY};if(ptr.size===2){const [a,b]=[...ptr.values()];pd=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}});
  window.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,e);
    if(ptr.size===2){const [a,b]=[...ptr.values()];const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);const r=vp.getBoundingClientRect();if(pd)zoomAt(d/pd,(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);pd=d;mapMoved=true;return}
    if(MV.s>1){const dx=e.clientX-last.x,dy=e.clientY-last.y;if(Math.abs(e.clientX-start.x)+Math.abs(e.clientY-start.y)>6){mapMoved=true;vp.classList.add('drag')}if(mapMoved){MV.x+=dx;MV.y+=dy;applyMap()}}
    last={x:e.clientX,y:e.clientY}});
  const up=e=>{ptr.delete(e.pointerId);pd=0;vp.classList.remove('drag');setTimeout(()=>{mapMoved=false},50)};
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  vp.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const r=vp.getBoundingClientRect();zoomAt(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top)},{passive:false});
  $('#zoom-in').onclick=()=>zoomAt(1.4,vp.clientWidth/2,vp.clientHeight/2);$('#zoom-out').onclick=()=>zoomAt(1/1.4,vp.clientWidth/2,vp.clientHeight/2);
  window.addEventListener('resize',applyMap);applyMap()}

/* МОДАЛКИ */
function modal(html,onclose){const m=$('#modal');$('#modal-box').innerHTML=html;m.hidden=false;
  const close=()=>{m.hidden=true;onclose&&onclose()};
  $$('[data-close]',m).forEach(b=>b.onclick=close);m.onclick=e=>{if(e.target===m)close()};return close}
function saveModal(){
 modal('<h2>Сохранить прогресс</h2><p>Скачай файл прогресса. На другом устройстве открой эту же игру и загрузи его.</p><div class="row"><button class="btn btn-gold" id="save-progress">Скачать прогресс</button><label class="btn file-label">Загрузить прогресс<input id="load-progress" type="file" accept=".json" hidden></label><button class="btn" data-close>Закрыть</button></div><p id="progress-status"></p>');
 $('#save-progress').onclick=()=>download('progress.json',JSON.stringify({id:C.id,revision:C.revision,state:S}),'application/json');
 $('#load-progress').onchange=async e=>{try{const o=JSON.parse(await e.target.files[0].text());if(o.id!==C.id||o.revision!==C.revision||!o.state?.prog?.oge)throw Error('Это прогресс другой версии игры.');validateProgress(o.state);S=o.state;save();renderHome();$('#progress-status').textContent='Прогресс загружен.'}catch(err){$('#progress-status').textContent='Не удалось загрузить: '+err.message}};
}
function introModal(){
 modal('<img class="modal-fox" src="'+asset('helper.png')+'" alt=""><h2>Привет, я '+esc(C.helperName)+'!</h2><p>'+esc(C.story)+'</p><p>За каждый пройденный день ты получишь игрушку для елки.</p><label>Как тебя зовут?<input id="name-input" maxlength="80" placeholder="Имя и фамилия" value=""></label><p class="intro-error" id="intro-error"></p><button class="btn btn-gold" id="begin">Спасем Новый год!</button>');
 $('#modal').onclick=null;
 $('#begin').onclick=()=>{const name=$('#name-input').value.trim();if(!name){$('#intro-error').textContent='Впиши имя, чтобы получить именной сертификат.';return;}S.name=name;S.seen=true;save();$('#modal').hidden=true};
}
/* ДЕНЬ */
const PH={start:['Читай внимательно, не спеши.','Я рядом, если что — нажми «Подсказка».','Новый год ждет нас!'],ok:['Отлично!','Верно! Так держать!','Праздник уже ближе!'],no:['Почти. Попробуй еще раз.','Подумай еще чуть-чуть.','Не сдавайся, ты близко!']};
let cur=null,stopRecordingOnExit=()=>{},resumeMusicOnHome=()=>{};
function say(k){const b=$('#day-bubble');b.textContent=PH[k][Math.floor(Math.random()*PH[k].length)];b.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>b.classList.remove('on'),4000)}
function openDay(d){
  const D=DAYS[d];if(!D.tasks.length&&!D.giftMessage&&!D.wheelQuestions&&!D.letterAssignment&&!D.speaking&&!D.recordingAssignment&&!D.photoPost&&!D.visualHunt&&!D.holidayChecklist){modal('<h2>'+esc(D.location)+'</h2><p>Здесь будут задания этого дня. Каркас готов, учебное содержание еще не добавлено.</p><button class="btn btn-gold" data-close>На карту</button>');return;}const part=P().part[d]||{i:0,res:[]};
  cur={d,D,alt:part.alt||{},i:part.i||0,res:part.res||[],wheelAnswers:P().done[d]?.wheelAnswers||part.wheelAnswers||[],letterAnswer:P().done[d]?.letterAnswer||part.letterAnswer||'',postCaption:P().done[d]?.postCaption||part.postCaption||'',postSubmitted:!!part.postSubmitted,huntStep:P().done[d]?D.visualHunt?.length||0:part.huntStep||0,checklistSelections:P().done[d]?.checklistSelections||part.checklistSelections||[],checklistNote:P().done[d]?.checklistNote||part.checklistNote||'',tries:0,hint:false,solved:false};
  {const bg=$('#day-bg'),u=sceneUrl(d),im=new Image();bg.style.backgroundImage="url("+asset("map.jpg")+")";im.onload=()=>{if(cur.d!==d)return;bg.style.backgroundImage="url('"+u+"')"};im.src=u}
  show('day');if(D.giftMessage)renderGift();else if(D.wheelQuestions)renderWheel();else if(D.letterAssignment)renderLetter();else if(D.speaking)renderSpeaking();else if(D.recordingAssignment)renderRecording();else if(D.photoPost)renderPhotoPost();else if(D.visualHunt)renderVisualHunt();else if(D.holidayChecklist)renderHolidayChecklist();else{renderTask();setTimeout(()=>say('start'),500)}
}
function renderHolidayChecklist(){
 const session=cur,{d,D}=session,c=$('#day-card'),done=!!P().done[d];let reviewing=done;
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">My New Year Memories ✨</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><p>Вспомни каникулы и отметь то, что получилось сделать. Повтори английские фразы — здесь нет обязательного числа галочек и неправильных ответов.</p><div id="holiday-edit"><div id="holiday-list" class="holiday-list"></div><label class="holiday-note" for="holiday-note">My special memory (по желанию):</label><textarea id="holiday-note" class="inp wheel-answer" rows="3" placeholder="I ..."></textarea><button type="button" class="btn btn-gold wide" id="holiday-review">Посмотреть мои итоги</button></div><div id="holiday-summary" hidden></div><button type="button" class="btn wide" id="holiday-back" hidden>Изменить отметки</button><button type="button" class="btn btn-gold wide" id="holiday-gift" hidden>Получить последнюю игрушку</button><p id="holiday-claimed" hidden>Игрушка уже получена.</p>';
 const list=$('#holiday-list'),note=$('#holiday-note'),edit=$('#holiday-edit'),summary=$('#holiday-summary'),back=$('#holiday-back'),gift=$('#holiday-gift'),checks=[];note.value=session.checklistNote;
 D.holidayChecklist.forEach((item,i)=>{const label=document.createElement('label'),check=document.createElement('input'),text=document.createElement('span'),en=document.createElement('strong');label.className='holiday-item';check.type='checkbox';check.checked=session.checklistSelections.includes(i);check.setAttribute('aria-label',item.en);en.textContent=item.icon+' '+item.en;text.append(en);label.append(check,text);list.append(label);checks.push(check);check.onchange=()=>{session.checklistSelections=checks.flatMap((v,k)=>v.checked?[k]:[]);keep()}});
 note.oninput=()=>{session.checklistNote=note.value;keep()};
 function showSummary(){reviewing=true;edit.hidden=true;summary.hidden=false;summary.innerHTML='<h3>My holiday memories 🌟</h3>';const selected=session.checklistSelections;if(!selected.length){const p=document.createElement('p');p.textContent='Ты пока ничего не отметила — и это тоже нормально. Пусть в новом году будет много приятных моментов!';summary.append(p)}else{const ul=document.createElement('ul');selected.forEach(i=>{const li=document.createElement('li');li.textContent=D.holidayChecklist[i].icon+' '+D.holidayChecklist[i].en;ul.append(li)});summary.append(ul)}if(session.checklistNote.trim()){const p=document.createElement('p');p.style.whiteSpace='pre-wrap';p.textContent='My special memory: '+session.checklistNote;summary.append(p)}back.hidden=done;gift.hidden=done;$('#holiday-claimed').hidden=!done}
 $('#holiday-review').onclick=showSummary;back.onclick=()=>{reviewing=false;summary.hidden=true;edit.hidden=false;back.hidden=true;gift.hidden=true};
 gift.onclick=()=>{if(P().done[d]||!reviewing)return;P().done[d]={stars:3,ok:0,tot:0,checklistSelections:session.checklistSelections.slice(),checklistNote:session.checklistNote};delete P().part[d];save();SND.win();lastDone=d;const complete=doneCount()===TOTAL;modal('<h2>Последняя игрушка получена! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><p>'+(complete?'Все игрушки на месте — Новый год спасён!':'Чтобы завершить всё приключение, вернись к оставшимся дням.')+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};
 if(done)showSummary();
}
function renderVisualHunt(){
 const session=cur,{d,D}=session,c=$('#day-card'),done=!!P().done[d];
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">Spark’s Holiday Mission ✨</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><p>Спарк готовит город к празднику. Посмотри на картинку, прочитай историю и выбери слово, которое подходит по смыслу. Всего шесть шагов.</p><div id="hunt-content"></div><p id="hunt-status" role="status"></p><button class="btn btn-gold wide" id="hunt-next" hidden>Продолжить</button><button class="btn btn-gold wide" id="hunt-gift" hidden>Получить ёлочную игрушку</button><p id="hunt-claimed" hidden>Игрушка уже получена.</p>';
 const content=$('#hunt-content'),status=$('#hunt-status'),next=$('#hunt-next'),gift=$('#hunt-gift');
 function draw(){content.innerHTML='';status.textContent='';next.hidden=true;gift.hidden=true;if(session.huntStep>=D.visualHunt.length){content.innerHTML='<h3>Well done! 🎉</h3><p>Спарк подготовил город к празднику, а ты повторила новогодние слова!</p><p>snowflake — снежинка · decorate — украшать · present — подарок · wrap — упаковывать · midnight — полночь · make a wish — загадать желание</p>';gift.hidden=!!P().done[d];$('#hunt-claimed').hidden=!P().done[d];return}const item=D.visualHunt[session.huntStep],p=document.createElement('p'),frame=document.createElement('div'),image=document.createElement('img'),question=document.createElement('p'),choices=document.createElement('div');p.textContent=(session.huntStep+1)+' / '+D.visualHunt.length+' · '+item.place;frame.className='hunt-frame';image.src=asset(item.image);image.alt=item.place;frame.append(image);question.textContent=item.prompt;choices.className='opts';item.options.forEach((option,i)=>{const b=document.createElement('button');b.type='button';b.className='opt';b.textContent=option;b.onclick=()=>{if(i===item.answer){status.textContent=item.found;choices.querySelectorAll('button').forEach(el=>el.disabled=true);b.classList.add('sel');next.hidden=false;next.textContent=session.huntStep+1===D.visualHunt.length?'Завершить путешествие':'Дальше'}else{status.textContent='Not quite. '+item.hint}};choices.append(b)});content.append(p,frame,question,choices)}
 next.onclick=()=>{session.huntStep++;keep();draw()};gift.onclick=()=>{if(P().done[d]||session.huntStep<D.visualHunt.length)return;P().done[d]={stars:3,ok:0,tot:0};delete P().part[d];save();SND.win();lastDone=d;modal('<h2>Игрушка получена! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};draw();
}
function renderPhotoPost(){
 const session=cur,{d,D}=session,c=$('#day-card'),done=!!P().done[d];let photoUrl='';
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">My New Year Post 📷</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><div class="passage" style="white-space:pre-wrap">'+esc(D.photoPost.instruction)+'</div><details><summary>Посмотреть пример оформления</summary><img id="post-example" alt="Пример праздничной фотографии и подписи" style="width:100%;height:auto;border-radius:12px"></details><label class="wheel-question" for="post-photo">Выбери свою фотографию</label><input id="post-photo" type="file" accept="image/*"><img id="post-preview" alt="Твоя выбранная фотография" hidden style="width:100%;height:auto;border-radius:12px;margin:12px 0"><label class="wheel-question" for="post-caption">Твоя подпись</label><textarea class="inp wheel-answer" id="post-caption" rows="8" placeholder="Write your caption in English"></textarea><p id="post-count" role="status"></p><button class="btn wide" type="button" id="post-copy">Скопировать подпись</button><p id="post-status" role="status"></p><p>Ответ и фото пришли своему учителю для проверки в мессенджере. Как только получишь ответное сообщение, можешь забрать ёлочную игрушку. Фото отправь отдельно из своего устройства.</p><button class="btn wide" type="button" id="post-sent">Я отправила ответ и фото учителю</button><p id="post-sent-status" role="status"></p><label class="wheel-question"><input type="checkbox" id="post-confirm"> Я получила ответное сообщение от учителя</label><button class="btn btn-gold wide" id="post-gift" disabled>Получить ёлочную игрушку</button><p id="post-claimed"'+(done?'':' hidden')+'>Игрушка уже получена.</p>';
 $('#post-example').src=asset(D.photoPost.example);const photo=$('#post-photo'),preview=$('#post-preview'),caption=$('#post-caption'),gift=$('#post-gift'),sent=$('#post-sent'),confirm=$('#post-confirm');caption.value=session.postCaption;gift.hidden=done;confirm.disabled=done;
 function update(){const n=caption.value.trim()?caption.value.trim().split(/\s+/).length:0;$('#post-count').textContent='Слов: примерно '+n+' · нужно 60–80';sent.disabled=done||session.postSubmitted||!photoUrl||n<60||n>80;$('#post-sent-status').textContent=session.postSubmitted?'Отмечено: ответ и фото отправлены учителю.':'';confirm.disabled=done||!session.postSubmitted;gift.disabled=done||!session.postSubmitted||!confirm.checked}
 photo.onchange=()=>{if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl='';const f=photo.files?.[0];if(f&&f.type.startsWith('image/')){photoUrl=URL.createObjectURL(f);preview.src=photoUrl;preview.hidden=false}else{preview.hidden=true;preview.removeAttribute('src')}update()};
 caption.oninput=()=>{session.postCaption=caption.value;keep();update()};sent.onclick=()=>{if(sent.disabled)return;session.postSubmitted=true;keep();update()};confirm.onchange=update;update();
 $('#post-copy').onclick=async()=>{if(!caption.value.trim()){$('#post-status').textContent='Сначала напиши подпись.';return}try{await navigator.clipboard.writeText(caption.value);$('#post-status').textContent='Подпись скопирована.'}catch{caption.focus();caption.select();$('#post-status').textContent='Подпись выделена. Нажми ⌘C или Ctrl+C.'}};
 stopRecordingOnExit=()=>{if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl='';stopRecordingOnExit=()=>{}};
 gift.onclick=()=>{if(P().done[d]||!session.postSubmitted||!confirm.checked)return;P().done[d]={stars:3,ok:0,tot:0,postCaption:caption.value};delete P().part[d];save();SND.win();lastDone=d;modal('<h2>Игрушка получена! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};
}
function renderRecording(){
 const session=cur,{d,D}=session,c=$('#day-card'),done=!!P().done[d];let stream=null,recorder=null,url='',chunks=[],leaving=false;
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">'+esc(D.recordingTitle||'Устный ответ: New Year')+'</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><p>Запиши свой ответ голосом. После выполнения задания скачай аудиофайл и отправь учителю в мессенджере. Как только получишь ответное сообщение, можешь забрать ёлочную игрушку.</p><div class="passage" style="white-space:pre-wrap">'+esc(D.recordingAssignment)+'</div><div class="row"><button class="btn btn-gold" id="record-start" type="button">Начать запись</button><button class="btn" id="record-stop" type="button" disabled>Остановить</button></div><p id="record-status" role="status">Разреши доступ к микрофону, когда браузер попросит.</p><audio id="record-playback" controls hidden style="max-width:100%"></audio><a class="btn wide" id="record-download" hidden>Скачать аудиофайл</a><p>Перед выходом скачай запись: она не сохраняется в игре.</p><label class="wheel-question"><input type="checkbox" id="record-confirm"> Я отправила запись учителю и получила ответ</label><button class="btn btn-gold wide" id="record-gift" disabled>Получить ёлочную игрушку</button><p id="record-claimed"'+(done?'':' hidden')+'>Игрушка уже получена.</p>';
 const start=$('#record-start'),stop=$('#record-stop'),status=$('#record-status'),playback=$('#record-playback'),downloadLink=$('#record-download'),check=$('#record-confirm'),gift=$('#record-gift');check.disabled=done;gift.hidden=done;check.onchange=()=>gift.disabled=!check.checked;
 const release=()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}};
 stopRecordingOnExit=()=>{leaving=true;if(recorder&&recorder.state!=='inactive')recorder.stop();release();if(url)URL.revokeObjectURL(url);stopRecordingOnExit=()=>{}};
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){start.disabled=true;status.textContent='Диктофон недоступен в этом браузере или при таком способе открытия. Можно записать голос в приложении диктофона и отправить файл учителю.'}
 start.onclick=async()=>{start.disabled=true;status.textContent='Запрашиваем доступ к микрофону…';try{const acquired=await navigator.mediaDevices.getUserMedia({audio:true});if(leaving||cur!==session){acquired.getTracks().forEach(t=>t.stop());return}stream=acquired;chunks=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onerror=()=>{status.textContent='Ошибка записи. Попробуй ещё раз.';start.disabled=false;stop.disabled=true;release()};recorder.onstop=()=>{release();if(leaving)return;if(!chunks.length){status.textContent='Запись не получена. Попробуй ещё раз.';start.disabled=false;return}if(url)URL.revokeObjectURL(url);const blob=new Blob(chunks,{type:recorder.mimeType||chunks[0].type});url=URL.createObjectURL(blob);playback.src=url;playback.hidden=false;downloadLink.href=url;const type=blob.type.toLowerCase(),ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':type.includes('wav')?'wav':'webm';downloadLink.download='new-year-answer.'+ext;downloadLink.hidden=false;status.textContent='Запись готова. Прослушай и скачай её перед отправкой учителю.';start.disabled=false;stop.disabled=true};recorder.start();stop.disabled=false;status.textContent='Идёт запись. После ответа нажми «Остановить».'}catch(e){release();start.disabled=false;stop.disabled=true;status.textContent='Не удалось включить микрофон. Проверь разрешение браузера или запиши ответ в приложении диктофона.'}};
 stop.onclick=()=>{if(recorder&&recorder.state==='recording'){stop.disabled=true;status.textContent='Сохраняем запись…';recorder.stop()}};
 gift.onclick=()=>{if(P().done[d]||!check.checked)return;P().done[d]={stars:3,ok:0,tot:0};delete P().part[d];save();SND.win();lastDone=d;modal('<h2>Игрушка получена! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};
}
function renderSpeaking(){
 const {d,D}=cur,c=$('#day-card'),done=!!P().done[d];
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">Телефонный опрос</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><p>Перейди по ссылке и ответь устно на вопросы. Перед выполнением разреши браузеру использовать микрофон. После выполнения скачай аудиофайл и отправь учителю в мессенджере. Когда получишь ответное сообщение, сможешь забрать ёлочную игрушку.</p><div class="passage">'+esc(D.speaking.instruction)+'</div><a class="btn btn-gold wide" id="speaking-link" target="_blank" rel="noopener noreferrer">Открыть устное задание ↗</a><label class="wheel-question"><input type="checkbox" id="speaking-confirm"> Я отправила запись учителю и получила ответ</label><button class="btn btn-gold wide" id="speaking-gift" disabled>Получить ёлочную игрушку</button><p id="speaking-claimed"'+(done?'':' hidden')+'>Игрушка уже получена.</p>';
 $('#speaking-link').href=D.speaking.url;const check=$('#speaking-confirm'),gift=$('#speaking-gift');check.disabled=done;gift.hidden=done;check.onchange=()=>gift.disabled=!check.checked;
 gift.onclick=()=>{if(P().done[d]||!check.checked)return;P().done[d]={stars:3,ok:0,tot:0};delete P().part[d];save();SND.win();lastDone=d;modal('<h2>Игрушка получена! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};
}
function renderLetter(){
 const session=cur,{d,D}=session,c=$('#day-card'),done=!!P().done[d];
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">Письмо Джиму</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><p>Напиши письмо и пришли своему учителю для проверки в мессенджере. Когда получишь ответное сообщение, сможешь забрать ёлочную игрушку.</p><div class="passage" style="white-space:pre-wrap">'+esc(D.letterAssignment)+'</div><label class="wheel-question" for="letter-answer">Твоё письмо</label><textarea class="inp wheel-answer" id="letter-answer" rows="10" placeholder="Напиши письмо на английском"></textarea><p id="letter-count" role="status"></p><button class="btn wide" id="copy-letter">Скопировать письмо</button><p id="copy-status" role="status"></p><label class="wheel-question"><input type="checkbox" id="letter-confirm"> Я отправила письмо учителю и получила ответ</label><button class="btn btn-gold wide" id="letter-gift" disabled>Получить ёлочную игрушку</button><p id="letter-claimed"'+(done?'':' hidden')+'>Игрушка уже получена.</p>';
 const input=$('#letter-answer'),check=$('#letter-confirm'),gift=$('#letter-gift');input.value=session.letterAnswer;check.disabled=done;gift.hidden=done;
 function update(){const n=input.value.trim()?input.value.trim().split(/\s+/).length:0;$('#letter-count').textContent='Слов: примерно '+n+' · ориентир: 100–120';gift.disabled=done||!input.value.trim()||!check.checked}
 input.oninput=()=>{session.letterAnswer=input.value;keep();update()};check.onchange=update;update();
 $('#copy-letter').onclick=async()=>{if(!input.value.trim()){$('#copy-status').textContent='Сначала напиши письмо.';return}try{await navigator.clipboard.writeText(input.value);$('#copy-status').textContent='Скопировано. Теперь отправь письмо учителю в мессенджере.'}catch{input.focus();input.select();$('#copy-status').textContent='Письмо выделено. Нажми ⌘C или Ctrl+C, затем отправь его учителю.'}};
 gift.onclick=()=>{if(P().done[d]||!input.value.trim()||!check.checked)return;P().done[d]={stars:3,ok:0,tot:0,letterAnswer:input.value};delete P().part[d];save();SND.win();lastDone=d;modal('<h2>Игрушка получена! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};
}
function renderWheel(){
 const session=cur,{d,D}=session,c=$('#day-card');let angle=0,spinning=false;
 const complete=()=>D.wheelQuestions.every((_,i)=>typeof session.wheelAnswers[i]==='string'&&session.wheelAnswers[i].trim());
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">Новогоднее колесо вопросов</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><p>Крути колесо и отвечай на английском. Ответы не проверяются автоматически.</p><div id="wheel-play"><div class="wheel-wrap"><div class="wheel-arrow" aria-hidden="true">▼</div><div class="wheel-disc" id="wheel-disc" aria-hidden="true"><span class="wheel-number w1">1</span><span class="wheel-number w2">2</span><span class="wheel-number w3">3</span><span class="wheel-number w4">4</span><span class="wheel-number w5">5</span></div></div><button class="btn btn-gold wide" id="spin-wheel">Крутить колесо</button><p id="wheel-status" role="status">Нажми кнопку, чтобы выбрать вопрос.</p><div id="wheel-current"></div></div><div id="wheel-summary" hidden></div><button class="btn btn-gold wide" id="wheel-gift" hidden>Получить ёлочную игрушку</button><p id="wheel-claimed" hidden>Игрушка уже получена.</p>';
 const play=$('#wheel-play'),spin=$('#spin-wheel'),current=$('#wheel-current'),summary=$('#wheel-summary'),gift=$('#wheel-gift');
 function showSummary(){play.hidden=true;summary.hidden=false;summary.innerHTML='<h3>Твои ответы</h3>';D.wheelQuestions.forEach((q,i)=>{const section=document.createElement('section'),question=document.createElement('p'),answer=document.createElement('p');question.textContent=(i+1)+'. '+q;answer.textContent=session.wheelAnswers[i]||'';answer.style.whiteSpace='pre-wrap';section.append(question,answer);summary.append(section)});gift.hidden=!!P().done[d];$('#wheel-claimed').hidden=!P().done[d]}
 if(complete())showSummary();
 spin.onclick=()=>{if(spinning||complete())return;const pool=D.wheelQuestions.map((_,i)=>session.wheelAnswers[i]?.trim()?null:i).filter(i=>i!==null),pick=pool[Math.floor(Math.random()*pool.length)];spinning=true;spin.disabled=true;current.innerHTML='';$('#wheel-status').textContent='Колесо вращается…';const target=(360-(pick*72+36))%360;angle+=1080+((target-angle%360+360)%360);$('#wheel-disc').style.transform='rotate('+angle+'deg)';
 setTimeout(()=>{if(cur!==session||$('#day').hidden)return;spinning=false;$('#wheel-status').textContent='Вопрос '+(pick+1);const label=document.createElement('label'),q=document.createElement('span'),input=document.createElement('textarea'),next=document.createElement('button');label.className='wheel-question';q.textContent=D.wheelQuestions[pick];input.className='inp wheel-answer';input.rows=3;input.placeholder='Напиши ответ на английском';input.setAttribute('aria-label','Ответ на вопрос '+(pick+1));next.className='btn btn-gold wide';next.type='button';next.textContent='Сохранить ответ';label.append(q,input);current.append(label,next);input.focus({preventScroll:true});next.onclick=()=>{if(!input.value.trim()){input.focus();return}session.wheelAnswers[pick]=input.value.trim();keep();current.innerHTML='';if(complete())showSummary();else{$('#wheel-status').textContent='Ответ сохранён. Крути колесо снова!';spin.disabled=false}}},matchMedia('(prefers-reduced-motion: reduce)').matches?0:1400)};
 gift.onclick=()=>{if(P().done[d]||!complete())return;P().done[d]={stars:3,ok:0,tot:0,wheelAnswers:session.wheelAnswers.slice()};delete P().part[d];save();SND.win();lastDone=d;modal('<h2>Игрушка получена! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};
}
function renderGift(){
 const {d,D}=cur,c=$('#day-card'),claimed=!!P().done[d];
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+d+'</div><h2 class="dc-title">'+esc(D.title)+'</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><p style="white-space:pre-wrap;line-height:1.6">'+esc(D.giftMessage)+'</p><button class="btn btn-gold wide" id="claim-gift">'+(claimed?'Подарок уже получен':'Получить подарок')+'</button>';
 c.scrollTop=0;$('#claim-gift').disabled=claimed;
 $('#claim-gift').onclick=()=>{if(P().done[d])return;P().done[d]={stars:3,ok:0,tot:0};delete P().part[d];save();SND.win();lastDone=d;
 modal('<h2>Подарок получен! 🎁</h2><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p><div class="row"><button class="btn btn-gold" data-close>Повесить на ёлку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()})};
}
function keep(){if(P().done[cur.d]||cur.D.speaking||cur.D.recordingAssignment)return;P().part[cur.d]={i:cur.i,res:cur.res,alt:cur.alt,...(cur.D.wheelQuestions?{wheelAnswers:cur.D.wheelQuestions.map((_,i)=>cur.wheelAnswers[i]||'')}:{}) ,...(cur.D.letterAssignment?{letterAnswer:cur.letterAnswer}: {}),...(cur.D.photoPost?{postCaption:cur.postCaption,postSubmitted:!!cur.postSubmitted}: {}),...(cur.D.visualHunt?{huntStep:cur.huntStep}: {}),...(cur.D.holidayChecklist?{checklistSelections:cur.checklistSelections,checklistNote:cur.checklistNote}: {})};save()}
const labels={single:'Один ответ',set:'Все верные варианты',word:'Короткий ответ',words:'Формы слов',number:'Число',match:'Соответствие',order:'Порядок элементов'};
const str=x=>typeof x==='string'&&x.trim().length>0;
const norm=(x,t)=>{let a=String(x).normalize('NFC').trim().replace(/\s+/g,' ');if(!t.caseSensitive)a=a.toLowerCase();return t.foldYo===false?a:a.replace(/ё/g,'е').replace(/Ё/g,'Е')};
function numeric(x){
 let a=String(x).trim().replace(/−/g,'-').replace(',','.');
 if(/^[+-]?\d+\/\d+$/.test(a)){let [n,d]=a.split('/').map(Number);return d?n/d:NaN}
 return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(a)?Number(a):NaN
}
function accepts(t,x){
 if(t.format==='words')return Array.isArray(x)&&x.length===t.answer.length&&x.every((v,i)=>[t.answer[i],...((t.answerAlternatives||{})[i]||[])].some(a=>norm(v,t)===norm(a,t)));
 if(t.format==='number'){let a=numeric(x),b=numeric(t.answer);return Number.isFinite(a)&&Math.abs(a-b)<=(t.tolerance??0)}
 if(t.format==='word')return [].concat(t.answer).some(a=>norm(a,t)===norm(x,t));
 if(t.format==='single')return x===t.answer;
 const key=a=>JSON.stringify(t.format==='set'?[...a].sort((i,j)=>i-j):a);
 return Array.isArray(x)&&!x.includes(0)&&key(x)===key(t.answer)
}
function controls(t,box){
 const f=t.format,opts=t.options||[];box.className='opts';
 if(f==='words'){const wrap=document.createElement('div');wrap.style.whiteSpace='pre-wrap';wrap.style.lineHeight='2.3';const fields=[];t.segments.forEach((s,i)=>{wrap.append(document.createTextNode(s));if(i<t.answer.length){const a=document.createElement('input');a.className='inp';a.style.display='inline-block';a.style.width='140px';a.style.margin='0 4px';a.setAttribute('aria-label','Пропуск '+(i+1));wrap.append(a);fields.push(a)}});box.append(wrap);return ()=>fields.map(a=>a.value)}
 if(f==='number'||f==='word'){let a=document.createElement('input');a.className='inp';a.placeholder=f==='word'?'Впиши ответ':'Например, −2,5 или 1/2';box.append(a);return ()=>a.value}
 if(f==='single'||f==='set'){
 opts.forEach((o,i)=>{const b=document.createElement('button');b.className='opt';b.innerHTML='<b>'+(i+1)+'</b><span>'+esc(o)+'</span>';b.onclick=()=>{if(f==='single')box.querySelectorAll('.sel').forEach(q=>q.classList.remove('sel'));b.classList.toggle('sel')};box.append(b)});
 return ()=>{let a=Array.from(box.children).flatMap((b,i)=>b.classList.contains('sel')?[i+1]:[]);return f==='single'?a[0]:a}}
 let fields=(f==='match'?t.left:opts.map((_,i)=>'Место '+(i+1))).map(label=>{let l=document.createElement('label'),a=document.createElement('select');l.textContent=label;a.className='inp';a.add(new Option('Выберите…','0'));opts.forEach((o,i)=>a.add(new Option(o,String(i+1))));l.append(a);box.append(l);return a});
 return ()=>fields.map(a=>Number(a.value))
}
function audit(){
 const errors=[],list=a=>Array.isArray(a)&&a.length>0&&a.every(str);
 if(!C||!Array.isArray(C.days)||!C.days.length||C.days.length>31)return ['Нет корректного списка дней. Проверьте game-data.js'];
 if(![C.id,C.town,C.subject,C.helperName,C.story,C.timeZone,C.startDate].every(str)||!Number.isInteger(C.revision)||typeof C.draft!=='boolean')errors.push('Не заполнены настройки игры');
 try{moscowISO();if(new Date(C.startDate).toISOString().slice(0,10)!==C.startDate)throw 0}catch{errors.push('Ошибка даты или часового пояса')}
 C.days.forEach((d,i)=>{
 let day='День '+(i+1);
 if(!d||![d.title,d.location,d.helperLine,d.reward?.name,d.reward?.description].every(str)||!Array.isArray(d.tasks)||!Array.isArray(d.reserve)){errors.push(day+' — неполные данные');return}
 if(d.reserve.length||(!C.draft&&!d.tasks.length&&!str(d.giftMessage)&&!d.wheelQuestions&&!str(d.letterAssignment)&&!d.speaking&&!str(d.recordingAssignment)&&!d.photoPost&&!d.visualHunt&&!d.holidayChecklist)||(d.holidayChecklist&&(!Array.isArray(d.holidayChecklist)||!d.holidayChecklist.length||d.tasks.length||d.holidayChecklist.some(v=>!v||![v.en,v.icon].every(str))))||(d.visualHunt&&(!Array.isArray(d.visualHunt)||!d.visualHunt.length||d.tasks.length||d.visualHunt.some(v=>!v||![v.image,v.place,v.prompt,v.found,v.hint].every(str)||!list(v.options)||v.options.length<2||new Set(v.options).size!==v.options.length||!Number.isInteger(v.answer)||v.answer<0||v.answer>=v.options.length)))||(d.photoPost&&(!str(d.photoPost.instruction)||!str(d.photoPost.example)||d.tasks.length))||(d.recordingAssignment&&(!str(d.recordingAssignment)||d.tasks.length))||(d.speaking&&(!str(d.speaking.url)||!str(d.speaking.instruction)||d.tasks.length))||(d.giftMessage&&d.tasks.length)||(d.letterAssignment&&(!str(d.letterAssignment)||d.tasks.length))||(d.wheelQuestions&&(!list(d.wheelQuestions)||d.wheelQuestions.length!==5||d.tasks.length)))errors.push(day+' — проверьте задания дня');
 for(const group of ['tasks','reserve'])d[group].forEach((t,j)=>{
 let where=day+', '+(group==='tasks'?'основное':'резервное')+' №'+(j+1);
 try{
 const need=(v,m)=>{if(!v)throw Error(m)};
 need(t&&Object.hasOwn(labels,t.format),'неизвестный формат');need([t.text,t.hint,t.explanation].every(str)&&(!t.passage||str(d.passage)),'нет условия, текста, подсказки или разбора');
 let a=t.answer,f=t.format,o=t.options,unique=x=>new Set(x).size===x.length;
 if(f==='words'){need(list(a)&&Array.isArray(t.segments)&&t.segments.length===a.length+1&&t.segments.every(s=>typeof s==='string'),'неверное число пропусков или ключей');if(t.answerAlternatives!==undefined)need(t.answerAlternatives&&typeof t.answerAlternatives==='object'&&!Array.isArray(t.answerAlternatives)&&Object.entries(t.answerAlternatives).every(([i,v])=>/^(0|[1-9]\d*)$/.test(i)&&Number(i)<a.length&&list(v)),'неверные дополнительные варианты ответа')}
 else if(f==='word')need(list([].concat(a)),'нет текстового ключа');
 else if(f==='number')need(Number.isFinite(numeric(a))&&Number.isFinite(t.tolerance??0)&&(t.tolerance??0)>=0,'неверный числовой ключ или допуск');
 else{
 need(list(o)&&o.length>=2&&unique(o.map(v=>v.trim())),'проверьте варианты');
 let indices=f==='single'?[a]:a;
 need(Array.isArray(indices)&&indices.length&&indices.every(n=>Number.isInteger(n)&&n>0&&n<=o.length),'ключ указывает на недоступный вариант');
 if(f==='match')need(list(t.left)&&t.left.length===a.length,'число пар расходится с ключом');
 else need(unique(indices)&&(f!=='order'||a.length===o.length),'повторы или неверная длина последовательности')
 }
 for(let key of f==='word'?[].concat(a):[a]){
 let box=document.createElement('div'),read=controls(t,box);
 if(f==='word'||f==='number')box.firstChild.value=key;
 else if(f==='words')box.querySelectorAll('input').forEach((input,k)=>input.value=key[k]);
 else if(f==='single'||f==='set')for(let n of [].concat(key))box.children[n-1].click();
 else box.querySelectorAll('select').forEach((s,k)=>s.value=key[k]);
 need(accepts(t,read()),'правильный ответ нельзя передать через форму');
 need(!accepts(t,f==='single'?undefined:f==='word'||f==='number'?'':[]),'принимается пустой ответ')
 }
 }catch(e){errors.push(where+' — '+e.message)}
 })
 });return errors
}
function renderTask(){
 const {D,i}=cur,t=cur.alt[i]?D.reserve[i]:D.tasks[i],c=$('#day-card');cur.solved=false;cur.tries=0;cur.hint=!!cur.alt[i];
 c.innerHTML='<div class="dc-loc">'+esc(D.location)+' · день '+cur.d+'</div><h2 class="dc-title">'+esc(D.title)+'</h2><p class="dc-intro">'+esc(D.helperLine)+'</p><div class="dots">'+D.tasks.map((_,k)=>'<i class="'+(k<i?'ok':k===i?'cur':'')+'"></i>').join('')+'</div><div class="task-head"><b>'+(cur.alt[i]?'Резервное':'Задание')+' '+(i+1)+' / '+D.tasks.length+'</b>'+labels[t.format]+'</div>'+(t.passage?'<div class="passage">'+esc(D.passage)+'</div>':'')+'<p style="white-space:pre-line">'+esc(t.text)+'</p><div id="inputs"></div><div class="row"><button class="btn btn-gold" id="check">Проверить</button><button class="btn" id="hint">Подсказка</button></div><div id="feedback" class="fb" hidden></div><button class="btn wide" hidden id="alt">Разбор и похожее задание</button><button class="btn btn-gold wide" id="next" disabled>'+(i+1===D.tasks.length?'Завершить день':'Дальше')+'</button>';
 if(t.audio){const player=document.createElement('audio');player.controls=true;player.preload='metadata';player.src=asset(t.audio);player.style.maxWidth='100%';player.setAttribute('aria-label','Аудиозапись задания');$('#inputs').before(player)}
 c.scrollTop=0;const read=controls(t,$('#inputs')),msg=x=>{$('#feedback').hidden=false;$('#feedback').textContent=x};
 $('#hint').onclick=()=>{cur.hint=true;msg(t.hint)};
 $('#alt').onclick=()=>{cur.alt[i]=true;keep();renderTask();$('#feedback').hidden=false;$('#feedback').textContent='Разбор первого задания. '+t.explanation+' Теперь реши похожее задание.'};
 $('#check').onclick=()=>{let x=read();if(x==null||!String(x).trim()||Array.isArray(x)&&x.some(v=>v===0||typeof v==='string'&&!v.trim()))return msg('Сначала заполни ответ.');
 if(!accepts(t,x)){say('no');SND.no();cur.tries++;msg('Попробуй еще раз или открой подсказку.');$('#alt').hidden=true;return}
 cur.solved=true;cur.res[i]=cur.hint?'hint':'ok';keep();SND.ok();say('ok');msg('Верно! '+t.explanation);$('#inputs').inert=true;$('#alt').hidden=true;$('#check').disabled=$('#hint').disabled=true;$('#next').disabled=false};
 $('#next').onclick=()=>{if(!cur.solved)return;cur.solved=false;if(i+1<D.tasks.length){cur.i++;keep();renderTask()}else finish()}
}
function toy(i){
 const color=['#a22f48','#148477','#497ab8','#ae7434','#8560aa'][i%5],mark=['❄','★','♥','✦','☾','❅','✧'][i%7];
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 112"><defs><radialGradient id="g" cx=".32" cy=".25" r=".8"><stop stop-color="#fff4d6"/><stop offset=".36" stop-color="'+color+'"/><stop offset="1" stop-color="#161737"/></radialGradient></defs><circle cx="50" cy="10" r="7" fill="none" stroke="#e5be64" stroke-width="3"/><rect x="37" y="15" width="26" height="12" rx="4" fill="#ecc572"/><circle cx="50" cy="65" r="43" fill="url(#g)" stroke="#fbdc99" stroke-width="2"/><text x="50" y="81" font-size="46" fill="#ffe4a5" text-anchor="middle">'+mark+'</text><ellipse cx="30" cy="42" rx="9" ry="5" fill="white" opacity=".5"/></svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}

function finish(){if(cur.res.length!==cur.D.tasks.length||!cur.res.every(r=>r==='ok'||r==='hint'))return;
  const ok=cur.res.filter(r=>r==='ok'||r==='hint').length,tot=cur.D.tasks.length;const pct=ok/tot;
  const clean=cur.res.filter(r=>r==='ok').length/tot;
  const stars=clean>=.85?3:pct>=.6?2:1;
  const first=!P().done[cur.d];const d=cur.d,D=cur.D;
  P().done[d]={stars,ok,tot};delete P().part[d];save();SND.win();
  const lastMsg=doneCount()>=TOTAL?'<p><b>Все дни пройдены. Новый год спасен!</b></p>':'<p>Еще одна игрушка для елки!</p>';
  lastDone=d;
  modal('<div class="stars">'+'★'.repeat(stars)+'<span style="opacity:.25">'+'★'.repeat(3-stars)+'</span></div><h2>День пройден!</h2><p>'+ok+' из '+tot+' заданий выполнено. Получена игрушка:</p><img class="modal-reward" src="'+D.reward.image+'" alt=""><p><b>'+esc(D.reward.name)+'</b><br>'+esc(D.reward.description)+'</p>'+lastMsg+'<div class="row"><button class="btn btn-gold" data-close>Повесить на елку</button></div>',()=>{goHome();if(doneCount()===TOTAL)certificate()});
}
function goHome(){stopRecordingOnExit();show('home');renderHome();applyMap();resumeMusicOnHome()}

/* КОЛЛЕКЦИЯ */
function renderColl(){const g=$('#coll-grid');g.innerHTML='';for(let i=1;i<=TOTAL;i++){const D=DAYS[i],dn=!!P().done[i];const e=document.createElement('div');e.className='coll-item'+(dn?'':' lock');e.innerHTML='<img src="'+D.reward.image+'" alt=""><h3>'+(dn?esc(D.reward.name):'Закрыто')+'</h3><p>'+(dn?esc(D.reward.description):'Пройди день '+i+', чтобы открыть')+'</p>';g.appendChild(e)}show('coll')}

/* СНЕГ */
function snow(){const c=$('#snow'),x=c.getContext('2d');let w,h,f=[];const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener('resize',rs);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  for(let i=0;i<70;i++)f.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2+.6,v:Math.random()*.6+.25,d:Math.random()*6});
  (function a(){x.clearRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.7)';f.forEach(p=>{p.y+=p.v;p.d+=.01;p.x+=Math.sin(p.d)*.3;if(p.y>h){p.y=-5;p.x=Math.random()*w}x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()});requestAnimationFrame(a)})()}

/* СТАРТ */
function init(){
const music=new Audio(asset('winter-melody.wav')),sb=$('#btn-sound'),activeMedia=new Set();let recording=false;music.loop=true;music.volume=.35;music.preload='none';
const refreshMusic=()=>{for(const media of activeMedia)if(media.paused||!media.isConnected)activeMedia.delete(media);if(!S.sound||recording||activeMedia.size||document.hidden){music.pause();return}const promise=music.play();if(promise&&typeof promise.catch==='function')promise.catch(()=>{sb.title='Нажми ноту, чтобы включить музыку и звуки'})};
const sd=()=>{sb.style.opacity=S.sound?1:.4;sb.setAttribute('aria-pressed',String(!!S.sound));sb.setAttribute('aria-label',S.sound?'Выключить музыку и звуки':'Включить музыку и звуки');sb.title=S.sound?'Выключить музыку и звуки':'Включить музыку и звуки'};
sb.onclick=()=>{S.sound=!S.sound;save();sd();refreshMusic();SND.tap()};
document.addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement&&e.target!==music){activeMedia.add(e.target);refreshMusic()}},true);
document.addEventListener('pause',e=>{if(e.target instanceof HTMLMediaElement&&e.target!==music){activeMedia.delete(e.target);refreshMusic()}},true);
document.addEventListener('ended',e=>{if(e.target instanceof HTMLMediaElement&&e.target!==music){activeMedia.delete(e.target);refreshMusic()}},true);
document.addEventListener('click',e=>{if(e.target.closest?.('#record-start, #speaking-link')){recording=true;refreshMusic()}else if(e.target.closest?.('#record-stop'))setTimeout(()=>{recording=false;refreshMusic()},400)},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause();else if(!recording)refreshMusic()});
window.addEventListener('pagehide',()=>music.pause());resumeMusicOnHome=()=>{recording=false;refreshMusic()};
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'){e.target.style.visibility='hidden';e.target.parentElement.title='Изображение еще не добавлено'}},true);
let today=moscowISO();setInterval(()=>{if(today!==moscowISO()){today=moscowISO();renderHome()}},30000);

  loadExam();loadState();applyCopy();snow();initMap();renderHome();
  $$('.exam-btn').forEach(b=>b.onclick=()=>{if(b.dataset.exam===S.exam)return;S.exam=b.dataset.exam;loadExam(S.exam);save();SND.tap();renderHome()});
  $('#btn-save').hidden=PREVIEW;$('#btn-save').onclick=saveModal;$('#btn-collection').onclick=renderColl;$('#coll-back').onclick=goHome;$('#day-back').onclick=()=>{if(cur)keep();goHome()};
  sd();
  if(!PREVIEW&&!S.seen)introModal();
}
const COORDS=[[13.5,18.5],[78.6,9],[31.3,19],[27.1,40],[10.4,36],[65,51],[20.8,74],[48.4,81.5],[60.4,25],[41.1,59],[74,82],[59.9,68.5],[78,34],[41.4,15.7],[51.3,27.8],[88.5,24],[8.9,54.6],[88.5,48],[91.7,66.7],[83,84],[92.7,5.5],[5.7,86],[58.9,6],[46.4,39.8],[35,83],[18,55],[43,7],[69,14],[71,66],[34,55],[56,48]];


function asset(name){return 'assets/'+encodeURIComponent(C.assets?.[name]||name)}
function download(name,text,type='text/plain'){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

function validateProgress(s){if(typeof s.name!=='string'||s.name.length>80||s.exam!=='oge')throw Error('Неверные данные ученика.');const p=s.prog.oge;for(const [k,v] of Object.entries(p.done)){if(!DAYS[k]||!v||v.tot!==DAYS[k].tasks.length||v.ok!==v.tot||DAYS[k].letterAssignment&&typeof v.letterAnswer!=='string')throw Error('Некорректный прогресс.')}for(const [k,v] of Object.entries(p.part)){const day=DAYS[k];if(!day||!v)throw Error('Некорректный прогресс задания.');if(day.holidayChecklist){if(!Array.isArray(v.checklistSelections)||v.checklistSelections.some(i=>!Number.isInteger(i)||i<0||i>=day.holidayChecklist.length)||new Set(v.checklistSelections).size!==v.checklistSelections.length||typeof v.checklistNote!=='string')throw Error('Некорректный чек-лист.');continue}if(day.visualHunt){if(!Number.isInteger(v.huntStep)||v.huntStep<0||v.huntStep>day.visualHunt.length)throw Error('Некорректный прогресс поиска.');continue}if(day.photoPost){if(typeof v.postCaption!=='string'||typeof v.postSubmitted!=='boolean')throw Error('Некорректные данные поста.');continue}if(day.letterAssignment){if(typeof v.letterAnswer!=='string')throw Error('Некорректный текст письма.');continue}if(day.wheelQuestions){if(!Array.isArray(v.wheelAnswers)||v.wheelAnswers.length>day.wheelQuestions.length||v.wheelAnswers.some(x=>typeof x!=='string'))throw Error('Некорректные ответы колеса.');continue}if(!Number.isInteger(v.i)||v.i<0||v.i>=day.tasks.length||!Array.isArray(v.res)||v.res.length>day.tasks.length||v.res.some(x=>!['ok','hint'].includes(x)))throw Error('Некорректный прогресс задания.');}}
function applyCopy(){document.title=C.town+' — новогодний адвент';$('#town-title').textContent='✦ '+C.town+' ✦';$('.eyebrow').textContent=C.subject+' · новогодний адвент';$('.tagline').textContent='Вернем городу Новый год';$('.story').textContent=C.story;$('#helper-name').textContent=C.helperName;$('.note').textContent='Дни открываются по календарю: '+C.timeZone+'. Прогресс сохраняется в этом браузере. Для другого устройства скачай файл прогресса.';$('#map-img').src=asset('map.jpg');$('#tree-img').src=asset('tree.png');$$('.helper-photo img,.day-fox img').forEach(im=>{im.src=asset('helper.png');im.alt=C.helperName});$('.map-caption span').textContent='Выбери номер на карте или день в календаре. Пройди задания и получи игрушку.';$('#preview-banner').hidden=!PREVIEW;}
function certificate(){modal('<div class="certificate"><p>Новогодний адвент · '+esc(C.town)+'</p><h2>Сертификат спасителя Нового года</h2><h3>'+esc(S.name||'Участник проверки')+'</h3><p>Пройдены все '+TOTAL+' дней. Все игрушки возвращены на елку!</p><p>Помощник '+esc(C.helperName)+' благодарит тебя за помощь.</p></div><div class="row"><button class="btn btn-gold" id="cert-save">Скачать сертификат</button><button class="btn" data-close>Закрыть</button></div>');$('#cert-save').onclick=()=>{const content='<!doctype html><html lang="ru"><meta charset="utf-8"><title>Сертификат</title><style>body{font-family:Georgia;text-align:center;padding:60px;background:#0b1226;color:#f6dd9b}main{border:3px solid #e8c36a;padding:50px;max-width:800px;margin:auto}h1{font-size:36px}</style><main><p>'+esc(C.town)+'</p><h1>Сертификат спасителя Нового года</h1><h2>'+esc(S.name||'Участник проверки')+'</h2><p>Пройдены все '+TOTAL+' дней приключения</p></main></html>';download('certificate.html',content,'text/html')};}

let issues;
try{issues=audit()}catch(e){issues=['Не удалось прочитать настройки. '+e.message]}
if(!issues.length)init();
else{
 const prompt='При открытии игры найдены ошибки. '+issues.join(' / ')+'. Сверь game-data.js с game.js. Исправь причину, сохрани форматы, остальные задания, календарь и дизайн. Дай полный исправленный файл и укажи, что заменить.';
 modal('<h2>Проверьте данные игры</h2><p>Отправьте описание в чат, где создавали игру.</p><textarea readonly id="issue"></textarea><button class="btn btn-gold" id="copyIssue">Скопировать описание ошибки</button>');
 $('#modal').onclick=null;$('#issue').value=prompt;
 $('#copyIssue').onclick=async()=>{try{await navigator.clipboard.writeText(prompt);$('#copyIssue').textContent='Скопировано'}catch{$('#issue').select();$('#copyIssue').textContent='Нажмите Ctrl+C или ⌘C'}}
}
})();
