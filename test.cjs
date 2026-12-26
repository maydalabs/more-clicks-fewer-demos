const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const html = fs.readFileSync('index.html', 'utf8')
const data = JSON.parse(html.match(/const DATA=(.*?);/)[1])
const slides = JSON.parse(html.match(/const SLIDES=(\[.*?\]);/)[1])
const weeks = data.cohorts
test('Download and interactive cohorts agree, including attribution', () => {
  const rows = fs.readFileSync('assets/Cohorts.csv','utf8').trim().split(/\r?\n/).slice(1)
  assert.equal(rows.length,4)
  rows.forEach((row,i) => {
    const [,synthetic,,,days,channel,clicks,requests,rate] = row.split(',')
    assert.equal(synthetic,'yes')
    assert.equal(+days,7)
    const measurements = weeks[Math.floor(i/2)][channel.split(' ')[1]]
    assert.deepEqual(measurements,[+clicks,+requests])
    assert.equal(+requests*100/+clicks,+rate)
  })
})
test('Traffic mix and all 27 slider positions', () => {
  assert.deepEqual(weeks.map(w => [0,1].map(i => w.search[i]+w.social[i])),[[2000,60],[2600,50]])
  const code = html.slice(html.indexOf('function simulate(x)'), html.indexOf("mix.addEventListener('input'"))
  const el = {style:{setProperty(){}},setAttribute(){}}
  const nodes = {}
  const run = Function('total','format','mix','current','volume','$',code+';return simulate;')((w,k)=>w.search[k]+w.social[k],String,el,weeks[1],2600,id => nodes[id] ||= {...el})
  for(let x=0; x<=2600; x+=100){
    run(x)
    assert.equal(nodes.estimate.textContent,26+4*x/100)
  }
  run(1300)
  assert.equal(nodes.estimate.textContent,78)
})
test('All local assets, slides and captions are present', () => {
  assert.equal(slides.length,6)
  const paths=[...slides,...Array.from(html.matchAll(/(?:src|href|poster)="(assets\/[^"]+)"/g),m=>m[1])]
  for(const file of paths) assert.ok(fs.statSync(file).size>0)
  assert.equal(fs.readFileSync('assets/Clicks.vtt','utf8').match(/-->/g).length,20)
  assert.match(html,/assets\/Clicks\.mp4/)
})
