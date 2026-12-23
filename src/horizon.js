// The same atmosphere is sampled by the camera and by the car and road probes.
// The storm deck is projected onto two altitudes over the engine cloud field.
const clouds = `
float cloudBank(vec2 p){
  float f=0.;
  float a=.51;
  for(int i=0;i<6;i++){
    f+=a*noise(p);
    p=mat2(1.62,-1.23,1.23,1.62)*p+5.23;
    a*=.52;
  }
  return f;
}
`
const stormDeck = `vec3 atmosphere(vec3 d){
  float h=max(.0,d.y);
  vec2 p=d.xz/(.12+h);
  vec2 drift=time*vec2(.0013,.0005);
  float lower=cloudBank(p*2.55+drift+33.);
  float upper=cloudBank(p*5.69+drift*.7+lower*.79);
  float bank=lower*.54+upper*.46;
  float west=pow(max(0.,dot(d,solar)),12.);
  float window=smoothstep(.499,.782,bank+.084*upper-.05);
  float high=smoothstep(.081,.223,h);
  vec3 air=skyRadiance(d);
  vec3 storm=vec3(.009,.016,.034)+vec3(.053,.081,.139)*lower*upper*2.25;
  vec3 blue=vec3(.194,.391,.77)*(.52+upper*upper*3.2);
  float tear=cloudBank(p*7.2+.49*lower+drift);
  float veil=(.66+.78*tear);
  vec3 c=mix(storm*veil,blue*veil,window*(.19+.81*high));
  c+=min(air,vec3(2.))*(.048+.34*window);
  // A ragged, low shelf crossing the upper sky with a silver edge.
  float shelf=cloudBank(d.xz*4.3+vec2(h*3.,1.)+drift+tear*.18);
  float overcast=smoothstep(.15,.295,h+.15*(shelf-.48)+.09*(lower-.53));
  c=mix(c,storm*vec3(.66,.83,1.08)*(.82+.61*tear),overcast*(.96-.3*upper));
  c+=vec3(.045,.085,.145)*exp(-abs(h-.163+.052*(shelf-.48))*32.)*upper;
  // A warm, narrow break below the rain front.
  float gap=exp(-abs(h-.089+.042*(bank-.5))*47.);
  c+=mix(vec3(.134,.048,.062),vec3(1.46,.337,.109),west)*gap*(.22+.78*smoothstep(.29,.64,upper));
  c+=vec3(.56,.17,.082)*west*window*exp(-h*9.);
  // Strands of high cloud in the brighter gaps. Dim the sun where
  // the lower layer crosses it, leaving the edge of the disc visible.
  float scatter=cloudBank(p*vec2(12.,7.)+tear*1.72+drift);
  float veilLight=clamp(.24+1.6*scatter,.65,1.3);
  c*=mix(1.,veilLight,.68*window+.18);
  float flare=length(d-solar);
  c+=vec3(1.,.476,.198)*(.052/(.033+flare))*exp(-flare*4.);
  c+=vec3(1.,.694,.395)*3.8*veilLight*(1.-smoothstep(.006,.0085,flare));
  c+=vec3(.18,.22,.295)*smoothstep(.38,.93,h);
`
const mountains = (sunny, id) => `
  if(h>.31)return c;
  vec2 bearing=normalize(d.xz);
  for(int i=0;i<4;i++){
    float j=float(i);
    vec2 a=bearing*(2.3+j*1.1)+33.*j;
    float crest=cloudBank(a);
    float rock=1.-abs(cloudBank(a*3.2)-.48)*2.;
    float peaks=cloudBank(a*2.35+rock*.104);
    float ridge=-.032+.144*crest+.03*rock-j*.032-.088*west;
    ridge+=.098*peaks*exp(-j*.67)+.006*noise(a*25.)+.002*noise(a*121.);
    ${id === 'monaco' ? 'ridge*=smoothstep(-.25,.25,-bearing.y-.58*bearing.x);' : ''}
    // The crags run downhill. Use a radial displacement to keep their
    // horizontal and vertical axes independent at every bearing.
    vec2 rockUV=bearing*(42.+h*23.)+j*19.;
    float face=cloudBank(rockUV+crest*.60);
    float crag=cloudBank(rockUV*2.12+face*.5);
    float wash=exp(-abs(h-.052+j*.013+.039*(face-.5))*38.);
    vec3 hill=mix(vec3(.04,.067,.111),vec3(.015,.023,.039),j*.31);
    hill*=.74+.39*face+.14*crag;
    float ledge=smoothstep(.45,.65,crag-.21*face)*smoothstep(.085,.171,h);
    hill+=vec3(.013,.023,.037)*ledge;
    hill+=vec3(.026,.04,.063)*wash*(.54+.7*crag)+vec3(.132,.043,.028)*west*exp(-j);
    float lowCloud=cloudBank(bearing*(12.+h*61.)+drift+33.);
    hill=mix(hill,vec3(.135,.199,.292),smoothstep(.44,.67,lowCloud)*.145*exp(-abs(h-.105+j*.024)*42.));
    float fogline=.024+.046*cloudBank(bearing*4.+drift);
    hill=mix(hill,vec3(.046,.070,.116),.4*(1.-smoothstep(.0,fogline,h)));
    ${sunny ? 'hill=hill*3.1+vec3(.048,.116,.135)+vec3(.12,.17,.19)*(3.-j);' : ''}
    c=mix(c,hill,1.-smoothstep(ridge-.0016,ridge+.001,d.y));
  }
  return c;
}`

