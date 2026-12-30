import test from 'node:test';
import assert from 'node:assert/strict';
import {kind,paginate} from '../src/content/layout.ts';

const pic=(width,layout='auto')=>({width,height:100,layout});
test('ratio boundaries and page order',()=>{
  assert.deepEqual([89,90,110,111,139,140,190,191].map(w=>kind(pic(w))),
    ['portrait','square','square','landscape','landscape','spread','spread','panorama']);
  const photos=[pic(75,'portrait'),...[67,67,67,133,133,150,267,100].map(w=>pic(w))];
  const leaves=paginate(photos);
  assert.deepEqual(leaves.map(l=>l.images),[[],[0],[1],[2],[3],[4,5],[6],[7],[8],[]]);
  assert.equal(leaves.reduce((n,l)=>n+(l.wide?2:1),0),12);
});
test('manual layout takes precedence and invalid groups fail',()=>{
  assert.deepEqual(paginate([pic(70),pic(150,'landscape'),pic(150)]).map(l=>l.mode),
    ['portrait','portrait','landscape','landscape','spread']);
  assert.throws(()=>paginate([pic(60,'mixed'),pic(140)]));
  assert.throws(()=>paginate([pic(60,'pair'),pic(60,'portrait')]));
  assert.deepEqual(paginate([pic(75,'pair'),pic(77)]).map(l=>l.images),[[0],[1]]);
});
