import { THREE } from './util.js';

export const U = { night: { value: 0 }, time: { value: 0 }, pedra: { value: null }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } };
const NOISE = `
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const swap = (s, a, b) => s.replace(`#include <${a}>`, b);

// Tratamento de cor do jogo, feito no mesmo passo do desenho (não custa nada a mais): tons de verão seco,
// verdes puxados para azeitona, luzes quentes e sombras frias. Para afinar o ambiente do jogo, é aqui.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  float verde=clamp((color.g-max(color.r,color.b))/max(color.g,.001)*2.2,0.,1.); color=mix(color,color*vec3(1.22,.90,.95),verde);
  color=ACESFilmicToneMapping(color); float l=dot(color,vec3(.2126,.7152,.0722)); color=mix(vec3(l),color,.80);
  color*=mix(vec3(.92,.99,1.10),vec3(1.045,1.0,.925),smoothstep(.02,.62,l)); return clamp(color+vec3(.0025,.003,.0045),0.,1.); }`);

// Sombras com a mesma suavidade e menos leituras: cinco pontos primeiro, e só nas orlas os dezassete do costume.
{ const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', i = C[k].indexOf('shadow = (', C[k].indexOf('defined( SHADOWMAP_TYPE_PCF )')), j = C[k].indexOf('#elif', i), t = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`;
  if (i > 0 && j > i) C[k] = C[k].slice(0, i) + `shadow = ${[['dx0', 'dy0'], ['dx1', 'dy0'], ['0.0', '0.0'], ['dx0', 'dy1'], ['dx1', 'dy1']].map(p => t(...p)).join(' + ')};
      if ( shadow > 0.5 && shadow < 4.5 ) shadow = ( shadow + ${[['0.0', 'dy0'], ['dx2', 'dy2'], ['0.0', 'dy2'], ['dx3', 'dy2'], ['dx0', '0.0'], ['dx2', '0.0'], ['dx3', '0.0'], ['dx1', '0.0'], ['dx2', 'dy3'], ['0.0', 'dy3'], ['dx3', 'dy3'], ['0.0', 'dy1']].map(p => t(...p)).join(' + ')} ) / 17.0; else shadow *= 0.2;
    ` + C[k].slice(j); }

