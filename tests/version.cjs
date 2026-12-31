// Keep a machine-checked inventory without changing the project's protected README.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const deck=require("../words.js"),groups=require("../deck-index.js").create(deck),reading=require("../reading.js");
const packageData=require("node:vm").runInNewContext(require("./offline-list.cjs")+"PACKAGE");
const files=Object.keys(packageData.files);
const counts=[
  ["Words",deck.length],["Study sets",groups.themes.length],
  ["Readings",reading.ids.length],["Reading gaps",reading.ids.reduce((n,id)=>n+reading.make(id).gaps.length+reading.make(id,1).gaps.length,0)],
  ["Context prompts",deck.reduce((n,w)=>n+w.contexts.length,0)],
  ["Word completion prompts",deck.reduce((n,w)=>n+w.passages.length,0)],
  ["Plates",files.filter(f=>f.endsWith(".webp")).length],["Audio clips",files.filter(f=>f.endsWith(".mp3")).length],
  ["Offline files",files.length]
];
const md=`# Tuci · release ${packageData.release}

[Study online](https://abideresearch.github.io/tuci/)

| Content | Count |
| --- | ---: |
${counts.map(([k,v])=>"| "+k+" | "+v+" |").join("\n")}

The first launch imports prior progress on the same browser and site. Older builds continue to use their own copy. The two copies do not sync. Backups are additive and keep existing schedules and corrections on conflicts.

Regenerate after the offline manifest with \`node tests/version.cjs --write\`. Run \`sh tests/run.sh\` to check the inventory.
`;
const file=path.join(__dirname,"../VERSION.md");
if(process.argv.includes("--write"))fs.writeFileSync(file,md);
else assert.equal(fs.readFileSync(file,"utf8"),md,"Regenerate VERSION.md");
