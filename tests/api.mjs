// Run with node tests/api.mjs against a local populated production server.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const base=process.env.TEST_URL||'http://127.0.0.1:3000'
const coverage=JSON.parse(readFileSync('data/reports/coverage.json'))
async function request(path,body,code=200){
 const response=await fetch(base+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
 assert.equal(response.status,code,path)
 return response.json()
}
const totals=await request('/api/stats')
assert.deepEqual(totals,{states:coverage.states,uts:coverage.territories,districts:coverage.districts,places:coverage.destinations})
const regions=await request('/api/states')
assert.equal(regions.reduce((n,s)=>n+s.count,0),coverage.destinations)
const up=await request('/api/districts?state=9')
assert.ok(up.some(x=>x.name==='Agra'&&x.count>0))
const district='118'
const items=await request('/api/search',{district,categories:['monuments']})
assert.ok(items.length && items.every(x=>x.districtId===district&&x.categories.includes('monuments')))
assert.equal(items[0].id,'taj-mahal')
assert.ok((await request('/api/search',{district,date:'2026-12-18'})).every(p=>p.id!=='taj-mahal'))
assert.ok((await request('/api/search',{district,budget:100,traveller:'International'})).every(p=>p.id!=='taj-mahal'))
const q=await request('/api/guide',{q:'forts in Rajasthan'})
assert.ok(q.places.length && q.places.every(p=>p.state==='Rajasthan'&&p.categories.includes('forts')))
const plan=await request('/api/plan',{district,days:3,hours:6})
assert.equal(plan.days.length,3)
assert.ok(plan.days.every(d=>d.length<=2))
const stops=plan.days.flat()
assert.equal(new Set(stops.map(x=>x.id)).size,stops.length)
await request('/api/plan',{days:16},400)
await request('/api/save',{},401)
await request('/api/delete-trip',{},401)
await request('/api/lookup',{ids:['taj-mahal','india-gate']})
console.log('Passed database totals, district scope, interest, dates, budget, guide, planning, input validation and private route checks.')