// ---------- paredes, telhados e muros. Tipos (k):
// 0 reboco, 1 reboco gasto, 2 chapa horizontal, 3 chapa vertical, 4 tijolo, 5 telha, 6 pedra do castelo, 7 placas de pedra lisa,
// 8 pedra irregular, 9 sebe, 10 cobertura plana, 11 azulejo, 12 blocos, 13 madeira, 14 liso, 15 reboco a cair
// Faixa (bk): 0 pintada, 1 mármore em placas, 2 granito, 3 pedra irregular
export const wallMaterial = () => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.pedra;
    s.vertexShader = swap(swap(s.vertexShader, 'common', `#include <common>
      attribute vec4 aF; attribute vec4 aB; varying vec2 vF; flat varying vec2 vH; flat varying vec4 vB; varying vec3 vW;`), 'begin_vertex', `#include <begin_vertex>
      vF=aF.xy; vH=aF.zw; vB=aB; vW=position;`);
    s.fragmentShader = swap(swap(s.fragmentShader, 'common', `#include <common>
      varying vec2 vF; flat varying vec2 vH; flat varying vec4 vB; varying vec3 vW; ${NOISE}
      uniform highp sampler2DArray uT;`), 'color_fragment', `
      float kk=floor(vH.y+.5), bk=floor(kk/32.), k=kk-bk*32., sd=vB.w, H=vH.x; vec2 p=vF; vec3 col=vColor.rgb; vec2 w=max(fwidth(p)*.7,vec2(.003)); float nr=1.-smoothstep(.05,.3,max(w.x,w.y));
      vec2 q6=(dot(p,p)<1e-6?vec2((vW.x+vW.z)*.8,vW.y):p)/4.8, gx=dFdx(q6), gy=dFdy(q6);
      if(k<1.5||k>14.5){
        float n1=vn(p*.55+sd*40.), n2=vn(p*2.7+sd*19.), vz=step(14.5,k), ws=k<.5?.35:.7+.3*vz;
        col*=.93+.07*n1+.05*(n2-.5); col*=1.-ws*.10*smoothstep(.5,.95,vn(vec2(p.x*6.+sd*70.,p.y*.3+sd*9.))*.7+n2*.3);
        if(k>.5){ float m=vn(p*1.5+sd*55.)*.55+vn(p*6.3+sd*5.)*.30+vn(p*17.)*.15+.11*(1.-smoothstep(0.,1.9,p.y))-.10*step(sd,.62); col=mix(col,mix(vec3(.74,.69,.61),vec3(.60,.54,.45),vz)*(.82+.36*n2),smoothstep(.77-.07*vz,.81-.075*vz,m)*(.55+.25*vz)); }
        if(H>.01){ vec3 B=vB.rgb; float b=1.-smoothstep(H-w.y,H+w.y,p.y);
          if(bk<.5)B*=.92+.12*n2;
          else if(bk<1.5){ float x=p.x/1.12+sd*7., id=h21(vec2(floor(x),sd*90.)), v=vn(vec2(p.x*1.3+id*31.,p.y*3.4+p.x*1.6)); B*=.84+.2*id+.16*smoothstep(.45,.62,v)-.1*smoothstep(.7,.8,v); B*=1.-.45*nr*smoothstep(.488,.496,abs(fract(x)-.5)); }
          else if(bk<2.5)B*=mix(1.,.8+.4*h21(floor(p*48.)),nr)*(.94+.1*n2);
          else B*=textureGrad(uT,vec3(q6+sd*7.,2.),gx,gy).rgb*2.;
          col=mix(col,B,b); col*=1.-.3*(1.-smoothstep(0.,.02+w.y,abs(p.y-H)))*nr; }
        col*=mix(.80-.14*ws,1.,smoothstep(-.1,.9+n1*.7,p.y));
      } else if(k<2.5){ col*=mix(1.,.86+.2*smoothstep(.1,.5,abs(fract(p.y*3.3)-.5)),nr)*(.96+.06*vn(p*.4+sd*30.));
      } else if(k<3.5){ col*=mix(1.,.86+.2*smoothstep(.1,.5,abs(fract(p.x*4.)-.5)),nr)*(.95+.07*vn(vec2(p.x*.7,p.y*.2)+sd*30.));
      } else if(k<4.5){ vec2 g=vec2(p.x*4.,p.y*13.); g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float j=max(smoothstep(.44,.49,f.x),smoothstep(.34,.46,f.y)); col*=mix(1.,.78+.4*h21(floor(g)),nr); col=mix(col,vec3(.62,.57,.50),j*nr*.7); col*=.92+.12*vn(p*.5+sd*9.);
      } else if(k<5.5){ float t=abs(fract(p.x*4.4)-.5)*2., r=fract(p.y*2.7); col*=.76+.34*vn(p*vec2(.55,.45)+sd*30.)+.16*(vn(p*vec2(4.4,2.7))-.5); col*=mix(1.,.55+.58*smoothstep(0.,.9,t),nr); col*=mix(1.,.72+.28*smoothstep(0.,.22,r),nr); col=mix(col,col*vec3(.78,.82,.70),.5*smoothstep(.62,.85,vn(p*.33+sd*17.)));
      } else if(k<6.5){ col*=textureGrad(uT,vec3(q6,6.),gx,gy).rgb*2.; float g=vn(vW.xz*.21+vW.y*.33+9.); col*=(.80+.36*vn(vW.xz*.35+vW.y*.5)); col=mix(col,vec3(.40,.35,.27)*(.8+.4*g),.40*smoothstep(.60,.85,g)); col*=.80+.20*smoothstep(-.2,1.4,p.y);
      } else if(k<7.5){ vec2 g=vec2(p.x/1.1,p.y/.62); g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); col*=.90+.14*h21(floor(g)+sd*50.)+.06*vn(p*3.); col*=1.-.35*nr*smoothstep(.478,.492,max(f.x,f.y*1.01));
      } else if(k<8.5){ col*=textureGrad(uT,vec3(q6+sd*7.,2.),gx,gy).rgb*2.*(.9+.15*vn(p*.4));
      } else if(k<9.5){ col*=.55+.55*vn(p*7.+sd*9.)*nr+.45*(1.-nr)*.5+.2*vn(p*1.7); col*=.9+.3*h21(floor(p*22.))*nr;
      } else if(k<10.5){ col*=.86+.2*vn(p*.45+sd*10.)+.06*vn(p*3.); vec2 f=abs(fract(p*.5)-.5); col*=1.-.12*nr*smoothstep(.47,.49,max(f.x,f.y));
      } else if(k<11.5){ vec2 g=p*6.6, f=fract(g)-.5; float q=abs(length(f)-.34), o=smoothstep(.07,.02,q)+smoothstep(.10,.05,length(abs(f)-.5)); col=mix(col,vB.rgb,o*nr*.8+.28*(1.-nr)); col*=1.-.2*nr*smoothstep(.47,.49,max(abs(f.x),abs(f.y)));
      } else if(k<12.5){ vec2 g=vec2(p.x*2.5,p.y*5.); g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); col*=mix(1.,.84+.3*h21(floor(g)+sd*40.),nr)*(.9+.2*vn(p*9.)*nr); col*=1.-.4*nr*max(smoothstep(.46,.49,f.x),smoothstep(.42,.48,f.y));
      } else if(k<13.5){ float x=p.x/.62, id=h21(vec2(floor(x),floor(p.y/2.4)+sd*9.)); col*=.84+.26*id+.14*(vn(vec2(p.x*22.,p.y*.9+id*30.))-.5)*nr; col*=1.-.5*nr*smoothstep(.485,.495,abs(fract(x)-.5)); }
      diffuseColor.rgb*=col;`);
  };
  return m;
};
export const FX = { aF: 4, aB: 'b4' };
export const E = (k = 14, seed = .5, u = 0, v = 0) => ({ aF: [u, v, 0, k], aB: [0, 0, 0, seed] });

