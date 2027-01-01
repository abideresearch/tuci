// Accent selection is independent of progress, bookmarks and spelling prompts.
const Language = (() => {
  const accents = {
    us: {name:"美音", lang:"en-US", directory:"audio/"},
    uk: {name:"英音", lang:"en-GB", directory:"audio/uk/"}
  };
  const choice = key => typeof key==="string" && Object.prototype.hasOwnProperty.call(accents,key) ? key : "us";
  function track(word, part, preference) {
    const key = choice(preference);
    const accent = accents[key];
    return {...accent, key, ipa:word.ipa?.[key], src:accent.directory+word.id+"-"+part+".mp3"};
  }
  return {accents, choice, track};
})();
if (typeof module!=="undefined") module.exports=Language;
