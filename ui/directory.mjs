export function mount(app){
const Sources=app.course.evidence==="toefl"?app.Sources:undefined;
function setBar(n,area){
  const arrow=(delta,iconName,label)=>`<button type="button" class="round" data-act="changeSet" data-area="${area}" data-set="${(n+delta+app.themes.length)%app.themes.length}" aria-label="${label}">${app.icon(iconName)}</button>`;
  return `<div class="setBar">${arrow(-1,"left","上一组")}<span aria-live="polite">${app.num(n+1)} / ${app.themes.length}　<b>${app.setName(n)}</b></span>${arrow(1,"right","下一组")}</div>`;
}
function sourceButton(w){
  if(app.course.evidence!=="toefl")return "";
  if(typeof Sources==="undefined")return "";
  const level=Sources.entries[w.id].level;
  return `<button class="sourceLink" data-act="sources" aria-haspopup="dialog" aria-label="查看选词依据，${level} · ${Sources.labels[level]}">
    <b>${level}</b>${Sources.labels[level]} · 出处${app.icon("right")}</button>`;
}
function sourceFilters(){
  if(app.course.evidence!=="toefl")return "";
  if(typeof Sources==="undefined")return "";
  return `<div class="sourceFilters" role="group" aria-label="按选词依据筛选">
    <button data-act="filterSources" data-level="" aria-pressed="true">全部</button>
    <button data-act="filterSources" data-level="recent" aria-pressed="false">2026 版用词 <small>${app.words.filter(w=>Sources.lookup(w.id).current).length}</small></button>
    ${Object.entries(Sources.labels).map(([level,label])=>
      `<button data-act="filterSources" data-level="${level}" aria-pressed="false"><b>${level}</b>${label} <small>${app.words.filter(w=>Sources.entries[w.id].level===level).length}</small></button>`
    ).join("")}</div>
    <div class="sourceSelect">
      <select id="skillFilter" aria-label="按 ETS 练习筛选"><option value="">ETS 练习 · 全部</option>
        ${["阅读","听力","口语","写作"].map(k=>`<option value="${k}">${k}用例</option>`).join("")}</select>
      <select id="bandFilter" aria-label="按学术词族频次筛选"><option value="">学术词频 · 全部</option>
        ${["1–3","4–6","7–10"].map(k=>`<option value="${k}">AWL 第 ${k} 表</option>`).join("")}</select>
    </div>
    <p class="sourceHelp">按已标注的用例筛选。AWL 按学术词族频次分表，第 1 表最常见。点词卡上的「出处」了解分级。</p>`;
}
const levelGuide={
  S:"ETS 练习直接考查词义或拼写",
  A:"ETS 练习中用到这个词义",
  B:"学术词表 AWL 收录了该词形",
  C:"帮助理解特定学科的概念"
};
const skillPractice={
  阅读:"在例句里找出和这个词搭配的词。",
  听力:"听讲座例句，抓住这个词前后的信息。",
  口语:"试着用这个搭配举一个例子。",
  写作:"用这个搭配写一句话，说明原因或结果。"
};
function sourceDetails(w){
  const s=Sources.lookup(w.id), book=Sources.books[s.reference], awl=Sources.awl;
  const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  const pdf=(doc,page,label="PDF")=>link(doc.url+"#page="+page,`${label} 第 ${page} 页`);
  const record=r=>{
    const d=Sources.docs[r.doc], t=r.target;
    return `<li><div class="sourceLine"><strong>${r.kind}</strong><span lang="en">${Object.keys(r.forms).join(" · ")}</span></div>
      <p>${r.note}</p><small>ETS · ${d.title} · ${d.edition}（©${d.year}）</small>
      <div class="citeLinks">${pdf(d,r.page)}${t?`<span>模块 ${t.module} · 第 ${t.question} 题</span>${pdf(d,t.answerPage,"答案")}`:""}</div></li>`;
  };
  const example=s.hits.find(r=>r.target)||s.hits[0], [phrase,meaning]=w.phrases[0];
  const focus=w.focus||example?.skill||"听力";
  const why={
    S:example?.kind.includes("补全")?`练习里要拼出 <b lang="en">${Object.keys(example.forms)[0]}</b>，留意词尾。`:"读懂摄影史语境，判断 innovation 与哪个选项意思最接近。",
    A:example?`ETS ${example.skill}用例 · ${example.note}`:"",
    B:s.why,
    C:s.why
  }[s.level];
  app.openModal("为什么学这个词",`<section class="sourceInfo">
    <div class="sourceIntro"><div class="sourceLine"><strong lang="en">${w.id}</strong><span>${s.level} · ${Sources.labels[s.level]}</span></div>
      <p>${app.chinese?s.sense:w.definition}</p></div>
    <p class="whyLearn">${why}</p>
    <div class="practiceCue"><b lang="en">${phrase}</b>${app.chinese?" · "+meaning:""}
      <small>练${focus} · ${skillPractice[focus]}</small></div>
    ${s.awl?`<p class="wordBand">学术词频 · AWL 第 ${s.awl.sublist} 表 <small>按词族分 10 表，第 1 表最常见</small></p>`:""}
    <details><summary>查看出处${s.skills.length?" · ETS "+s.skills.join("、"):""}${s.awl?" · AWL":""}${!s.hits.length&&book?" · 学科延伸":""}</summary>
      ${s.hits.length?`<ul>${s.hits.map(record).join("")}</ul>`:""}
      ${s.awl?`<p lang="en">${awl.title} (${awl.year})</p>
        <p>子表 ${s.awl.sublist} · ${s.awl.head} 词族 · ${w.id}</p>
        <div class="citeLinks">${pdf(awl,s.awl.page)}${link(awl.landing,"惠灵顿维多利亚大学")}</div>
        <small>按学术语料中的词族频次分表，未区分词义。</small>`:""}
      ${book?`<p>延伸阅读 · ${link(book.url,book.title)}</p>`:""}
    </details>
    <div class="levelGuide" aria-label="选词依据">
      ${Object.entries(levelGuide).map(([key,text])=>`<div ${s.level===key?'aria-current="true"':""}><b>${key}</b>
        <strong>${Sources.labels[key]}</strong><span>${text}</span>${s.level===key?"<em>本词</em>":""}</div>`).join("")}
    </div>
    <small>图词独立分级，仅说明选词依据，不代表难度或考频。</small>
  </section>`);
}
app.visibleRows=undefined;
function markVisible(ids,side="both"){
  const exposed=new Set(ids);
  const active=app.mode==="paper"?app.questions:[app.inPlace,app.rootQuiz,app.mode==="quiz"?app.questions[app.step]:null];
  for(const q of active){
    if(!q||q.result||!exposed.has(q.word.id))continue;
    if(side==="both"||(side==="en")!==[0,6].includes(q.kind))q.exposed=true;
  }
  if(side!=="zh")app.memory.exposeMany(ids,true);
}
function watchRows(scope){
  app.visibleRows?.disconnect();
  const rows=[...scope.querySelectorAll("[data-index]")];
  if(!rows.length)return;
  const mark=els=>markVisible(els.map(el=>app.words[Number(el.dataset.index)].id));
  if(!window.IntersectionObserver)return mark(rows.filter(el=>{
    const r=el.getBoundingClientRect();return r.bottom>0&&r.top<window.innerHeight;
  }));
  const observer=new IntersectionObserver(entries=>{
    if(app.visibleRows!==observer||!app.modal.open)return;
    const visible=entries.filter(e=>e.isIntersecting).map(e=>e.target);
    if(!visible.length)return;
    visible.forEach(el=>observer.unobserve(el));
    app.transact(()=>mark(visible));
  });
  app.visibleRows=observer;
  rows.forEach(el=>observer.observe(el));
}
function filterDirectory(level){
  const input=app.$("#deckSearch");
  if(level!==undefined){
    if(level===""){
      app.$("#skillFilter").value="";
      app.$("#bandFilter").value="";
    }
    input.dataset.level=level;
    app.modal.querySelectorAll("[data-level]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.level===level));
  }
  const grade=input.dataset.level, query=(input.value||"").trim().toLowerCase();
  const skill=app.$("#skillFilter")?.value, band=app.$("#bandFilter")?.value;
  const active=!!(grade||query||skill||band);
  app.$("#chapters").hidden=active;
  const found=active?searchDeck(query).filter(w=>{
    if(!grade&&!band&&!skill)return true;
    const s=Sources.lookup(w.id);
    return (!grade||(grade==="recent"?s.current>0:s.level===grade))&&
      (!skill||s.hits.some(r=>r.skill===skill&&(grade!=="recent"||Sources.docs[r.doc].edition==="2026 版")))&&(!band||s.band===band);
  }):[];
  app.$("#matches").innerHTML=!active?"":found.length?found.map(w=>
    `<button data-index="${app.words.indexOf(w)}"><img alt="" loading="lazy" width="42" height="42" src="${app.plateURL(w)}"><span lang="en">${w.id}</span><small>${app.languageMode==="challenge"?w.field:w.zh}${typeof Sources==="undefined"?"":" · "+Sources.entries[w.id].level}</small></button>`
  ).join(""):'<p class="directoryNote">没有匹配的词，试试「全部」或缩短关键词。</p>';
  watchRows(app.$("#matches"));
}
function directory(){
  const learned=w=>!!app.memory.get(w.id)?.learned;
  const sets=app.themes.map((_,n)=>{
    const group=app.trio(n), count=group.filter(learned).length;
    const first=n===app.currentSet()?app.words[app.index]:group.find(w=>!learned(w))||group[0];
    return `<button class="chapter" data-index="${app.words.indexOf(first)}" aria-current="${n===app.currentSet()}">
      <img loading="lazy" src="${app.plateURL(group[0])}" width="56" height="56" alt="">
      <span><small>${app.num(n+1)} · ${count===group.length?"已学完":"已学 "+count+" / "+group.length}</small><b>${app.setName(n)}</b></span></button>`;
  });
  app.openModal(app.course.collection,`<p class="directoryNote">共 ${app.themes.length} 组 · 已学 ${app.words.filter(learned).length} / ${app.words.length} 词</p>
    <input type="search" id="deckSearch" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="搜索英文、中文或主题" aria-label="搜索图册">
    ${sourceFilters()}<div id="matches" aria-live="polite"></div><div id="chapters" class="chapters">${sets.join("")}</div>`,true);
  app.$("#deckSearch").oninput=()=>filterDirectory();
  for(const id of ["#skillFilter","#bandFilter"]){
    const el=app.$(id);
    if(el)el.onchange=()=>filterDirectory();
  }
}
function searchDeck(query){
  return app.words.filter((w,i)=>[w.id,w.zh,...w.synonyms,w.subject,app.themes[app.groupIndex(i)],w.field].some(s=>s.toLowerCase().includes(query)))
    .sort((a,b)=>Number(b.id.startsWith(query))-Number(a.id.startsWith(query)));
}
function list(favorites) {
  if(!favorites)return directory();
  const items = app.learning.state.order.map(id=>{
    const i=app.positions.get(id), w=app.words[i];
    if(!app.saved.has(w.id))return "";
    return `<button class="entry" data-index="${i}"><img src="${app.plateURL(w)}" width="60" height="60" alt=""><span>${w.id}<small>${w.zh}${app.learning.state.done.includes(w.id)?" · 今日已学":""}</small></span>${app.icon(i===app.index && app.mode==="learn"?"tick":"right")}</button>`;
  });
  app.openModal("生词本",items.join("") || "<p>点击单词旁的书签，就能把它放进生词本。</p>");
  watchRows(app.modal);
}
Object.assign(app,{setBar, sourceButton, sourceFilters, levelGuide, skillPractice, sourceDetails, markVisible, watchRows, filterDirectory, directory, searchDeck, list});
}
