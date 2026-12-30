import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate} from '../app/demos/play/calculator.mjs'
import {columns,parseLog,sample} from '../app/demos/play/telemetry.mjs'
import fs from 'node:fs'

test('calculator handles the filmed key presses, expressions and invalid input',()=>{
 assert.equal(calculate('24×60'),'1440')
 assert.equal(calculate('(3 − 8) ÷ 2'),'-2.5')
 assert.equal(calculate('2+3*4'),'14')
 assert.equal(calculate('-.5 + 0.7'),'0.2')
 for(const text of ['2..45','2/0','()','4 +','NaN','a(2)','1 2','1e8']){
  assert.equal(calculate(text),'Check expression')
 }
})

test('simulated sensor data round trips through the Arduino log reader',()=>{
 const log=[columns,...sample].map(row=>row.join(',')).join('\r\n')
 assert.deepEqual(parseLog(log+'\r\n'),sample)
 assert.equal(sample[12][6],364)
 assert.equal(sample.at(-1)[6],0)
})

test('reject interrupted or malformed sensor files',()=>{
 const head=columns.join(',')
 const row='1000,20,3,4,18,100910,35'
 for(const bad of ['0,0',row,'2000,,,,,,','2000,20,3,4,NaN,100910,35','3000,20,3,4,18,100910,35,54']){
  assert.throws(()=>parseLog([head,row,bad].join('\n')))
 }
 assert.throws(()=>parseLog([head,row].join('\n')))
})

test('all live captures have a render plan and media file',()=>{
 const timing=JSON.parse(fs.readFileSync('scripts/studio/timing.json','utf8'))
 for(const [id,plan] of Object.entries(timing)){
  assert(plan.seconds>0)
  for(const key of ['tones','clicks','stills'])assert(plan[key].every(t=>t>=0&&t<plan.seconds))
  assert(fs.statSync('public/demos/'+id+'.mp4').size>0)
 }
})
