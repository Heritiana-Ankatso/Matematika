import test from 'node:test';import assert from 'node:assert/strict';
import {fourierLinks} from '../site/js/fourier-links.js';
test('each Fourier entry links to the other two',()=>{
 for(const lang of ['fr','en'])for(const current of ['gallery','lab','drawing']){const h=fourierLinks(current,lang);assert.ok(!/undefined|NaN|university/.test(h));for(const [id,target] of [['gallery','#gallery/fourier'],['lab','#lab/fourier-series'],['drawing','#lab/fourier-drawing']])if(id!==current)assert.ok(h.includes(target),current+' -> '+target);}
});
