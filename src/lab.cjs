const sets = [
  {name:'Пример', rows:[[1,'А',1,20],[2,'А',2,35],[3,'А',3,10],[4,'А',4,45],[5,'Б',1,60],[6,'Б',2,20]]},
  {name:'Совпадения', rows:[[1,'А',1,20],[2,'А',2,35],[3,'А',2,10],[4,'А',4,45],[5,'Б',1,60],[6,'Б',1,20],[7,'А',4,-5],[8,'Б',7,0]]},
  {name:'Границы', rows:[[1,'Б',5,-10],[2,'А',1,0],[3,'А',1,15],[4,'В',1,8],[5,'А',3,-20],[6,'Б',4,7],[7,'А',3,5],[8,'А',6,50],[9,'А',6,50],[10,'Б',5,-7]]},
  {name:'Интервалы', rows:[[1,'А',1,-5],[2,'А',2,-10],[3,'А',8,15],[4,'Б',1,45],[5,'Б',2,-1],[6,'Б',3,7],[7,'Б',4,70],[8,'Б',4,0],[9,'Б',5,-12],[10,'Б',7,25],[11,'Б',8,-8],[12,'В',1,-6],[13,'В',6,4],[14,'В',7,32],[15,'Б',4,1]]}
];
const schema='CREATE TABLE ops(id INTEGER PRIMARY KEY, shop TEXT NOT NULL, day INTEGER NOT NULL, amount INTEGER NOT NULL)';
const tasks=[];
const all='BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING';
const start='BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW';
const end='BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING';
const peers='BETWEEN CURRENT ROW AND CURRENT ROW';
const curr='EXCLUDE CURRENT ROW';
const day='PARTITION BY shop ORDER BY day';
const op=day+', id';
const sum='SUM(amount)';
const count='COUNT(*)';
const avg='AVG(amount)';
const part='PARTITION BY shop';
const positives=' FILTER (WHERE amount > 0)';
const refunds=' FILTER (WHERE amount < 0)';
const w=(fn,order,frame='',filter='')=>({fn,order,frame,filter});
function expr(o,ids=false) {
  const f=ids?"GROUP_CONCAT(id, ',')":o.fn;
  return f+(o.filter?'\n '+o.filter:'')+' OVER (\n    '+o.order.replace(' ORDER BY ','\n    ORDER BY ')+(o.frame?'\n    '+o.frame.replace(' BETWEEN ',' BETWEEN\n      ').replace(' AND ','\n      AND ').replace(' EXCLUDE ','\n    EXCLUDE '):'')+'\n  )';
}
function sql(o){return 'SELECT id,\n  '+expr(o)+' AS value\nFROM ops\nORDER BY id'}
function add(group,title,goal,hint,why,right,wrong){
  tasks.push({n:tasks.length+1,group,title,goal,hint,why,answer:sql(right),initial:sql(wrong),frame:'SELECT id, '+expr(right,true)+' FROM ops ORDER BY id'});
}
add('Разминка','Две операции за день',
'Для каждой операции найдите сумму с начала истории магазина по эту операцию включительно. Внутри дня идите по возрастанию id.',
'Сравните две операции магазина А во второй день. Какая из них должна попасть в сумму для id = 2?',
'При ORDER BY day рамка по умолчанию включает весь текущий день. Для поштучного итога задайте порядок day, id и рамку ROWS до текущей строки.',
w(sum,op,'ROWS '+start),w(sum,day));
add('Разминка','Вчера и сегодня',
'Посчитайте сумму по магазину за текущий и предыдущий календарные дни вместе. Если вчера операций не было, учитывайте только сегодня.',
'Последняя запись могла быть неделю назад. Нужна дистанция по числовому day.',
'RANGE с числовой границей отступает от значения day. GROUPS отсчитывает дни, в которые что-то происходило, и перескакивает через паузы.',
w(sum,day,'RANGE BETWEEN 1 PRECEDING AND CURRENT ROW'),w(sum,day,'GROUPS BETWEEN 1 PRECEDING AND CURRENT ROW'));
add('Разминка','Сравнение с соседями',
'Найдите среднюю сумму остальных операций того же магазина в тот же день. Исключите только текущую операцию. Если других нет, верните NULL.',
'Чем отличается исключение строки от исключения всей группы равных?',
'У всех операций одного дня одинаковый ключ сортировки. EXCLUDE GROUP убирает их все, а EXCLUDE CURRENT ROW оставляет соседей. AVG пустой рамки даёт NULL.',
w(avg,day,'GROUPS '+peers+' '+curr),w(avg,day,'GROUPS '+peers+' EXCLUDE GROUP'));
module.exports={sets,schema,tasks,add,w,all,start,end,peers,curr,day,op,sum,count,avg,part,positives,refunds};
