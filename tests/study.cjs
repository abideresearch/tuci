const fs=require("fs"),vm=require("vm"),assert=require('node:assert/strict');
const modules=['words.js','language.js','quiz.js','progress.js','study.js'];
const map=new Map();
const window={localStorage:{getItem:key=>map.get(key),setItem:(k,v)=>map.set(k,v)},scrollTo(){},addEventListener(){}};
function element(){return {classList:{toggle(){},add(){},remove(){}},style:{setProperty(){}},dataset:{},focus(){},scrollIntoView(){},pause(){},append(){},setAttribute(){},removeAttribute(){},close(){this.open=false},showModal(){this.open=true}}}
function mount(){
 const els=new Map(), events={};
 const document={querySelector:k=>{if(!els.has(k))els.set(k,element());return els.get(k)},querySelectorAll:()=>[],body:element(),createElement:element,addEventListener(n,h){events[n]=h}};
 const page=vm.createContext({document,window,localStorage:window.localStorage,setTimeout(){},clearTimeout(){},setInterval(){}});
 const run=src=>vm.runInContext(src,page);
 for(const src of modules)run(fs.readFileSync(require('node:path').join(__dirname,'..',src),'utf8'));
 const click=(act,data={})=>events.click({target:{closest:()=>({dataset:{act,...data}})}});
 const html=()=>document.querySelector('#main').innerHTML;
 const dialog=()=>document.querySelector('#modal').innerHTML;
 const goal=n=>events.submit({target:{id:"goalForm",elements:{daily:{value:n}}},preventDefault(){}});
 return {run,click,html,dialog,goal};
}
let ui=mount();
assert.match(ui.html(),/photosynthesis.webp/);
ui.click('goal');assert.match(ui.dialog(),/每日目标/);ui.goal('2');
ui.click('save');ui.click('favorites');assert.match(ui.dialog(),/photosynthesis/);ui.click('close');
ui.click('complete');ui.click('complete');assert.match(ui.dialog(),/目标已达成/);
ui.click('resume');ui.click('shuffle');assert.match(ui.html(),/乱序中/);
ui=mount();assert.match(ui.html(),/乱序中/);assert.equal(ui.run('learning.state.done.length'),2);
ui.click('quiz');
for(let i=0;i<6;i++){ui.run('questions[step].heard=true;answer(step===5?"bad":questions[step].answer)');ui.click('advance')}
assert.match(ui.html(),/5 \/ 6/);
ui=mount(); ui.click('mistakes');assert.match(ui.dialog(),/补全单词/);
ui.click('review',{pending:"true"});ui.run('answer(questions[step].answer)');ui.click('advance');assert.match(ui.html(),/1 \/ 1/);
ui.click('again');ui.click('corrected');assert.match(ui.dialog(),/累计错 1 次/);
ui.click('close');ui.click('learn');ui.click('about'); assert.doesNotMatch(ui.dialog(),/Grok|OpenAI|GitHub/);
console.log('Passed UI smoke test: setup, bookmarks, progress, shuffle, two reloads, incorrect suffix, saved retry, resolved history.');
(async()=>{
  const fakeButton=(part,key)=>({dataset:{play:part,accent:key},querySelector:()=>({}),classList:{add(){},remove(){}},setAttribute(){}});
  map.clear();ui=mount();ui.run('player.play=async()=>{}');
  for(const id of ['photosynthesis','pollination','erosion']){
    for(const a of ['uk','us','uk']){
      for(const part of ['word','daily','lecture']){
        await ui.run('play(('+fakeButton+')("'+part+'",'+(part==='word'?'"'+a+'"':'undefined')+'))');
        assert.equal(ui.run('player.src'), 'audio/'+(a==='uk'?'uk/':'')+id+'-'+part+'.mp3');
      }
    }
    ui.click('roots'); assert.match(ui.dialog(),/练一练词根/);
    ui.click('rootPractice'); assert.match(ui.html(),/词根辨义/);
    ui.run('answer("错")');ui.click('advance');ui.click('learn');ui.click('next');
  }
  ui=mount();assert.equal(ui.run('accent'),'uk');
  assert.match(ui.html(),/播放学术例句（英音）/);
  ui.click('mistakes');assert.match(ui.dialog(),/词根辨义/);
  ui.click('review',{pending:"true"});assert.equal(ui.run('questions.length'),3);
  for(let i=0;i<3;i++){ui.run('answer(questions[step].answer)');ui.click('advance')}
  ui=mount(); assert.equal(ui.run('learning.entries(false).length'),3);
  ui.click('quiz');ui.run('step=2;render("quiz");player.play=async()=>{}');
  await ui.run('play(('+fakeButton+')("word","uk"))');
  assert.equal(ui.run('player.src'), 'audio/uk/'+ui.run('questions[2].word.id')+'-word.mp3');
  assert.ok(ui.run("questions[2].heard"));
  console.log('Passed US/UK tracks, accent after reload, quiz listening, all three roots, retry and corrected history.');
})().catch(e=>{console.error(e);process.exitCode=1})
