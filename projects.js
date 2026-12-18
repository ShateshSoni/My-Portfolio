const product = "Product projects";
const technical = "Technical projects";
const mini = "Mini projects";
const repo = "https://github.com/ShateshSoni/";
const pmFolder = "Data/Product Management/";
const projects = [
  {
    name:"Urban Company RepeatLoop", group:product, type:"Retention strategy", cover:"repeatloop", mark:"RepeatLoop", colors:["#c4ba97","#314a3f"],
    summary:"What brings a household back for its next home service? A retention study across 6,567 feedback records.",
    sections:[
      ["The problem","After a home-service visit, households may be unsure what work was done, what is covered and who to call next. I mapped the five stages between a new service need and a completed repeat booking."],
      ["Research","I surveyed 14 customers and analysed reviews from Google Play, the App Store and Reddit. Five of seven non-returners had no new service need. Among the feedback records, 340 mentioned last-minute cancellations and 203 mentioned unhelpful automated support."],
      ["Competitive context","I compared recovery and provider-choice policies across HomeTriangle, NoBroker, YesMadam, Snabbit and Pronto. Reassignments, refunds and saved providers informed the options in my prototype."],
      ["Product decisions","I prioritised provider cancellation histories and a path to human support. The service-record concept brings charges, warranties and follow-up steps together so customers can decide when another booking makes sense."],
      ["Measurement","AI labels agreed with manual review in 15 of 18 Reddit discussions. I proposed a randomised test targeting a five-percentage-point lift in 90-day repeat booking completion, with complaints and unwanted upselling as guardrails."]
    ],
    links:[["Case study PDF",pmFolder+"Urban Company/Urban Company RepeatLoop Driving 90-Day Customer Retention (3).pdf"],["Dashboard","https://urbancompany-consumer-discoveryengine.netlify.app/#overview"],["Live prototype","https://urbancomapnymvp.netlify.app/"],["Canva deck","https://canva.link/u5496kaypkqel2w"],["GitHub repository",repo+"Urban-Company-MVP"]]
  },{
    name:"ChatGPT Mobile Voice", group:product, type:"Discovery & adoption",cover:"voice",mark:"Voice",colors:["#b9ccc5","#1c3932"],
    summary:"A voice-input MVP for Indian students who want to check and edit a prompt before sending it.",
    sections:[["Research question","What keeps people who have tried voice from returning to it? Of 36 users surveyed, 25 had tried it and five used it daily. Faster typing, transcription errors or limited editing came up for 24 respondents."],["MVP and prioritisation","For students aged 15–25, I proposed a more visible microphone, contextual prompts, live transcription, pause and resume controls, and review before sending. The language scope includes Hindi, Hinglish and Indian English."],["Roadmap and evaluation","The PRD and 12-week roadmap take the MVP from validation to pilot and rollout. The proposed A/B test tracks adoption, completion, seven-day repeat use and word error rate."]],
    links:[["Discovery case study",pmFolder+"Chat-GPT/CaseStudy.pdf"],["Prioritisation & metrics",pmFolder+"Chat-GPT/Prioritisation, Metrics & Growth.pdf"],["Try the prototype","https://preview--glow-mic-chat.lovable.app/chat/fd773485-a1b2-4269-b1bf-70645e38fe79"]]
  },{
    name:"Northline",group:product,mini:true,type:"Workflow experiment",cover:"northline",mark:"Northline",colors:["#b9cac2","#184a47"],
    summary:"A twelve-week readout of store feedback turns recurring fee questions into a weekly product brief.",
    sections:[["From reviews to decisions","The prototype groups public store comments into themes and surfaces a recurring point of confusion around deductions. A product team can inspect the feedback behind its weekly brief."],["The experiment","The workflow pairs an internal briefing with a reusable customer-support explanation. A review step lets the operator approve the outputs before logging them or preparing a draft."]],links:[["Open prototype","https://beamish-pixie-47c189.netlify.app/"]]
  },{
    name:"PodVerse",group:technical,type:"Full-stack audio platform",mark:"PodVerse",colors:["#4f3561","#fbd6be"],visual:"wave",
    summary:"A persistent podcast player that keeps the episode and playback position in sync across views.",
    sections:[["Problem & solution","Listeners should be able to browse another category or open an episode page while a podcast keeps playing. PodVerse keeps the audio player mounted as React Router changes views."],["System architecture","React components read playback state from Redux. Axios fetches podcast metadata through APIs backed by MongoDB. Firebase Cloud Storage hosts uploaded audio, and Google OAuth handles sign-in."],["Implementation challenge","Play, pause, seek and progress updates must agree across controls. HTML5 Audio events update the shared state, while browser persistence keeps the episode and position available after a refresh."],["Discovery and uploads","Listeners can search by podcast or creator, browse categories and play episodes. Creators upload audio and metadata through the same application."]],
    links:[["Architecture notes (DOCX)","Data/Tech_Project/ProdVerse/PodVerse explanation.docx"]]
  },{
    name:"Neura Gallery",group:technical,type:"AI image classification",mark:"Neura",colors:["#58694d","#e6ebbb"],visual:"gallery",
    summary:"A responsive photo gallery that groups images by visual content with OpenAI CLIP.",
    sections:[["Problem & solution","Manual photo tagging is tedious. I built a web app that uses OpenAI CLIP to group photos by what they depict."],["Design & implementation","I explored the responsive gallery in Figma AI, Uizard and Galileo AI. Smart sorting and favourites give users another way to revisit images."]],links:[]
  },{
    name:"BG Remover Pro",group:technical,mini:true,type:"Image editing experiment",mark:"Cutout",colors:["#e0b69a","#58454c"],visual:"cutout",
    summary:"Remove a photo background, choose a replacement and revisit earlier uploads.",
    sections:[["Workflow","The web app lets users remove an image background and select a replacement. Signed-in users can access their upload history."]],links:[["GitHub repository",repo+"BgRemover-Pro"]]
  },{
    name:"Customer Discovery Engine",group:technical,type:"Feedback analytics",mark:"Discovery",cover:"discovery",colors:["#9ebeb7","#194c47"],
    summary:"A deployed dashboard for exploring twelve complaint themes across three feedback sources.",
    sections:[["Architecture","The discovery workflow uses sentence embeddings to classify feedback from Google Play, the App Store and Reddit. A dashboard exposes patterns across 6,567 records."],["Validation","I checked automated labels against 18 manually reviewed Reddit discussions and corrected three mismatches. This evaluation informed the RepeatLoop product study."]],links:[["Live dashboard","https://urbancompany-consumer-discoveryengine.netlify.app/#overview"],["GitHub repository",repo+"UrbanCompany-Consumer-DiscoveryEngine-"]]
  }
];
