'use strict';
const $=id=>document.getElementById(id);
const setText=(id,value)=>{$(id).textContent=value};
const pad=n=>String(n).padStart(2,'0');
const fmt=n=>n===null?'NULL':typeof n==='number'?String(+n.toFixed(6)):n;
const key='oknasql-v1-'+tasks.length;
let saved={},persistent=true;
function volatile(){persistent=false;setText('saved','Сохранение отключено в браузере. Прогресс до закрытия страницы.')}
try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{volatile()}
const drafts=Array.isArray(saved.drafts)?saved.drafts:[];
const done=new Set((Array.isArray(saved.done)?saved.done:[]).filter(n=>tasks[n]));
let pos=0,ds=0,focusId=1,result=[],worker,timer,serial=0;
function save(){
 if(persistent)try{localStorage.setItem(key,JSON.stringify({pos,drafts,done:[...done]}))}catch{volatile()}
 setText('score',done.size+' / '+tasks.length+' ✓');
}
function status(kind,title,description){
 const h=document.createElement('strong');h.textContent=title;
 $('feedback').className=kind;$('feedback').replaceChildren(h,document.createTextNode(description));
}
function button(text,fn){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b;
}
function paint(){
 $('sets').replaceChildren();$('rows').replaceChildren();$('tiles').replaceChildren();
 const row=result[ds]?.cells.find(c=>c.id===focusId);
 const ids=row?.ids||[];
 sets.forEach((set,i)=>{
   const b=button(set.name,()=>{
     ds=i;focusId=result[ds]?.cells.find(c=>!c.ok)?.id||1;paint();
   });
   b.className=(i===ds?'on ':'')+(!result[i]?'':result[i].ok?'ok':'err');
   b.setAttribute('aria-pressed',i===ds?'true':'false');
   b.setAttribute('aria-label',set.name+(result[i]?result[i].ok?', верно':', есть ошибка':''));
   $('sets').append(b);
 });
 const select=id=>{focusId=id;paint()};
 sets[ds].rows.forEach(([id,shop,day,amount],j)=>{
    const c=result[ds]?.cells[j];
    const tr=document.createElement('tr');
    tr.className=(ids.includes(id)?'inside ':'')+(id===focusId?'focus ':'')+(c&&!c.ok?'wrong':'');
    for(const v of [id,shop,day,amount,c?fmt(c.actual):'·',c?fmt(c.value):'·']){
      const td=document.createElement('td');td.textContent=v;tr.append(td);
    }
    tr.onclick=()=>select(id);$('rows').append(tr);
    const b=button(id,()=>{select(id);$('tiles').children[j].focus({preventScroll:true})});
    b.className=(ids.includes(id)?'included ':'')+(id===focusId?'current':'');
    b.setAttribute('aria-label','id '+id+(ids.includes(id)?', в расчёте':''));
    b.setAttribute('aria-pressed',id===focusId?'true':'false');$('tiles').append(b);
 });
 setText('label','Расчёт для id = '+focusId);
 if(!row){setText('numbers','Нажмите «Проверить» после изменения запроса.');return}
 const input=ids.map(id=>sets[ds].rows.find(r=>r[0]===id)[3]);
 setText('numbers',(ids.length?'Суммы: '+input.join(', '):'Нет подходящих строк')+' → '+fmt(row.value)+'  ·  Ваше: '+fmt(row.actual));
}
function lines(){
 setText('nums',$('query').value.split('\n').map((_,i)=>i+1).join('\n'));
 $('nums').scrollTop=$('query').scrollTop;
}
function cancel(){serial++;clearTimeout(timer);worker?.terminate();worker=null;$('run').disabled=false}
function check(){
 cancel();
 const current=serial,task=tasks[pos],raw=$('query').value;
 result=[];paint();$('run').disabled=true;
 status('','Идёт проверка','Запрос выполняется локально на SQLite.');
 function fail(text){if(current!==serial)return;cancel();status('bad','Проверка прервана',text);paint()}
 try{
   const url=URL.createObjectURL(new Blob([engine],{type:'text/javascript'}));
   worker=new Worker(url);URL.revokeObjectURL(url);
   worker.onmessage=({data})=>{
     if(current!==serial)return;
     if(data.error)return fail(data.error);
     cancel();
     setText('engine','SQLite '+data.version);
     result=data.result;
     const wrong=result.findIndex(r=>!r.ok);
     if(wrong===-1){
       done.add(pos);save();
       status('good','Все четыре набора совпали',done.size===tasks.length?'Практикум пройден. В меню можно вернуться к любой задаче.':'Готово. Переходите дальше или откройте разбор.');
     }else{
       ds=wrong;const first=result[ds].cells.find(c=>!c.ok);
       focusId=first?.id||1;
       const head=(ds>0?'Пример прошёл. ':'')+'Ошибка в наборе «'+sets[ds].name+'»';
       status('bad',head,first?'Строка id = '+first.id+'. Получено '+fmt(first.actual)+', ожидалось '+fmt(first.value)+'. '+(raw===task.initial?task.hint:'Сравните выделенные строки с границами своего окна.'):'В выдаче есть лишний id = '+result[ds].extra[0]+'.');
     }
     paint();
   };
   worker.onerror=e=>{e.preventDefault();fail('Не удалось запустить SQLite. Откройте исходный HTML в свежей версии Chrome с WebAssembly и повторите.')};
   timer=setTimeout(()=>fail('Истекло время проверки. Упростите запрос и повторите.'),4000);
   worker.postMessage({schema,sets,task,raw});
 }catch{fail('Не удалось создать фоновый процесс. Откройте файл в актуальной версии Chrome и повторите.')}
}
function replaceQuery(q){
 $('query').value=q;$('query').scrollTop=0;$('query').scrollLeft=0;drafts[pos]=q;save();lines();check();
}
function openTask(i){
 if(!Number.isInteger(i)||!tasks[i])i=0;
 pos=i;ds=0;focusId=1;
 const t=tasks[i];
 setText('kicker',pad(i+1)+' / '+pad(tasks.length)+'   ·   '+t.group);
 setText('title',t.title);setText('goal',t.goal);
 $('hint').open=$('answer').open=false;
 $('hint').querySelector('p').textContent=t.hint;
 $('answer').querySelector('p').textContent=t.why;
 $('answer').querySelector('pre').textContent=t.answer;
 $('prev').disabled=i===0;$('next').textContent=i===tasks.length-1?'К списку ↑':'Дальше →';
 replaceQuery(typeof drafts[i]==='string'?drafts[i]:t.initial);
 window.scrollTo(0,0);
}
function dialog(title,node){setText('heading',title);$('body').replaceChildren(node);$('modal').showModal();$('modal').scrollTop=0}
function menu(){
 const box=document.createElement('div');
 tasks.forEach((t,i)=>{
   if(t.group!==tasks[i-1]?.group){const h=document.createElement('h3');h.textContent=t.group;box.append(h)}
   const b=button(pad(i+1)+'   '+t.title+(done.has(i)?'   ✓':''),()=>{$('modal').close();openTask(i)});
   b.className='choice';b.setAttribute('aria-current',i===pos?'true':'false');box.append(b);
 });
 dialog('Задачи · '+done.size+' из '+tasks.length,box);
}
$('menu').onclick=menu;
$('help').onclick=()=>dialog('Данные и проверка',$('rules').content.cloneNode(true));
$('about').onclick=()=>dialog('О тренажёре',$('info').content.cloneNode(true));
$('close').onclick=()=>$('modal').close();
$('prev').onclick=()=>openTask(pos-1);
$('next').onclick=()=>pos===tasks.length-1?menu():openTask(pos+1);
$('run').onclick=check;
$('reset').onclick=()=>replaceQuery(tasks[pos].initial);
$('copy').onclick=()=>{replaceQuery(tasks[pos].answer);$('query').focus()};
$('query').oninput=()=>{cancel();drafts[pos]=$('query').value;save();lines();result=[];paint();status('','Запрос изменён','Нажмите «Проверить», чтобы пересчитать четыре набора.')};
$('query').onscroll=()=>{$('nums').scrollTop=$('query').scrollTop};
$('query').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();check()}};
openTask(saved.pos);