// ---------- chão. A folha de pedras (pisos.js) dá o desenho; aqui juntam-se o desgaste, o musgo, as gretas e as marcas.
// Tipos: 0 asfalto liso, 1 cubos de granito, 2 terra, 3 calçada miúda, 4 tinta, 5 asfalto velho, 6 lajes, 7 pedra com faixa de lajes, 8 relvado de jogo, 9 sintético, 10 estacionamento,
// 12 lancil, 13 calçada da Praça, 14 piso duro, 15 lajes grandes, 16 e 24 pedra solta, 17 relva, 18 e 25 pedra irregular com argamassa, 19 tijolo de pavimento, 20 lajes de betão,
// 21 cubos com musgo, 22 lajeta bege, 23 cubos no passeio, 26 pavê, 27 tinta sobre cubos
export const roadMaterial = off => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: !!off, polygonOffsetFactor: off, polygonOffsetUnits: off * 2 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.pedra;
    s.vertexShader = swap(swap(s.vertexShader, 'common', `#include <common>
      attribute vec4 aA; attribute float aK; varying vec4 vA; flat varying float vK; varying vec2 vP;`), 'begin_vertex', `#include <begin_vertex>
      vA=aA; vK=aK; vP=position.xz;`);
    s.fragmentShader = swap(swap(s.fragmentShader, 'common', `#include <common>
      varying vec4 vA; flat varying float vK; varying vec2 vP; uniform highp sampler2DArray uT; ${NOISE}
      float ln(float d,float t,float w){return 1.-smoothstep(t,t+w,abs(d));}
      float rct(vec2 p,vec2 h,float t,float w){vec2 q=abs(p)-h;return ln(max(q.x,q.y),t,w);}`), 'color_fragment', `
      vec3 c=vColor.rgb; float w=max(length(fwidth(vP)),.001), kk=floor(vK+.5), sp=floor(kk/32.), k=kk-sp*32.; float fd=1.-smoothstep(.03,.14,w), fm=1.-smoothstep(.1,.5,w);
      float ax=abs(vA.x), e=vA.z-ax, L=8.; vec2 uv=mat2(.92,.39,-.39,.92)*vP;
      if(k==1.||k==21.||k==23.||k==27.) L=0.; else if(k==3.||k==13.) L=1.; else if(k==18.||k==25.) L=2.; else if(k==7.||k==16.||k==24.) L=3.; else if(k==22.){ L=4.; uv=vA.xy; } else if(k==19.||k==26.){ L=5.; uv=vA.xy; }
      if(k==25.&&vA.w>1.5) uv*=vA.w;   // pedra mais miúda
      vec3 tx=texture(uT,vec3(uv/4.8,L)).rgb*2., mk=texture(uT,vec3(mat2(.6,.8,-.8,.6)*vP/17.,7.)).rgb; float ma=.86+.28*mk.g, rod=smoothstep(.55,0.,abs(ax-vA.z*.5)-.2);
      if(k==0.||k==5.){ c*=tx*ma; c*=1.-.09*rod; c*=1.-.16*smoothstep(.5,0.,e);
        if(k>4.){ c*=1.-.55*fm*(1.-mk.r); c*=mix(vec3(1.),vec3(.80,.80,.81),step(.5,mk.b)*step(.3,e)*.7); c*=.95+.1*mix(mk.g,vn(vP*.05),.6); }
        else { float line=ln(vA.x,.06,w)*step(fract(vA.y/7.),.5), ed=ln(e-.32,.06,w); c=mix(c,vec3(.80),max(line,ed)*vA.w*.9*(1.-smoothstep(.15,.6,w))); }
      } else if(L==0.){ c*=tx*ma; if(k==1.||k==21.){ c*=1.-.07*rod; c*=1.-.12*smoothstep(.35,0.,e); }
        float mu=(k==21.?.85:k==27.?0.:.30)*smoothstep(.40,.66,mk.g+.22*smoothstep(1.1,0.,e)); c=mix(c,vec3(.105,.125,.055),mu*(1.-smoothstep(.50,.86,tx.g))*.9); if(k==21.) c=mix(c,c*vec3(.86,.92,.72),mu*.6);
      } else if(k==2.){ c*=.82+.3*vn(vP*1.3)+.12*vn(vP*7.)*fm; c=mix(c,vec3(.33,.36,.17),(1.-smoothstep(.15,.5,ax))*.55*mk.g); c*=1.-.15*rod;
      } else if(k==3.){ c*=tx*(.90+.18*mk.g); c=mix(c,c*vec3(.74,.68,.58),.5*smoothstep(.52,.80,mk.g));
      } else if(k==4.||k==6.){ vec2 g=vP*2.5, f=abs(fract(g)-.5); c*=(.90+.12*h21(floor(g))*fm)*ma; c*=1.-.3*fd*smoothstep(.465,.49,max(f.x,f.y));
      } else if(L==3.){ if(ax<.62&&k==7.){ vec2 q=vec2(vA.x/1.24+.5,vA.y/.9), f=abs(fract(q)-.5); c=vec3(.25,.265,.285)*(.85+.3*h21(floor(q)))*(1.-.35*fd*smoothstep(.465,.49,max(f.x,f.y)))*ma; } else { c*=tx*ma; c=mix(c,vec3(.12,.135,.06),.55*smoothstep(.50,.72,mk.g)*(1.-smoothstep(.55,.95,tx.g))); }
      } else if(k==8.||k==9.||k==14.){ vec2 q=vA.xy-vA.zw*.5; vec2 hs=vA.zw*.5-vec2(1.2); float l=0., lw=.055;
        if(k<8.5){ c*=.84+.18*step(.5,fract(vA.x/11.))+.16*(vn(vP*.35)-.5)+.12*(vn(vP*6.)-.5)*fm; lw=.07; } else if(k<9.5){ c*=.94+.08*step(.5,fract(vA.x/9.))+.08*(vn(vP*9.)-.5)*fm; } else c*=.92+.12*mk.g;
        if(sp<.5){ float s=clamp(vA.w/66.,.42,1.); l=max(rct(q,hs,lw,w),ln(q.x,lw,w)*step(abs(q.y),hs.y)); float r=length(q); l=max(l,ln(r-9.15*s,lw,w)); l=max(l,1.-smoothstep(.12,.12+w,r)); vec2 e=vec2(hs.x-abs(q.x),abs(q.y)); if(e.x>0.){ l=max(l,max(ln(e.x-16.5*s,lw,w)*step(e.y,20.15*s),ln(e.y-20.15*s,lw,w)*step(e.x,16.5*s))); l=max(l,max(ln(e.x-5.5*s,lw,w)*step(e.y,9.16*s),ln(e.y-9.16*s,lw,w)*step(e.x,5.5*s))); l=max(l,ln(length(e-vec2(11.*s,0.))-9.15*s,lw,w)*step(16.5*s,e.x)); } }
        else if(sp<1.5){ l=max(rct(q,vec2(11.885,5.485),.04,w),max(ln(abs(q.y)-4.115,.04,w)*step(abs(q.x),11.885),max(ln(abs(q.x)-6.4,.04,w)*step(abs(q.y),4.115),ln(q.y,.04,w)*step(abs(q.x),6.4)))); c=mix(c*vec3(.55,.75,.62),c,step(abs(q.x),11.9)*step(abs(q.y),5.5)); }
        else if(sp<2.5){ l=max(ln(abs(q.x)-6.95,.035,w),ln(q.y,.035,w)*step(abs(q.x),6.95)); } else { l=max(rct(q,hs,lw,w),ln(q.x,lw,w)*step(abs(q.y),hs.y)); l=max(l,ln(length(q)-1.8,lw,w)); vec2 e=vec2(hs.x-abs(q.x),q.y); l=max(l,ln(length(e)-6.25,lw,w)*step(0.,e.x)); l=max(l,ln(abs(e.y)-2.45,lw,w)*step(0.,e.x)*step(e.x,5.8)+ln(e.x-5.8,lw,w)*step(abs(e.y),2.45)); }
        c=mix(c,vec3(.88),clamp(l,0.,1.)*.92*(1.-smoothstep(.3,1.2,w)));
      } else if(k==10.){ c*=tx*ma; float y=mod(vA.y,16.4), bay=step(y,5.)+step(11.4,y); float l=ln((fract(vA.x/2.5)-.5)*2.5,.05,w)*bay; c=mix(c,vec3(.80),l*.85*(1.-smoothstep(.15,.6,w)));
      } else if(k==12.){ c*=mix(1.,.80+.36*h21(floor(vP*42.)),fd); c*=.92+.14*h21(vec2(floor(vA.y),3.)); c*=1.-.5*fd*ln(fract(vA.y)-.5,.012,w);
      } else if(k==13.){ vec2 q=(fract(vA.xy/3.6)-.5)*3.6, a=abs(q); float r=max(a.x,a.y), st=atan(q.y,q.x)/6.2832; float d=smoothstep(.5-w*2.,.5+w*2.,abs(fract((r+st*.42)/.42*.5)-.5)*2.); d*=step(.16,r)*step(r,1.58); d=max(d,1.-smoothstep(.07,.07+w,1.8-r)); c=mix(c,vec3(.135,.14,.15),d*.92)*tx*ma;
      } else if(k==15.){ vec2 g=vP*1.6, f=abs(fract(g)-.5); c*=(.92+.10*h21(floor(g))*fm)*ma; c*=1.-.3*fd*smoothstep(.475,.49,max(f.x,f.y)); vec2 s=abs(fract(vA.xy/7.2)-.5); c=mix(c,c*.62,smoothstep(.455,.46,max(s.x,s.y)));
      } else if(k==17.){ c*=.66+.36*vn(vP*1.4)+.34*vn(vP*7.)*fm+.2*(1.-fm)*.5; c*=1.+fd*(.55*vn(vP*vec2(38.,11.))+.55*vn(vP*vec2(13.,41.))-.55)*.8; c=mix(c,vec3(.36,.33,.15),.35*smoothstep(.55,.8,vn(vP*.22+3.)));
      } else if(k==20.){ vec2 g=vA.xy*2.5, f=abs(fract(g)-.5); c*=mix(1.,.86+.24*h21(floor(g)),fm)*ma; c*=1.-.34*fd*smoothstep(.45,.49,max(f.x,f.y));
      } else { c*=tx*ma; if(k==22.) c=mix(c,vec3(.17,.17,.10),.34*smoothstep(.52,.78,mk.g)*(1.-smoothstep(.55,.9,tx.g))); if(k==25.) c*=1.-.10*smoothstep(.55,.8,mk.g); }
      diffuseColor.rgb*=c;`);
  };
  return m;
};

