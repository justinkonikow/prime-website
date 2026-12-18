import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {transformSync} from 'esbuild';
const source=fs.readFileSync(new URL('../src/legacy/Chrome.jsx',import.meta.url),'utf8');
const start=source.indexOf('function ContactModal()');
const end=source.indexOf('// Keep campaign attribution',start);
const compiled=transformSync(source.slice(start,end),{loader:'jsx'}).code;
function harness(result){
 const effects=[],listeners={};let stateIndex=0,refIndex=0;
 const doc={body:{style:{overflow:''}},activeElement:null,addEventListener:(k,f)=>listeners[k]=f,removeEventListener:()=>{},getElementById:()=>null};
 const first={focus(){doc.activeElement=first}},last={focus(){doc.activeElement=last}};
 const dialog={querySelector:s=>s==='input'?null:first,querySelectorAll:()=>[first,last],contains:n=>n===first||n===last};
 const states=[{kind:'contact'},{},false,result];const refs=[{current:dialog},{current:null},{current:0}];
 const React={useState:()=>[states[stateIndex++],()=>{}],useRef:()=>refs[refIndex++],useEffect:f=>effects.push(f),createElement:()=>null};
 const context=vm.createContext({React,document:doc,window:{addEventListener:()=>{},removeEventListener:()=>{}}});
 vm.runInContext(compiled+';ContactModal();',context);
 effects.forEach(f=>f());return {doc,listeners,first,last};
}
test('inquiry success moves focus to remaining dialog control',()=>{
 const h=harness({ok:true});assert.equal(h.doc.activeElement,h.first);
});
test('Tab recovers focus after the previously focused form control disappears',()=>{
 const h=harness(null);h.doc.activeElement=h.doc.body;let prevented=false;
 h.listeners.keydown({key:'Tab',shiftKey:false,preventDefault(){prevented=true}});
 assert.equal(prevented,true);assert.equal(h.doc.activeElement,h.first);
 h.doc.activeElement=h.doc.body;h.listeners.keydown({key:'Tab',shiftKey:true,preventDefault(){}});assert.equal(h.doc.activeElement,h.last);
});
test('inquiry focus still wraps both ways at dialog boundaries',()=>{
 const h=harness(null);h.doc.activeElement=h.last;h.listeners.keydown({key:'Tab',shiftKey:false,preventDefault(){}});assert.equal(h.doc.activeElement,h.first);
 h.listeners.keydown({key:'Tab',shiftKey:true,preventDefault(){}});assert.equal(h.doc.activeElement,h.last);
});