// Clear Mediterranean daylight with broken cumulus above a pale mountain haze.
const day = `
vec3 atmosphere(vec3 d){
  float h=max(.0,d.y);
  vec2 p=d.xz/(.12+h);
  vec2 drift=time*vec2(.0013,.0005);
  float west=pow(max(0.,dot(d,solar)),12.);
  float sunDist=length(d-solar);
  float cloud=cloudBank(p*1.72+drift+33.);
  float swell=cloudBank(p*4.9+drift+cloud*.67);
  float edge=smoothstep(.57,.696,cloud*.75+swell*.25);
  vec3 c=mix(vec3(.91,1.31,1.84),vec3(.055,.292,.78),smoothstep(.0,.52,h));
  c=mix(c,vec3(1.98,2.14,2.25)*(.55+.84*swell),edge);
  c+=vec3(1.,.865,.57)*(.28*west+.056/(.013+sunDist)+8.*(1.-smoothstep(.008,.015,sunDist)));
`
export function sky(sunny, id) {
  if (id === 'argentiera') {
    // At the top of the descent the sea is visible below horizontal.
    // Fade the cloud projection into marine haze before it reaches it.
    return clouds + (sunny
      ? day + 'return mix(vec3(.71,1.,1.38), c * vec3(.66,.803,.935), smoothstep(.0,.163,h)); }'
      : stormDeck + 'return mix(vec3(.14,.211,.342), c, smoothstep(.0,.076,h)); }')
  }
  if (id === 'twilight') {
    if (!sunny) return clouds + stormDeck + 'return c; }'
    // Low Gulf haze catches the last sunlight. Thin, wind-stretched
    // clouds stay warm against the indigo upper sky.
    return (
      clouds +
      `vec3 atmosphere(vec3 d){
      float h=max(.0,d.y);
      float west=pow(max(0.,dot(d,solar)),6.);
      float flare=length(d-solar);
      vec2 p=d.xz/(.12+h)+time*vec2(.0006,.0002);
      float high=cloudBank(p*vec2(.91,2.4));
      float wisp=cloudBank(p*vec2(2.4,8.5)+high*.59);
      float veil=smoothstep(.48,.69,.66*high+.34*wisp);
      vec3 horizon=mix(vec3(.32,.134,.18),vec3(1.72,.41,.094),west);
      vec3 air=mix(vec3(.08,.091,.212),vec3(.009,.028,.105),smoothstep(.07,.53,h));
      vec3 c=mix(air,horizon,exp(-h*12.));
      c+=vec3(.17,.042,.034)*exp(-abs(h-.087)*21.);
      c=mix(c,vec3(.057,.043,.105)+vec3(.476,.134,.087)*(.45+west)*exp(-h*4.),veil*.71);
      c+=vec3(1.,.51,.196)*(.049/(.019+flare))*exp(-flare*4.);
      c+=vec3(4.,2.8,1.56)*(1.-smoothstep(.007,.009,flare))*(1.-veil*.5);
      return c;
    }`
    )
  }
  if (id === 'night')
    return (
      clouds +
      `vec3 atmosphere(vec3 d){
    float h=max(.0,d.y);
    float bank=cloudBank(d.xz*4.4/(.42+h)+time*vec2(.002,.0008));
    vec3 air=vec3(.0017,.0039,.012);
    vec3 glow=vec3(.036,.024,.044)*exp(-h*6.4);
    return air+glow+vec3(.022,.025,.038)*bank*bank*${sunny ? '.46' : '2.05'};
  }`
    )
  if (id === 'alpine') return clouds + day + alps(sunny)
  const skyline = id === 'monza' ? 'return c; }' : mountains(sunny, id)
  return clouds + (sunny ? day : stormDeck) + skyline
}

// Wrap the distant massif behind the moving shoreline. Ease away from
// the panorama near the zenith and down in the lake haze.
const alps = (sunny) => `
  float az=atan(d.x,-d.z);
  float el=asin(clamp(d.y,-1.,1.));
  float u=.5+asin(sin(az+.32))/PI;
  float v=.465+el*1.84;
  vec3 ridge=texture(panorama,vec2(clamp(u,.002,.998),clamp(v,.002,.998))).rgb;
  vec3 air=vec3(.14,.213,.27);
  ridge=mix(air,ridge,smoothstep(.32,.815,v)*.92);
  c=mix(ridge,c,smoothstep(.86,1.08,v));
  c=mix(c,vec3(dot(c,vec3(.25,.65,.10))),${sunny ? '.14' : '.45'});
  c=c*${sunny ? '1.14' : '.54'}+west*vec3(.28,.18,.08);
  return c;
}`
