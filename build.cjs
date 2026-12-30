const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(f,'utf8');
const serialize=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const {schema,sets,tasks}=require('./src/lab.cjs');
const base='node_modules/sql.js/';
const engine=read(base+'dist/sql-wasm-browser.js')+'\n'+read('src/check.js')+
'\nself.onmessage=async({data})=>{try{const SQL=await initSqlJs({wasmBinary:Uint8Array.from(atob("'+fs.readFileSync(base+'dist/sql-wasm-browser.wasm').toString('base64')+'"),c=>c.charCodeAt(0))});const db=new SQL.Database();const version=db.exec("select sqlite_version()")[0].values[0][0];db.close();const {schema,sets,task,raw}=data;self.postMessage({version,result:compare(SQL,schema,sets,task,raw)})}catch(e){self.postMessage({error:e.message})}};';
fs.mkdirSync('dist',{recursive:true});
function build(){
 const app='const engine='+serialize(engine)+',sets='+serialize(sets)+',tasks='+serialize(tasks)+',schema='+serialize(schema)+';\n'+read('src/ui.js');
 const offer='<section class="offer"><div><b>Полный практикум · 27 задач · 790 ₽</b><p>Ещё 24 задачи в одном файле для работы без сети. Продажи пока закрыты. Оплата не принимается.</p></div><a href="https://github.com/pelfegor/sql-window-lab/blob/main/PROGRAM.md" target="_blank" rel="noreferrer">Темы и пример ↗</a></section>';
 const html=read('src/index.html').replace('/*STYLE*/',()=>read('src/style.css')).replaceAll('@@EDITION@@','Открытая практика · 3 задачи').replace('@@OFFER@@',offer).replace('@@TERMS@@','Три открытые задачи. <a href="https://github.com/pelfegor/sql-window-lab" rel="noreferrer" target="_blank">Исходный код на GitHub</a>.').replace('@@LICENSE@@',()=>read(base+'LICENSE')).replace('/*APP*/',()=>app);
 fs.writeFileSync(path.join('dist','index.html'),html);
}
build();