export const groundMaterial = tex => {
  const m = new THREE.MeshLambertMaterial({ map: tex });
  m.onBeforeCompile = s => {
    s.vertexShader = swap(swap(s.vertexShader, 'common', '#include <common>\nvarying vec2 vP;'), 'begin_vertex', '#include <begin_vertex>\nvP=position.xz;');
    s.fragmentShader = swap(swap(s.fragmentShader, 'common', '#include <common>\nvarying vec2 vP;' + NOISE), 'map_fragment', `#include <map_fragment>
      float gw=length(fwidth(vP)), fd=1.-smoothstep(.1,.6,gw), f2=1.-smoothstep(.02,.12,gw); diffuseColor.rgb*=mix(1.,.74+.30*vn(vP*1.1)+.22*vn(vP*5.),fd); diffuseColor.rgb*=1.+f2*(.5*vn(vP*vec2(34.,9.))+.5*vn(vP*vec2(11.,37.))-.5)*.5; diffuseColor.rgb*=.9+.2*vn(vP*.06);`);
  };
  return m;
};

// ---------- recortes da folha de texturas: o alfa 0,8 é vidro; o alfa da cor diz quanto acende à noite
export const cutMaterial = (tex, o = {}) => {
  const m = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: o.at ?? .42, side: o.side ?? THREE.DoubleSide, polygonOffset: !!o.off, polygonOffsetFactor: o.off || 0, polygonOffsetUnits: o.off || 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = U.night; s.uniforms.uTime = U.time;
    if (o.wind) s.vertexShader = swap(swap(s.vertexShader, 'common', '#include <common>\nuniform float uTime;'), 'begin_vertex', `#include <begin_vertex>
      float sw=color.a<.99?1.:0.; transformed.xz+=sw*.05*vec2(sin(uTime*1.7+position.y*2.+instanceMatrix[3].x),cos(uTime*1.3+position.x*2.+instanceMatrix[3].z));`);
    if (o.wind) s.fragmentShader = swap(s.fragmentShader, 'normal_fragment_begin', '#include <normal_fragment_begin>\nif(vColor.a<.99) normal=normalize(vNormal);');   // as folhas apanham a luz da copa, vistas de um lado ou do outro
    else s.fragmentShader = swap(s.fragmentShader, 'normal_fragment_begin', '#include <normal_fragment_begin>\nif(dot(normalize(vNormal),viewMatrix[1].xyz)>.97) normal=normalize(vNormal);');   // a erva apanha sempre a luz de cima
    s.fragmentShader = swap(swap(swap(s.fragmentShader, 'common', '#include <common>\nuniform float uNight; float gl=0.,dentro=0.;'), 'color_fragment', o.wind ? 'diffuseColor.rgb*=vColor.rgb; if(vColor.a<.99){ vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); diffuseColor.a*=smoothstep(.06,.38,abs(dot(fn,normalize(vViewPosition)))); }' : `
      gl=(1.-vColor.a)*(1.-smoothstep(.84,.94,diffuseColor.a)); dentro=1.-smoothstep(.72,.77,diffuseColor.a); diffuseColor.rgb*=vColor.rgb;`), 'emissivemap_fragment', o.wind ? 'if(vColor.a<.99) totalEmissiveRadiance+=diffuseColor.rgb*vec3(.2,.21,.13)*(1.-uNight);' : o.glow ? 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*1.1*(1.-vColor.a);' : 'totalEmissiveRadiance+=mix(vec3(1.,.64,.27)*(.55+.6*diffuseColor.g)*uNight,diffuseColor.rgb*vec3(1.2,1.,.74)*(.14+.8*uNight),dentro)*gl;');
  };
  m.customProgramCacheKey = () => 'recorte' + (o.wind ? 'v' : '') + (o.glow ? 'l' : '');   // sem isto o three.js usa o mesmo programa para todos e os letreiros não acendem
  return m;
};
