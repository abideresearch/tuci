// Extra practice views use the same deck, attempt journal and playback controls.
const contrasts=[
  ["叶片制造糖","花粉到达柱头","土壤或岩石被带走"],
  ["种子开始生长","种子离开母株","有机物被分解"],
  ["液态水进入空气","水蒸气形成液滴","雨雪等落到地表"],
  ["陆地上缓慢流动的冰体","漂在水上的冰块","沿山坡急速下滑的雪"],
  ["喷发物堆积形成的山体","熔岩或火山灰喷出的过程","顶端的碗状凹陷"],
  ["外表融入环境","季节性地换地方","降低代谢度过冬季"],
  ["追捕的一方","被捕食的一方","生物生活的环境"],
  ["保存下来的生物遗迹","沉降并堆积的颗粒","揭露地下遗存的过程"],
  ["使苹果落向地面的引力","阻碍接触面相对滑动","磁铁吸引铁的现象"],
  ["天体运行的路径","天体遮挡造成的现象","天空中划定的区域"]
];
const preferences=[
  ["assist","辅助","同时显示中英文释义和例句。"],
  ["immerse","沉浸","先读英文，按需查看中文。"],
  ["challenge","挑战","隐藏词卡翻译，回想时不提供提示，答错后再看解释。"]
];
const legacySite="https://abideresearch.github.io/tuci/";
const cloudSite="https://tucicards.abideinhim7777777.workers.dev/";
const onCloud=window.location?.origin===cloudSite.slice(0,-1);
const official=onCloud?cloudSite:legacySite;
function practiceTools(w){
  const n=groupIndex(words.indexOf(w));
  return `<section class="studio" aria-label="延伸练习">
    <button data-act="describe">${icon("mic")}看图说英语</button>
    <button data-act="contrast" data-n="${n}">${icon("layers")}对比辨析</button>
    <button data-act="languages">${icon("translate")}${preferences.find(p=>p[0]===languageMode)?.[1]||"辅助"}模式</button>
    <button data-act="shareSet">${icon("link")}分享挑战</button></section>`;
}
function languageSettings(){
  openModal("学习模式",`<div class="pick">${preferences.map(([key,title,desc])=>
    `<button data-act="setLanguage" data-key="${key}"><span>${title}<small>${desc}</small></span>${icon(key===languageMode?"tick":"right")}</button>`).join("")}</div>`);
}
function practiceChoices(){
  return [["light","target","轻量复习","最多 3 题，先复测到期词，再补弱项"],["transfer","book","换个语境","用新句子回忆本组单词"],["contrast","layers","易混辨析","读情境，辨别两个相关概念"],["forms","plant","词形运用","看句法线索，写出相关词形"],["listening","speaker","听音写词","只听发音，拼写本组单词"]].map(([type,ico,title,desc])=>
    `<button data-act="mini" data-type="${type}">${icon(ico)}<span>${title}<small>${desc}</small></span>${icon("right")}</button>`).join("");
}
function mini(type,group=trio()){
  closePanel();
  if(type==="light")return lightRound();
  const k={contrast:8,transfer:1,forms:7,listening:2,challenge:1}[type];
  begin(quizEngine.shuffle(group).map(w=>quizEngine.question(w,k,k===8?Math.floor(Math.random()*2):0)),type);
}
function comparePlates(n){
  const group=groupAt(words,n);
  markVisible(group.map(w=>w.id));
  openModal(themes[n]+" · 辨析",`<div class="compare">${group.map((w,i)=>
    `<button data-index="${words.indexOf(w)}"><img alt="" width="152" height="152" src="${plateURL(w)}">
    <span><b lang="en">${w.id}</b>${languageMode==="challenge"?w.definition:(contrasts[n]?.[i]||w.visual)}</span></button>`).join("")}</div>
    <button class="quickLink" data-act="pairTest" data-n="${n}">易混辨析 · ${group.length} 组相关概念</button>
    <button class="primary wide" data-act="compareTest" data-n="${n}">合上图，换个语境练习 ${icon("go")}</button>`,true);
}
function shareSet(group=trio()){
  if(group.length>3)group=[words[index],...group.filter(w=>w!==words[index])].slice(0,3);
  const v=group.map(w=>words.indexOf(w)+1).join("-");
  const url=official+"#try="+v;
  openModal("邀请朋友挑战",`<p>不看图，能在三个新句子里写出这组单词吗？</p>
    <p class="smallNote">只分享题组，不附带成绩、错词或录音。</p>
    <input id="shareURL" class="shareURL" aria-label="挑战链接" readonly value="${url}">
    <button class="primary wide" data-act="copyURL">复制三词挑战链接</button><p id="copied" role="status"></p>`);
}
async function copyURL(){
  const field=$("#shareURL"),status=$("#copied");
  try{await navigator.clipboard.writeText(field.value);status.textContent="链接已复制，可以发给朋友了。"}
  catch{field.focus();field.select();status.textContent="链接已选中，请长按复制。"}
}
let sharedHash="";
function sharedStart(){
  const hash=window.location?.hash||"";
  if(!/^#try=\d{1,3}-\d{1,3}-\d{1,3}$/.test(hash))return false;
  const group=hash.slice(5).split("-").map(i=>words[Number(i)-1]);
  if(!group.every(Boolean)||new Set(group).size!==3)return false;
  sharedHash=hash;
  window.history?.replaceState(null,"",window.location.pathname+window.location.search);
  mini("challenge",group);
  return true;
}
function weeklyReport(log=journal.week()){
  const events=log.filter(e=>words.some(w=>w.id===e.id));
  const count=f=>new Set(events.filter(f).map(e=>e.id)).size;
  const skills=[["辨析",[8]],["词根",[5]],["词义",[0,6]],["听写",[2]],["独立拼写",[3]],["语境",[1]],["词形",[7]],["补全",[4]]];
  const results=skills.map(([title,keys])=>{
    const latest=new Map();
    for(const e of events)if(e.type==="answer"&&keys.includes(e.kind))latest.set(e.id,e);
    const hits=[...latest.values()].filter(e=>e.eligibleForCorrection??(e.correct&&!e.assisted&&e.method!=="self"&&(e.independent||[0,5,8].includes(e.kind)))).length;
    return {title,hits,total:latest.size};
  });
  const note=results.filter(r=>r.total>r.hits).sort((a,b)=>a.hits/a.total-b.hits/b.total)[0];
  const days=count(e=>e.delayed);
  const week=Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(d.getDate()-6+i);
    const items=events.filter(e=>Progress.calendar(new Date(e.time))===Progress.calendar(d));
    const total=new Set(items.filter(e=>["answer","learn","describe","voice","passage"].includes(e.type)).map(e=>e.id)).size;
    return {total,label:i===6?"今天":(d.getMonth()+1)+"/"+d.getDate()};
  });
  const peak=Math.max(1,...week.map(x=>x.total));
  const sections=events.filter(e=>e.type==="passage");
  const repeat=events.filter(e=>e.type==="voice"&&e.blind&&e.mode==="clip").length;
  return `<section class="week"><div class="weekTop"><h2>近七天</h2><span>学过 ${count(e=>e.type==="learn")} 词 · 隔天独立答对 ${days} 词</span></div>
    <div class="days" aria-label="每日练习词数">${week.map(d=>`<div><b>${d.total}</b><i style="height:${3+Math.round(d.total*34/peak)}px"></i><span>${d.label}</span></div>`).join("")}</div>
    <div class="skillsGrid">${results.map(({title,hits,total})=>`<div><span>${title}</span><strong>${total?hits+" / "+total:"未测"}</strong>
      <progress max="${total||1}" value="${hits}" aria-label="${title}"></progress></div>`).join("")}</div>
    <p>${note?"下次建议先练「"+note.title+"」。":"下次可以在新语境里试一试。"}</p>
    <p class="spokenCount">看图口述 ${events.filter(e=>e.type==="describe").length} 次 · 听后复述 ${repeat} 次 · 短文 ${sections.length} 篇次</p>
    <small>每项按每词最近一次作答统计。分子为未用提示的正确词数，分母为测试词数。辨析、词根及部分词义为选择题。口述和复述只统计录音次数。柱形图按天统计练过的不同单词。</small>
    <button data-act="listSheet">一页速览 ${icon("right")}</button>
    <button data-act="weak">针对弱项练习 ${icon("right")}</button></section>`;
}
function lightRound(){
  closePanel();
  const rows=new Map();
  const take=(w,k)=>{if(rows.size<3&&!rows.has(w.id))rows.set(w.id,quizEngine.question(w,k))};
  for(const w of memory.due()){
    const r=memory.get(w.id);
    take(w,r.skills[1]==="待复习"?1:r.skills[3]==="待复习"?3:Math.random()<0.5?1:3);
  }
  for(const w of quizEngine.shuffle(words)){
    const k=[2,7,8,1,3,4,0,5,6].find(i=>["待复习","提示后答对"].includes(memory.get(w.id)?.skills[i]));
    if(k!==undefined)take(w,k);
  }
  for(const w of memory.recent(learning.state.done))take(w,3);
  if(!rows.size)for(const w of quizEngine.shuffle(trio()))take(w,1);
  begin([...rows.values()],"light");
}
function weakRound(){
  const rows=words.flatMap(word=>{
    const r=memory.get(word.id);
    const kind=[2,7,8,1,3,4,0,5,6].find(i=>["待复习","提示后答对"].includes(r?.skills[i]));
    return kind===undefined?[]:[{word,kind}];
  });
  if(!rows.length)return toast("还没有需要巩固的题型，先做一次无图自测吧。");
  begin(quizEngine.shuffle(rows).slice(0,3).map(({word,kind})=>quizEngine.question(word,kind,1)),"review");
}
let sheetPage=0,mask="zh",onlyErrors=false,sheetOrder=[];
function quickList(reset=false){
  if(reset){
    onlyErrors=false;sheetOrder=learning.state.order.slice();
    sheetPage=mode==="paper"?(paperTen?paperSet:convert(paperSet,true)):Math.floor(sheetOrder.indexOf(words[index].id)/10);
    mask="zh";
  }
  const missed=new Set(learning.entries().map(r=>r.word.id));
  const ids=sheetOrder.filter(id=>!onlyErrors||missed.has(id)),pages=Math.max(1,Math.ceil(ids.length/10));
  sheetPage=(sheetPage+pages)%pages;
  const pageIds=ids.slice(sheetPage*10,sheetPage*10+10);
  markVisible(pageIds,mask==="zh"?"en":"zh");
  const rows=pageIds.map(id=>{
    const w=words.find(w=>w.id===id);
    return `<button class="quickRow" data-act="flip" data-word="${id}"><span lang="en">${mask==="zh"?id:"••••"}</span><span>${mask==="en"?w.zh:"点击揭晓"}</span></button>`;
  });
  openModal("一页速览",`<div class="quickNav">
    <button data-act="mask">${mask==="zh"?"改遮英文":"改遮中文"}</button>
    <button data-act="listMix">重排</button><button data-act="onlyErrors" aria-pressed="${onlyErrors}">只看错词</button></div>
    ${rows.join("")||"<p>当前没有待订正的错词。</p>"}
    <div class="setBar"><button data-act="listBack">上一页</button>${sheetPage+1} / ${pages}<button data-act="listNext">下一页</button></div>`);
}
function practiceAction(b){
  const {act,key,n,type}=b.dataset;
  switch(act){
    case "languages":languageSettings();break;
    case "setLanguage":languageMode=key;chinese=key==="assist";save("languageMode",key);save("chinese",chinese);closePanel();render("learn",false);break;
    case "mini":mini(type);break;
    case "contrast":comparePlates(Number(n));break;
    case "pairTest":mini("contrast",groupAt(words,Number(n)));break;
    case "compareTest":mini("transfer",groupAt(words,Number(n)));break;
    case "describe":speak("describe");break;
    case "shareRound":shareSet(questions.map(q=>q.word));break;
    case "shareSet":shareSet();break;
    case "copyURL":copyURL();break;
    case "weak":weakRound();break;
    case "listSheet":quickList(true);break;
    case "listNext":sheetPage++;quickList();break;
    case "listBack":sheetPage--;quickList();break;
    case "mask":mask=mask==="zh"?"en":"zh";quickList();break;
    case "onlyErrors":onlyErrors=!onlyErrors;sheetPage=0;quickList();break;
    case "listMix":sheetOrder=quizEngine.shuffle(sheetOrder);sheetPage=0;quickList();break;
    case "flip":{
      const w=words.find(w=>w.id===b.dataset.word);
      markVisible([w.id]);
      const open=b.dataset.open!=="true";
      b.dataset.open=String(open);
      b.children[0].textContent=open||mask==="zh"?w.id:"••••";
      b.children[1].textContent=open||mask==="en"?w.zh:"点击揭晓";
      break;
    }
    default:return false;
  }
  return true;
}
