// Millimetre space. The reflection rig is fixed to the camera so the polished
// facets cross the strip lights when the viewer rotates the movement.
export const vertex=`
attribute float alloy;
varying vec3 N,localP,worldP;
varying vec4 lp;
varying float id;
uniform mat4 lightMatrix;
void main(){
 id=alloy;localP=position;
 vec4 v=modelMatrix*vec4(position,1.);
 worldP=v.xyz;lp=lightMatrix*v;
 N=normalMatrix*normal;
 gl_Position=projectionMatrix*viewMatrix*v;
}`
export const fragment=`
varying vec3 N,localP,worldP;
varying vec4 lp;
varying float id;
uniform sampler2D typePlate,shade;
uniform vec3 angle;
uniform float separate,glare,paper;
uniform vec2 direction;
const float PI=3.14159265;
float hash(vec2 x){
 vec3 p=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float rect(float x,float center,float spread,float edge){
 return 1.-smoothstep(spread,spread+edge,abs(x-center));
}
float studio(vec3 R, float rough){
 float x=R.x,y=R.y,z=R.z;
 float a=x-.46*y+.22*z;
 float b=y+.35*x-.25*z;
 float s=.053+.108*(.5+.5*y);
 s+=rect(a,-.69,.147,.042+rough)*(.27+.65*smoothstep(-.92,.5,y));
 s+=rect(a,.535,.24,.032+rough)*(.39+.48*smoothstep(-.77,.64,z));
 s+=rect(b,.63,.132,.09+rough)*(.35+.48*smoothstep(-.5,.42,x));
 s+=rect(b,-.71,.157,.052+rough)*(.76-.24*x);
 s+=rect(x+.33*z,-.954,.062,.014+rough*.35)*.94;
 s+=rect(x+.13*y,.944,.045,.027+rough)*.79;
 s+=rect(b,.055,.039,.021+rough)*.46;
 s+=.52*rect(z,.989,.014,.048+rough);
 s*=1.-.76*rect(y+x*.48,-.31,.076,.015+rough*.6);
 return s;
}
float shadow(vec3 n){
 vec3 s=lp.xyz/lp.w*.5+.5;
 float f=0.;
 float bias=.00048+.00052*(1.-abs(n.z));
 for(int i=0;i<9;i++){
  vec2 offset=vec2(float(i%3)-1.,float(i/3)-1.);
  float d=texture2D(shade,s.xy+offset*.00083).r;
  f+=smoothstep(bias,bias+.00074,s.z-d);
 }
 return 1.-.66*f/9.;
}
float hand(vec2 p,float a,float h,float w){
 vec2 d=vec2(-sin(a),cos(a));
 float axial=dot(p,d);
 float dist=length(p-d*clamp(axial,0.,h));
 return (1.-smoothstep(.0,w+.46,dist))*(1.-.56*clamp(axial/h,0.,1.));
}
void main(){
 vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec3 v=normalize(vec3(-worldP.xy*.003,1.0)); vec3 r=reflect(-v,n);
 float m=floor(id+.5);
 vec3 p=localP;
 float rad=length(p.xy);
 float a=atan(p.y,p.x);
 float grain=hash(floor(gl_FragCoord.xy))-.5;
 float light=dot(n,normalize(vec3(-.47,.57,.74)));
 float sh=shadow(n);
 vec3 color;
 float rim=pow(1.-abs(dot(n,v)),3.);
 vec3 steel=vec3(1.,.983,.995);
 if(m==2. && p.z>0.){
   float q=a+direction.x*.74+direction.y*.66-.29;
   float rays=pow(.5+.5*cos(5.*q+.42*sin(3.*q)),2.4);
   float glow=pow(.5+.5*cos(3.*q-2.1),3.);
   float brush=noise(vec2(a*971.,rad*1.07))-.5;
   float fine=noise(vec2(a*2231.,rad*2.2))-.5;
   float l=.148+.535*rays+.28*glow+.105*sin(q+1.3)+.235*brush+.19*fine+.094*grain;
   color=vec3(.007,.022,.057)+vec3(.157,.265,.427)*l;
   color*=.57+.43*(1.-smoothstep(12.,16.55,rad));
   color*=1.-.6*smoothstep(15.55,16.7,rad);
   vec2 tc=p.xy/34.+.5;
   float text=texture2D(typePlate,tc).r;
   color=mix(color,vec3(.97,.96,.935),smoothstep(.09,.92,text));
   float ambient=hand(p.xy-vec2(.12,-.15),angle.x,10.5,1.02)+hand(p.xy-vec2(.27,-.26),angle.y,14.55,.78)+hand(p.xy-vec2(.48,-.45),angle.z,15.82,.17)*.55;
   color*=1.-.42*clamp(ambient,0.,1.)*(1.-separate);
   color*=1.-.52*(1.-smoothstep(.66,1.95,rad));
   color*=sh;
   float g=p.x+.53*p.y+direction.x*20.+direction.y*9.;
   color+=vec3(.075,.088,.11)*smoothstep(6.,21.,g)*(1.-separate);
 }else if(m==16.){
   if(rad<17.14)discard;
   color=vec3(.25,.32,.4)+vec3(.65)*studio(r,.1);
 }else{
   float rough=(m==1.||m==10.||m==11.||m==9.)?.22:.018;
   float intensity=studio(r,rough);
   if(m==12.){
    float h=a+direction.x*.9-direction.y*.63;
    float t=.5+.5*cos(5.*h-.3);
    float l=.035+1.12*smoothstep(.09,.96,t);
    l+=.5*rect(sin(h*3.+1.2),.28,.065,.16);
    intensity=mix(intensity,l,.78);
   }
   if(m==1.||m==10.||m==11.||m==9.){
    vec2 uv=m==10.?vec2(p.x*42.,(p.y-p.z)*.36):vec2(rad*58.,a*8.);
    float scratches=.14*(noise(uv)-.5)+.084*(noise(uv*vec2(.44,.62))-.5)+grain*.066;
    intensity=.075+.43*intensity+.102*light+scratches;
    if(m==1.&&rad<17.6&&rad>16.3&&p.z>0.) intensity*=.51;
    if(m==10.){
     float ridge=.49+.35*sin(p.y*1.16+p.z*.64+.54);
     intensity=mix(intensity,ridge,.205);
     intensity*=.7+.3*smoothstep(-.6,.35,n.z);
    }
    if(m==11.)intensity+=.076*sin(4.7*(p.x+.34*p.y));
    if(m==9.)intensity*=.37+.07*cos(rad*4.2);
   }
   if(m==3.)intensity=.154+.57*intensity;
   if(m==0.||m==12.)intensity*=.87;
   intensity=min(intensity,.77)+.22*(1.-exp(-max(intensity-.77,0.)*4.2));
   if(m==4.)intensity=.91+.065*light;
   if(m==13.)intensity*=.33;
   if(m==14.)intensity=.92+.105*light;
   if(m==15.)intensity=.3+.26*intensity;
   color=steel*(intensity+.08*rim+.012*grain);
   if(m==5.||m==6.){
    vec3 gold=m==5.?vec3(1.05,.713,.314):vec3(.89,.47,.28);
    color=gold*(.44+.65*intensity+.085*light)+vec3(.19)*smoothstep(.84,1.1,intensity);
   }
   if(m==7.)color=vec3(.022,.024,.036)+.053*intensity;
   if(m==8.)color=vec3(.49,.012,.14)*(.57+intensity)+vec3(.67)*pow(max(0.,dot(r,normalize(vec3(-.64,.55,.5)))),9.);
   color*=sh;
   // On paper the underside reflects the white floor. The full studio
   // keeps the black falloff from the original film (paper = 0).
   if(m==10. || m==1. || m==13. || m==0.)color*=1.-mix(.981,.25,paper)*(1.-smoothstep(-27.,-5.,p.z));
 }
 if((m==10.||m==13.||m==0.||m==1.||m==12.)&&p.z< -18.)color*=mix(.28+.72*smoothstep(-32.,-18.,p.z),1.,paper);
 if(paper>.5 && p.z< -3. && (m==10. || m==13. || m==0. || m==1. || m==12.)){
    float k=1.-smoothstep(-24.,-3.,p.z);
    float strip=exp(-pow(abs(r.y+.28*r.x+.16*sin(p.x*.31)-.3)*2.6,2.));
    float bounce=.25+.19*strip+.08*n.y+.03*grain+.032*cos(.7*p.x+.13*p.y);
    vec3 brushed=steel*bounce*(.65+.35*sh);
    color+=vec3(.085)*k;
    if(m==13.)color=mix(color,brushed,.87*k);
    if(m==12.)color=mix(color,brushed+.065,.78*k);
    if(m==0.||m==1.)color=mix(color,brushed+.04,.38*k);
 }
 // The front studio has black flags behind the watch. Rotate the fill
 // with the *view*, so the outer clasp and bracelet also catch light.
 if(p.z< -5. && (m==10.||m==13.||m==0.||m==1.||m==12.)){
   float back=smoothstep(.08,.87,-cos(direction.x))*(1.-smoothstep(-24.,-5.,p.z));
   float soft=.5+.5*sin(.27*p.x+1.4*r.x+.48*r.z+.054*p.y);
   float glossy=studio(r,.095);
   float scratch=noise(vec2(p.x*53.,p.y*.29))-.5;
   float satin=.245+.42*soft+.16*glossy+.096*scratch+.06*light;
   if(m==0.||m==12.)satin=.14+.76*glossy;
   if(m==13.)satin=.145+.21*soft+.094*glossy;
   if(p.z< -53.20 && abs(p.x)<2.1 && abs(p.y-4.96)<2.1 && m==13.)satin=.088+.061*glossy;
   color=mix(color,steel*min(satin,1.)*(.64+.36*sh),back);
 }
 color+=vec3(.85,.91,1.)*glare;
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}`
