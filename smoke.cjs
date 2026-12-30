const {tasks,sets,schema}=require('./src/lab.cjs');
const compare=require('./src/check.js');
const assert=require('node:assert/strict');
require('sql.js')().then(SQL=>{
  assert.equal(tasks.length,3);
  for(const task of tasks){
    const original=compare(SQL,schema,sets,task,task.initial);
    assert.ok(original[0].ok&&!original[1].ok);
    assert.ok(compare(SQL,schema,sets,task,task.answer).every(r=>r.ok));
  }
  console.log('Проверены три задачи на четырёх наборах данных.');
}).catch(e=>{console.error(e);process.exitCode=1});
