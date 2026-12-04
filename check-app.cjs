const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'app.js'), 'utf8');
const storage = new Map();
const selectors = ['#challenge-list','#badge-list','#challenge-total','#challenge-progress-label','#badge-count','#challenge-nav-count','#challenge-dots','#leaderboard','#pledge-count','#pledge-feed','#action-total','#points-total','#streak-count','#level-label','#points-progress','#avatar','#pledge-action','#pledge-form','#char-count','#form-message','#reset-data'];
class Node {
  constructor(selector) { this.selector=selector; this.innerHTML=''; this.textContent=''; this.value=''; this.dataset={}; this.style={}; this.classes=new Set(); this.handlers={}; this.dots=[new NodeLite(),new NodeLite(),new NodeLite()]; }
  addEventListener(name, fn) { this.handlers[name]=fn; }
  querySelectorAll() { return this.dots; }
  classList={add:(x)=>this.classes.add(x),remove:(x)=>this.classes.delete(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};
  set textContent(value) { this._text=String(value); }
  get textContent() { return this._text || ''; }
  reportValidity(){ return true; }
  reset(){ nodes.get('#pledge-name').value=''; nodes.get('#pledge-action').value=''; }
}
class NodeLite { classList={toggle:(name,on)=>{this.done=on;}}; }
const nodes = new Map();
for(const s of selectors) nodes.set(s,new Node(s));
for(const s of ['#pledge-name','#pledge-action','#challenge-list']) if(!nodes.has(s)) nodes.set(s,new Node(s));
nodes.get('#challenge-dots').dots=[new NodeLite(),new NodeLite(),new NodeLite()];
global.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
global.document={querySelector:s=>nodes.get(s)};
global.window={confirm:()=>true};
const run=()=>vm.runInNewContext(source,global,{filename:'app.js'});
run();
assert.equal(nodes.get('#action-total').textContent,'0');
assert.match(nodes.get('#pledge-feed').innerHTML,/first one here/);
nodes.get('#pledge-name').value='Ari';
nodes.get('#pledge-action').value='<bring a bottle & reuse>';
nodes.get('#pledge-form').handlers.submit({preventDefault(){},currentTarget:nodes.get('#pledge-form')});
assert.equal(nodes.get('#action-total').textContent,'1');
assert.match(nodes.get('#pledge-feed').innerHTML,/&lt;bring a bottle &amp; reuse&gt;/);
assert.equal(nodes.get('#points-total').textContent,'10');
const clickChallenge=id=>nodes.get('#challenge-list').handlers.click({target:{closest:()=>({dataset:{challenge:id}})}});
clickChallenge('reusables');
assert.equal(nodes.get('#challenge-total').textContent,'1');
assert.equal(nodes.get('#points-total').textContent,'30');
assert.match(nodes.get('#badge-list').innerHTML,/Everyday Hero/);
clickChallenge('reusables');
assert.equal(nodes.get('#points-total').textContent,'30','one-time reward must not repeat');
const saved=JSON.parse(storage.get('planetpulse.v1'));
assert.equal(saved.pledges.length,1);
assert.deepEqual(saved.completed,['reusables']);
// Re-run as a page reload against the same browser storage.
for(const n of nodes.values()){ n.innerHTML=''; n.textContent=''; n.classes.clear(); }
run();
assert.equal(nodes.get('#action-total').textContent,'1');
assert.equal(nodes.get('#challenge-total').textContent,'1');
assert.equal(nodes.get('#points-total').textContent,'30');
assert.match(nodes.get('#leaderboard').innerHTML,/Ari/);
nodes.get('#reset-data').handlers.click();
assert.equal(storage.has('planetpulse.v1'),false);
assert.equal(nodes.get('#action-total').textContent,'0');
storage.set('planetpulse.v1','not valid JSON');
for(const n of nodes.values()){ n.innerHTML=''; n.textContent=''; n.classes.clear(); }
run();
assert.equal(nodes.get('#action-total').textContent,'0');
console.log('PASS: initial state, pledge form/feed, escaped input, one-time rewards/badge, leaderboard, LocalStorage reload/reset, and malformed-storage recovery.');
