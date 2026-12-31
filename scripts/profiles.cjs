// Defaults for separate editions. These profiles contain no course material.
const profiles={
  academic:{goal:3,skills:[0,1,2,3,4,5],accent:"us",recognition:true},
  primary:{goal:3,skills:[0,2,3],accent:"us"},
  secondary:{goal:5,skills:[0,1,2,3,5],accent:"us"},
  ielts:{goal:5,skills:[0,1,2,3,7,8],accent:"uk",recognition:true},
  scripture:{goal:3,skills:[0,1,2,3,5],accent:"us",recognition:true}
};
function configure(course){
  const p=Object.hasOwn(profiles,course.profile)&&profiles[course.profile];
  if(!p)throw Error("Unknown learning profile");
  if(course.evidence==="toefl"&&course.id!=="toefl-academic")throw Error("Evidence belongs to another course");
  const localOnly=["primary","secondary"].includes(course.profile);
  return {defaultGoal:p.goal,defaultAccent:p.accent,roundSkills:p.skills,...course,
    recognition:!localOnly&&!!p.recognition&&course.recognition===true};
}
module.exports={configure};
