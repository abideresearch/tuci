// Editorial input stays in the repository. Only the searchable catalog and
// validated lesson slices are published by the static build.
const {createHash}=require("node:crypto"),fs=require("node:fs"),path=require("node:path");
const Voice=require("../voice.js");
const digest=s=>createHash("sha256").update(s).digest("hex");
function pack(course,words,readings,groups){
  course=require("./profiles.cjs").configure(course);
  if(course.schema!==2||!/^[a-z][a-z0-9-]{0,63}$/.test(course.id)||
    !Number.isInteger(course.packSize)||course.packSize<1||course.packSize>100||
    !Number.isInteger(course.defaultGoal)||course.defaultGoal<1||!course.rights||
    !course.accents.includes(course.defaultAccent)||!course.roundSkills.length||
    !course.roundSkills.every(k=>Number.isInteger(k)&&k>=0&&k<=8)||
    new Set(course.roundSkills).size!==course.roundSkills.length)throw Error("Invalid course settings");
  const ids=groups.flatMap(g=>g.ids);
  if(!words.length||ids.length!==words.length||new Set(ids).size!==ids.length||
    words.some((w,i)=>ids[i]!==w.id||!/^[a-z][a-z-]{0,63}$/.test(w.id)||Object.hasOwn(Object.prototype,w.id)))throw Error("Invalid course index");
  const output=new Map(),pages=[];
  const catalog=words.map(({id,zh,synonyms,subject,field,focus,image,definition,visual,family})=>
    ({id,zh,synonyms,subject,field,focus,image,definition,visual,title:readings[id]?.title,familyTerms:family?.map(([term])=>term)}));
  for(let i=0;i<words.length;i+=course.packSize){
    const rows=words.slice(i,i+course.packSize).map(w=>[w,readings[w.id]||null]);
    const data=JSON.stringify({course:course.id,rows})+"\n";
    const sha=digest(data),file="packs/"+course.id+"-"+String(pages.length).padStart(3,"0")+".json";
    pages.push({file,sha});
    output.set(file,data);
  }
  const starter=words.find(w=>w.id==="glacier")||words[0];
  const entry={course,pages,catalog,groups,starter};
  output.set("catalog.js","// Generated from the course sources. Rebuild with node tests/offline-list.cjs --write\nconst collection="+JSON.stringify(entry)+";\n");
  return output;
}
// Use the same whole-word matcher for build-time and spoken feedback.
// Check lexical roots separately. Bound affixes such as -tion are not words.
function leak(w,text){
  const m=Voice.evaluate(w.id,"",text,w.family);
  if(m.detected||m.variant||m.related)return m.related||w.id;
  const query=Voice.normalized(text);
  const parts=w.roots?.parts||[];
  if(parts.length>1)for(const [part] of parts){
    if(!/^[a-z]{4,}$/.test(part))continue;
    if(query.includes(part)||Voice.variants(part).some(s=>query.includes(s)))return part;
  }
  return null;
}
function attach(words){
  const rows=fs.readFileSync(path.join(__dirname,"transfer.tsv"),"utf8").trim().split(/\r?\n/);
  if(rows.length!==words.length)throw Error("Expected one transfer task per word");
  const used=new Set(),hints=new Set();
  return words.map((w,i)=>{
    const fields=rows[i].split("|");
    const [id,q,a,stem]=fields;
    const tokens=s=>Voice.normalized(s).join(" ");
    if(fields.length!==4||!stem||!a||!q||/[<>]/.test(stem))throw Error("Check transfer row: "+w.id);
    const clue=leak(w,q)||leak(w,stem);
    if(clue)throw Error("Transfer clue exposes "+w.id+" via "+clue);
    const parts=stem.split("…");
    if(parts.length!==2||parts.some(s=>!tokens(s))||tokens(stem).split(" ").length<3||
       (tokens(a)+" ").startsWith(tokens(stem)+" ")||hints.has(tokens(stem)))
      throw Error("Check transfer hint: "+w.id);
    hints.add(tokens(stem));
    if(w.id!==id||!q.endsWith("?")||q.toLowerCase().includes(id)||!new RegExp("\\b"+id+"\\b","i").test(a)||
       used.has(q)||/[<>]/.test(q+a)||[w.discussion.ask,w.discussion.sample,...w.daily,...w.lecture].some(s=>s===a||s===q))
      throw Error("Check transfer task: "+w.id);
    used.add(q);
    return {...w,transfer:[q,a,stem]};
  });
}
function build(write=false){
  const root=path.resolve(__dirname,"..");
  const files=pack(require("../course.json"),attach(require("../words.js")),require("../reading.js").library,require("../deck-index.js").groups.map((g,n)=>({...g,hints:require("./hints.json")[n]})));
  for(const [name,value] of files){
    const file=path.join(root,name);
    if(write){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,value)}
    else if(fs.readFileSync(file,"utf8")!==value)throw Error("Rebuild content: "+name);
  }
  return [...files.keys()];
}
module.exports={build,pack,attach,leak};
