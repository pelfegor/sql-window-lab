function compare(SQL, schema, sets, task, raw) {
  const q=raw.trim().replace(/;\s*$/,'').trim();
  if(q.length>5000 || !/^(SELECT|WITH)\b/i.test(q) || /;|--|\/\*|\b(?:pragma|attach|detach|insert|update|delete|drop|create|alter|vacuum|replace|zeroblob|randomblob|load_extension|printf|format|recursive)\b/i.test(q))
    throw Error('Нужен один SELECT или WITH … SELECT без комментариев, изменения базы и рекурсии. Максимум 5000 знаков.');
  function read(db,query) {
    const s=db.prepare(query), rows=[];
    try {
      if(s.getColumnNames().length!==2)throw Error('Верните два столбца в порядке id, значение.');
      while(s.step()){
        if(rows.length>=50)throw Error('Больше 50 строк. Ожидается по одной строке на id.');
        const row=s.get();
        if(!Number.isSafeInteger(row[0])||!(row[1]===null||Number.isFinite(row[1])))throw Error('Первый столбец — целый id. Второй — число либо SQL NULL.');
        rows.push(row);
      }
      return rows.sort((a,b)=>a[0]-b[0]);
    } finally {s.free()}
  }
  const out=[];
  for(const set of sets){
    const db=new SQL.Database();
    try {
      db.run(schema);
      for(const row of set.rows)db.run('INSERT INTO ops VALUES(?,?,?,?)',row);
      db.run('PRAGMA query_only=ON');
      const target=read(db,task.answer);
      const frames=Object.fromEntries(db.exec(task.frame)[0].values.map(([id,v])=>[id,v===null?[]:v.split(',').map(Number)]));
      let got;
      try {got=read(db,q)} catch(e) {throw Error('SQLite · '+e.message)}
      const known=new Set(target.map(r=>r[0]));
      const extra=got.find(([id])=>!known.has(id));
      const cells=target.map(([id,value])=>{
        const matches=got.filter(r=>r[0]===id);
        const actual=matches.length===1?matches[0][1]:(matches.length?'дубль':'нет');
        const ok=value===actual||(typeof value==='number' && typeof actual==='number' && Math.abs(actual-value)<1e-6);
        return {id,value,actual,ok,ids:frames[id]};
      });
      out.push({cells,extra,ok:!extra&&cells.every(r=>r.ok)});
    } finally {db.close()}
  }
  return out;
}
if(typeof module!=='undefined')module.exports=compare;
