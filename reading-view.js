"use strict";
// Passage practice is independent of single-word recall and the FSRS review queue.
let passage;
function chooseReading(){
  silence();
  const focus=mode==="reading"?setOf(passage.id):currentSet();
  const rows=themes.map((_,n)=>{
    const buttons=trio(n).map(({id})=>{
      const score=read("reading."+id,null);
      return `<button data-act="readText" data-topic="${id}">${num(Reading.ids.indexOf(id)+1)}<span lang="en">${Reading.make(id).title}<small lang="zh-Hans">${Number.isInteger(score)?"上次答对 "+score+" / 10":"10 空 · 未练习"}</small></span>${icon("right")}</button>`;
    });
    return `<details class="contents" ${n===focus?"open":""}><summary>${num(n+1)}　${setName(n)}</summary><div class="pick">${buttons.join("")}</div></details>`;
  });
  openModal("短文补全",`<p>Complete the Words · 原创练习</p>${rows.slice(focus).concat(rows.slice(0,focus)).join("")}`);
}
function startReading(id){
  closePanel();
  passage=Reading.make(id);
  render("reading");
}
function passageView(rows=null){
  let offset=0,html="";
  const {title,gaps,text,note,id}=passage;
  gaps.forEach(({start,word,prefix,answer},i)=>{
    html+=text.slice(offset,start);
    offset=start+word.length;
    if(rows){
      html+='<span class="'+(rows[i].correct?'gapGood':'gapMiss')+'">'+word+'</span>';
    }else{
      html+=`<label class="stem">${prefix}<input id="gap${i}" aria-label="第 ${i+1} 空，${prefix} 后填 ${answer.length} 个字母" placeholder="${"–".repeat(answer.length)}" style="--letters:${answer.length}" maxlength="24" autocapitalize="none" autocomplete="off" spellcheck="false" autocorrect="off" enterkeyhint="${i===gaps.length-1?"done":"next"}"></label>`;
    }
  });
  html+=text.slice(offset);
  const missed=rows?.filter(row=>!row.correct);
  main.innerHTML=`<section class="passage">
    <div class="passNav"><button data-act="readList">${icon("left")}短文目录</button><span>Complete the Words</span></div>
    <article>
      <div class="eyebrow">原创阅读　/　${num(Reading.ids.indexOf(id)+1)}</div>
      <h1 lang="en">${title}</h1>
      ${rows?`<p role="status">答对 ${10-missed.length} / 10　${missed.length?"有下划线的词需要回顾。":"全部正确！"}</p>`:
        '<p>只填缺失的字母，每条短线代表一个字母。按回车跳到下一空。</p>'}
      <form id="passForm">
        <p class="passText" lang="en">${html}</p>
        ${rows?"":'<div class="passNav"><span id="fillCount">已填 0 / 10</span><button class="primary">核对短文</button></div>'}
      </form>
      ${rows?`<div class="passNote">${note}</div>
        ${missed.length?"<h2>回看错处</h2>":""}
        ${rows.map((row,i)=>row.correct?"":`<div class="passError"><b>第 ${i+1} 空 · ${row.word}</b>${row.typed?
          spellingFeedback({kind:4,answer:row.answer,word:{id:row.word},result:{method:"typed",typed:row.typed}}):"　未填 · 应填 "+row.answer}</div>`).join("")}
        <div class="actions"><button data-act="readText" data-topic="${id}" class="secondary">再练本篇</button>
        <button data-act="readText" data-topic="${Reading.ids[(Reading.ids.indexOf(id)+1)%Reading.ids.length]}" class="primary">下一篇 ${icon("go")}</button></div>`:""}
    </article>
  </section>`;
  if(rows)return;
  const form=$("#passForm");
  const boxes=()=>gaps.map((_,i)=>$("#gap"+i));
  form.oninput=()=>{
    $("#fillCount").textContent="已填 "+boxes().filter(el=>el.value.trim()).length+" / 10";
    const confirm=$("#passConfirm");if(confirm)confirm.remove();
  };
  form.onkeydown=e=>{
    if(e.key!=="Enter"||e.isComposing)return;
    const at=boxes().indexOf(e.target);
    if(at>=0&&at<gaps.length-1){e.preventDefault();boxes()[at+1].focus()}
  };
}
function checkReading(){
  const values=passage.gaps.map((_,i)=>$("#gap"+i).value);
  const blank=values.filter(v=>!v.trim()).length;
  if(blank&&!$("#passConfirm")){
    $("#passForm").insertAdjacentHTML("beforeend",`<button class="secondary" id="passConfirm">还有 ${blank} 空未填，仍要核对</button>`);
    $("#passConfirm").scrollIntoView({block:"nearest"});
    return;
  }
  const rows=Reading.grade(passage,values);
  memory.expose(passage.id);
  save("reading."+passage.id,rows.filter(row=>row.correct).length);
  passageView(rows);
  main.focus({preventScroll:true});window.scrollTo(0,0);
}
