/* One swimmer moves through the whole document. The mesh keeps the reference
   silhouette while its arm and mantle vertices deform independently. */
(async () => {
  const canvas = document.querySelector("#octopus");
  const motion = document.querySelector("#motion");
  if (!window.THREE) return;
  const T = THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:"low-power"});
  } catch { return; }

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .01, 10);
  camera.position.z = 4;
  renderer.setClearColor(0,0);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = media.matches;

  async function loadTexture() {
    if(location.protocol !== "file:") return new T.TextureLoader().loadAsync("assets/prism-octopus.webp");
    await new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="assets/offline-swimmer.js";
      script.onload=resolve;
      script.onerror=reject;
      document.head.append(script);
    });
    const map=await new T.TextureLoader().loadAsync(window.localSwimmerTexture);
    delete window.localSwimmerTexture;
    return map;
  }

  let texture;
  try { texture=await loadTexture(); } catch { renderer.dispose(); return; }
  const geometry = new T.PlaneGeometry(1, 1, 176, 176);
  // Trace the curling arms from their shared web to each tip, in artwork pixels.
  const paths = [
    [[520,445],[405,477],[305,437],[272,334],[313,261],[432,183],[466,118],[427,55],[354,51],[335,94],[355,120],[381,96]],
    [[509,470],[416,535],[324,565],[240,545],[163,491],[117,513],[112,569],[146,611],[192,617],[191,586],[173,590]],
    [[530,480],[447,578],[343,632],[238,689],[184,775],[200,854],[256,921],[329,948],[368,926],[359,892]],
    [[554,491],[510,622],[453,718],[446,813],[480,896],[542,970],[569,1048],[538,1117],[450,1144],[370,1117],[356,1064],[384,1024],[425,1034],[415,1053]],
    [[592,486],[649,588],[710,690],[696,795],[645,895],[673,977],[747,1030],[846,1043],[923,1008],[949,948],[923,895],[868,879]],
    [[638,460],[711,555],[802,692],[902,772],[1000,795],[1067,749],[1104,646],[1082,572],[1019,520],[969,465],[968,417],[1009,386],[1034,391]],
    [[682,460],[767,534],[873,578],[939,649],[1024,679],[1104,638],[1128,557],[1100,491],[1044,476],[1007,531],[1017,557]],
    [[601,507],[611,632],[609,727],[609,810],[689,892],[787,941],[820,1013],[795,1078],[729,1128],[705,1187],[736,1222],[772,1217],[779,1186]]
  ];
  const size = 1254;
  const chains = paths.map(path=>path.map(([x,y])=>new T.Vector2(x/size-.5,.5-y/size)));
  const bones = [], offsets = chains.map(chain=>{
    const start=bones.length;
    chain.forEach(()=>bones.push(new T.Vector4(1,0,0,0)));
    return start;
  });
  const vertices=geometry.attributes.position;
  const bindings=new Float32Array(vertices.count*4);
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i), y=vertices.getY(i);
    let nearest=Infinity,bone=0,along=0;
    chains.forEach((chain,a)=>{
      for(let j=1;j<chain.length;j++){
        const root=chain[j-1], dx=chain[j].x-root.x,dy=chain[j].y-root.y;
        const t=T.MathUtils.clamp(((x-root.x)*dx+(y-root.y)*dy)/(dx*dx+dy*dy),0,1);
        const d=(x-root.x-t*dx)**2+(y-root.y-t*dy)**2;
        if(d<nearest){nearest=d;bone=offsets[a]+j-1;along=t;}
      }
    });
    const bodyDistance=Math.hypot((x-.065)/.205,(y-.22)/.165);
    const influence=T.MathUtils.smoothstep(bodyDistance,.95,1.28);
    bindings.set([bone,bone+1,along,influence],4*i);
  }
  geometry.setAttribute("binding",new T.BufferAttribute(bindings,4));
  function flexArms(time,turn,approach){
    chains.forEach((chain,a)=>{
      let x=chain[0].x,y=chain[0].y,angle=0;
      for(let j=0;j<chain.length;j++){
        const point=chain[j],u=j/(chain.length-1);
        const theta=(.021+.057*u)*Math.sin(time*(1.03+.033*a)-u*5.3+a*1.71)
          +.021*u*Math.sin(time*.56-u*3.7+a)
          +(.020*turn+.016*approach)*Math.sin(u*2.8+a);
        angle+=theta*u;
        const c=Math.cos(angle),sn=Math.sin(angle);
        bones[offsets[a]+j].set(c,sn,x-c*point.x+sn*point.y,y-sn*point.x-c*point.y);
        if(j+1<chain.length){
          const dx=chain[j+1].x-point.x,dy=chain[j+1].y-point.y;
          x+=c*dx-sn*dy;y+=sn*dx+c*dy;
        }
      }
    });
  }
  const uniforms={skin:{value:texture},time:{value:0},joints:{value:bones},
    blink:{value:0},opacity:{value:1},depth:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 binding;
      uniform vec4 joints[${bones.length}];
      uniform float time;
      varying vec2 tex;
      vec2 bend(vec2 p,vec4 joint){
        return vec2(joint.x*p.x-joint.y*p.y,joint.y*p.x+joint.x*p.y)+joint.zw;
      }
      void main(){
        tex=uv;
        vec3 p=position;
        vec2 arm=mix(bend(p.xy,joints[int(binding.x)]),bend(p.xy,joints[int(binding.y)]),binding.z);
        p.xy=mix(p.xy,arm,binding.w);
        vec2 mantle=(uv-vec2(.605,.752))*vec2(5.2,7.0);
        float dome=exp(-dot(mantle,mantle));
        float pump=sin(time*1.48)-.23*cos(time*2.96);
        p.xy+=(uv-vec2(.55,.68))*dome*.049*pump;
        p.z=.12*dome;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D skin;
      uniform float blink,opacity,depth;
      varying vec2 tex;
      vec3 closeEye(vec3 base,vec2 center,vec2 radius){
        vec2 q=(tex-center)/radius;
        float extent=sqrt(max(0.,1.-q.x*q.x));
        float lid=extent-abs(q.y);
        if(lid<=0. || blink<=0.)return base;
        float side=smoothstep(-.045,.045,q.y)*2.-1.;
        vec2 sampleUV=tex+vec2(0.,side*lid*radius.y*blink);
        vec3 color=texture2D(skin,sampleUV).rgb;
        float crease=(1.-smoothstep(0.,.085,abs(q.y)))*smoothstep(.75,1.,blink);
        return mix(color,color*.38,crease);
      }
      void main(){
        vec4 c=texture2D(skin,tex);
        if(c.a<.025)discard;
        vec3 color=closeEye(c.rgb,vec2(657./1254.,1.-375./1254.),vec2(32.,34.)/1254.);
        color=closeEye(color,vec2(482./1254.,1.-368./1254.),vec2(7.,15.)/1254.);
        color=mix(color,vec3(.12,.11,.24),depth*.3);
        gl_FragColor=vec4(color,c.a*opacity);
      }`
  });
  const swimmer=new T.Mesh(geometry,material);
  swimmer.rotation.order="ZYX";
  scene.add(swimmer);

  // Scroll landmarks use actual section positions, so the route responds to
  // the height of the filtered gallery and the mobile layout.
  const track=document.querySelector(".dive-track");
  const targets=["about","experience","projects","skills","education","contact"]
    .map(id=>document.getElementById(id));
  let stops=[], poses=[], width=0, height=0;
  const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp;
  function measure(){
    width=canvas.clientWidth; height=canvas.clientHeight;
    const mobile=width<640;
    const maxScroll=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const yOf=el=>el.getBoundingClientRect().top+scrollY;
    const [about,experience,projects,skills,education,contact]=targets.map(yOf);
    // Each pose is horizontal position, vertical position, screen-width
    // fraction, pitch in profile, visibility and heading.
    const route=[
      [0,mobile?[.51,.25,.65,.035,1,1]:[.67,.48,.39,.035,1,1]],
      [Math.max(1,Math.min(track.offsetHeight*.37,about*.52)),[.72,.69,mobile?.61:.39,-.78,.94,1]],
      [about-height*.12,[.87,.51,.25,-.51,.68,1]],
      [experience-height*.36,[.80,.37,.34,.13,.80,1]],
      [projects-height*.58,[.29,.67,.32,-.22,.52,1]],
      [projects+height*.05,[.82,.34,.32,.17,.78,1]],
      [skills-height*.20,[.77,.37,.43,.20,.96,1]],
      [education-height*.48,[.27,.58,.31,-.38,.50,1]],
      [education+height*.03,[.05,.51,.20,-.20,.0,1]],
      [Math.min(contact-height*.48,maxScroll-height*.55),[.93,.36,.27,-.12,.0,-1]],
      [Math.min(maxScroll-height*.23,contact-height*.05),mobile?[.51,.32,.72,.05,.98,-1]:[.59,.31,.41,.08,.98,-1]],
      [maxScroll,mobile?[.50,.18,.70,-.03,1,-1]:[.50,.22,.35,-.03,1,-1]]
    ];
    route.sort((a,b)=>a[0]-b[0]);stops=route.map(p=>p[0]);poses=route.map(p=>p[1]);
    camera.left=-width/height;camera.right=width/height;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
    renderer.setSize(width,height,false);
  }
  function poseAt(scroll){
    let index=1;
    while(index<stops.length-1 && scroll>stops[index])index++;
    const t=clamp((scroll-stops[index-1])/Math.max(1,stops[index]-stops[index-1]),0,1);
    const ease=t*t*(3-2*t);
    return poses[index-1].map((v,i)=>mix(v,poses[index][i],ease));
  }
  let elapsed=0,approachTime=(paused || scrollY>80)?4:0,last=0,frame=0,smoothed=scrollY,bank=0;
  function draw(now){
    frame=0;
    const dt=Math.min((now-last)/1000,.06);last=now;
    if(!paused){elapsed+=dt;approachTime=Math.min(4,approachTime+dt);}
    const delta=scrollY-smoothed;
    if(paused||Math.abs(delta)>height*1.7)smoothed=scrollY;
    else smoothed+=delta*(1-Math.exp(-dt*10));
    const [x,y,size,pitch,alpha,heading]=poseAt(smoothed);
    bank=mix(bank,paused?0:clamp((scrollY-smoothed)/height*3,-1,1),1-Math.exp(-dt*6));
    const aspect=width/height,swim=paused?0:1;
    const approach=1-T.MathUtils.smoothstep(approachTime,0,4);
    const drift=approach*Math.max(0,1-smoothed/height);
    swimmer.position.set((x-.5)*2*aspect+.29*drift+swim*(.038*Math.sin(elapsed*.48)+.014*heading*Math.sin(elapsed*1.38-.7)),1-2*y+.16*drift+swim*.023*Math.sin(elapsed*.65),0);
    swimmer.rotation.set(.08+.06*Math.sin(elapsed*.45),.19+.14*Math.sin(elapsed*.37),pitch-.10*bank+.023*Math.sin(elapsed*.62));
    const inFooter=smoothed>=stops[stops.length-2];
    const scale=Math.min(size*2*aspect,inFooter?.62:1.45)*(1-.62*drift);
    swimmer.scale.set(scale*(heading<0?-1:1),scale,scale);
    flexArms(elapsed,bank,drift);
    uniforms.time.value=elapsed;
    // Fast closure, a short hold, then a gentler reopening every 5.4 seconds.
    const beat=(elapsed+1.6)%5.4;
    uniforms.blink.value=T.MathUtils.smoothstep(beat,4.90,5.01)*(1-T.MathUtils.smoothstep(beat,5.08,5.28));
    uniforms.opacity.value=alpha;uniforms.depth.value=Math.max(drift,1-alpha);
    renderer.render(scene,camera);
    if(!paused&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function refresh(){cancelAnimationFrame(frame);draw(performance.now());}
  function label(){motion.textContent=paused?"Play motion ▷":"Pause motion Ⅱ";motion.setAttribute("aria-pressed",String(paused));}
  motion.onclick=()=>{paused=!paused;label();refresh();};
  media.addEventListener("change",()=>{paused=media.matches;label();refresh();});
  document.addEventListener("visibilitychange",()=>{cancelAnimationFrame(frame);if(!document.hidden)refresh();});
  window.addEventListener("scroll",()=>{if(paused&&!frame)frame=requestAnimationFrame(draw);},{passive:true});
  const layoutObserver=new ResizeObserver(()=>{measure();refresh();});
  layoutObserver.observe(document.body);layoutObserver.observe(canvas);
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();cancelAnimationFrame(frame);document.body.classList.remove("live-ocean");motion.hidden=true;});
  canvas.addEventListener("webglcontextrestored",()=>{document.body.classList.add("live-ocean");motion.hidden=false;refresh();});
  measure();document.body.classList.add("live-ocean");motion.hidden=false;label();refresh();
})();
