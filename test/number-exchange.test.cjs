/* node test/number-exchange.test.cjs */
'use strict';
const { readFileSync } = require('node:fs');
const path = require('node:path');
const source = readFileSync(path.join(__dirname, '../js/big-number.js'), 'utf8');


const check=(ok,message)=>{if(!ok)throw Error(message)};
const document={createElement(tag){return {tag,children:[],attributes:{},dataset:{},className:"",textContent:"",append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},get lastElementChild(){return this.children.at(-1)},setAttribute(k,v){this.attributes[k]=v},removeAttribute(k){delete this.attributes[k]},focus(){},querySelector(tag){const all=(n)=>n.children.flatMap(x=>[x,...all(x)]);return all(this).find(x=>x.tag===tag)}}}};
const btn=(label,click)=>Object.assign(document.createElement("button"),{textContent:label,click});
let quiz;
const app={registerStepQuiz(data){quiz=data},stepButton:btn,stepChoices(options,answer){const root=document.createElement("div");root.append(...options.map(n=>btn(String(n),()=>answer(n))));return root},shuffleArray(a){return [...a].reverse()},soundTap(){}};
const m={exports:{}};
new Function("window","document","module",source)({SansuApp:app},document,m);
const {exchangeTotal,applyExchange,exchangeScenarios}=m.exports;
const sums=[[98,99,100,100,100,101],[101,101,101],[101,101,101,100]];
const keys={ "tile-one":1,"tile-rod":10,"tile-fifty":50,"tile-plate":100 };
check(quiz.modes.map(q=>q.id).join(",")==="number_bundle,number_line,number_exchange","preserved modes");
quiz.modes[2].createSteps().forEach((step, j)=>{
  const scenario=exchangeScenarios[j];let checkState=scenario.start;
  const body=document.createElement("div");const got=[];
  const probe=(n)=>[n,...n.children.flatMap(probe)];
  step.render(body,{answer:(r)=>got.push(r),clearFeedback(){}});
  for(let i=0;i<sums[j].length;i++){
    const expected=sums[j][i];
    const [caption,board,controls]=body.children;
    check(exchangeTotal(checkState)===expected,"sum " + j + "/" + i);
    const displayed=probe(board).filter(n=>n.className in keys);
    check(displayed.reduce((t,n)=>t+keys[n.className],0)===expected,"area");
    check(displayed.every(n=>n.attributes["aria-label"] && n.attributes["aria-hidden"]===undefined),"tile access");
    check(!caption.textContent.includes(String(expected))&&!probe(board).some(n=>(n.attributes["aria-label"]||"").includes(String(expected))&&n.attributes["aria-label"]!=="100の いた"),"no leaked aggregate count");
    const choices=controls.children[0].children;
    check(new Set(choices.map(x=>x.textContent)).size===3,"choices");
    if(i===0){choices.find(x=>x.textContent!==String(expected)).click();check(got.at(-1)===null,"wrong answer stays on same step");}
    choices.find(x=>x.textContent===String(expected)).click();
    if(i<scenario.operations.length){
      check(controls.children.length===1&&controls.children[0].tag==="button","one operation control only");
      controls.children[0].click();
      checkState=applyExchange(checkState,scenario.operations[i]);
      if(j===0&&i===1)check(checkState.ones===10&&checkState.rods===9,"ten loose ones before carry");
      if(j===0&&i===2)check(checkState.ones===0&&checkState.rods===10,"explicit carry");
      if(j===1||j===2&&i<2)check(checkState.ones===1,"one remains during the 100 exchange");
    }else check(got.at(-1)===expected,"correct answer completes");
  }
});
const empty={ones:0,rods:0,halves:0,plates:0};
for(const op of ["remove","bundle","plate","rods","halves","whole","bad","constructor"])check(applyExchange(empty,op)===null,op);
const s={ones:1,rods:0,halves:0,plates:1};
for(const [op,inverse] of [["rods","plate"],["halves","whole"]])check(JSON.stringify(applyExchange(applyExchange(s,op),inverse))===JSON.stringify(s),op);
console.log("number exchange: 13 states, 10 operations, two reversible exchanges, quantity/area preserved");
