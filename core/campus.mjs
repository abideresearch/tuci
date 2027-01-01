// Original practice prompts. Set order and item numbers are stable sharing IDs.
export function mount(app){
  app.campus=[
  [
    "图书馆导览",
    "repeat",
    [
      "Welcome to the library.",
      "The front desk is on your left.",
      "Use your student card to borrow books.",
      "Quiet study areas are on the upper floors.",
      "You can reserve a group study room through our website.",
      "Please return your headphones to the desk before you leave.",
      "If the library is closed, put your books in the box by the entrance."
    ]
  ],
  [
    "校园温室",
    "repeat",
    [
      "Please stay on the path.",
      "This room is warm and humid.",
      "Most of these plants come from tropical forests.",
      "Notice how the leaves vary in size and shape.",
      "The glass roof lets sunlight in even on cold days.",
      "Researchers record the temperature every hour to monitor growing conditions.",
      "Before you leave the greenhouse, check that both doors are completely closed."
    ]
  ],
  [
    "课堂发言",
    "interview",
    [
      [
        "Tell me about a time you spoke up in class. What did you say?",
        "说清场景和你说的一句话。",
        "In my last class, I …",
        "In my last class, I asked why the two graphs looked so different. A classmate pointed out that they used different scales."
      ],
      [
        "Would you rather discuss a difficult idea in a small group or with the whole class? Why?",
        "做出选择，再说一个理由。",
        "I would rather … because …",
        "I would rather talk in a small group because I have more time to form a sentence. I also get to ask follow-up questions."
      ],
      [
        "What could an instructor do to help quieter students join a discussion?",
        "提出一个具体做法，解释它如何起作用。",
        "One thing a teacher could do is …",
        "A teacher could give us a minute to write down an idea. That way, even a nervous student has a starting point."
      ],
      [
        "Some people think class participation should affect grades. Do you agree or disagree? Explain your view.",
        "表达立场，再回应一种不同看法。",
        "I see why …, but …",
        "I see why teachers value discussion, but I would count written questions too. They can show careful thinking even when someone is reluctant to speak."
      ]
    ]
  ],
  [
    "学习与科技",
    "interview",
    [
      [
        "What is one digital tool you used recently for a course? How did it help you?",
        "举一次真实使用的例子。",
        "Last week, I used … to …",
        "Last week, I used a recording to review a lecture. I replayed one difficult part and finally understood the example."
      ],
      [
        "When learning something new, do you prefer a short video or a written explanation? Why?",
        "选一种方式并说明原因。",
        "I learn better from … because …",
        "I learn better from a video because I can see each step. That really helped when I was learning to use a microscope."
      ],
      [
        "How could a student check whether an explanation from an online tool is accurate?",
        "说出验证步骤和判断依据。",
        "First, I would … Then …",
        "First, I would check my textbook. Then I would look for the original study to see if it supports the explanation."
      ],
      [
        "Should universities require all students to take a course on artificial intelligence? Why or why not?",
        "提出观点，用具体情形支持它。",
        "I think universities should … For instance, …",
        "I think universities should offer a short workshop. For instance, students could learn to spot an invented reference. A full course might be more than everyone needs."
      ]
    ]
  ],
  [
    "校园与环境",
    "interview",
    [
      [
        "Describe a place outdoors where you like to study or relax. What makes it special?",
        "说出地点和一个感官细节。",
        "There is a … near …",
        "There is a garden near the library. I can hear water running there, and it helps me relax after class."
      ],
      [
        "Would you prefer to walk to class or take a campus bus? Why?",
        "说明选择和适用的条件。",
        "I usually prefer … unless …",
        "I usually prefer walking unless it is raining. The walk gives me a few minutes to think about what I learned."
      ],
      [
        "What is one change that could reduce waste in a campus dining hall? How would it work?",
        "描述改动及其结果。",
        "If the dining hall …, students could …",
        "If the dining hall offered smaller portions, students could take just what they needed. Anyone still hungry could come back for more."
      ],
      [
        "Should a university spend more money on green spaces if that means fewer parking spaces? Explain your reasoning.",
        "权衡两种需求，提出一个方案。",
        "On the one hand, … On the other hand, …",
        "More trees would give students shade, but some commuters need to drive. I would keep accessible parking and plant trees along the busiest paths."
      ]
    ]
  ]
];
}
