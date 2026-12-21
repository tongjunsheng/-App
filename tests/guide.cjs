const assert=require('node:assert/strict'),fs=require('node:fs');
const {split,rate,courses}=require('../tour/lessons.js');
assert.equal(courses.length,6);
assert.equal(new Set(courses.map(c=>c.id)).size,courses.length);
for(const deck of courses){
  assert.equal(deck.lines.length,5);
  for(const l of deck.lines) {
    assert.equal(split(l.zh)[0].easy,l.easy);
    assert(l.full&&l.zh&&l.key&&l.meaning);
  }
}
assert.equal(split('大家好，欢迎来到北京！今天我将带领大家参观拥有六百多年历史的故宫。请跟我来。').filter(x=>x.easy).length,3);
assert.equal(split('新的讲稿。')[0].easy,'');
assert.equal(split('你好｜Hello!｜Good morning!')[0].full,'Good morning!');
let n=1700000000000,day=86400000;
let first=rate(null,'solo',n);
assert.equal(first.due,n+day);
assert.equal(rate(first,'solo',n+1).due,n+day);
let second=rate(first,'solo',first.due);
assert.equal(second.due,n+4*day);
assert.equal(rate(second,'again',n).due,n+600000);
assert.equal(rate(second,'hint',n).due,n+3600000);
assert.equal(rate(rate(first,'again',n),'solo',n).step,1);
for(const f of ['lessons','guide','reader'])new Function(fs.readFileSync(__dirname+'/../tour/'+f+'.js','utf8'));
console.log('PASS: 6 decks, 30 bilingual pairs, splitting, labels, scheduling and retries')
