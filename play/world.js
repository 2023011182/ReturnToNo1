'use strict';
// Meter coordinates match the Unity exterior. yaw=0 looks north (+Z).
async function readCampus(){
  const response=await fetch('./campus.bin');
  if(!response.ok) throw Error('校园资源暂时无法下载，请联网重试');
  const bytes=await response.arrayBuffer();
  if(new Uint8Array(bytes)[0]===31&&!window.DecompressionStream)throw Error('浏览器版本较早，请升级系统或使用全景模式');
  const buffer=new Uint8Array(bytes)[0]===31?
    await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes;
  const size=new DataView(buffer).getUint32(0,true), base=4+size;
  const index=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)));
  const blocks=new Uint8Array(buffer,buffer.byteLength-420000).slice();
  return {buffer,index,base,blocked:(x,z)=>{
    if(x<-290||x>383||z<-26||z>244)return true;
    const j=Math.floor(4*z+160)*2800+Math.floor(x*4+1200);
    return !!(blocks[j>>3]&(128>>(j&7)));
  }};
}
function terrain(x,z){
  if(Math.abs(x)>13&&Math.abs(x)<20&&z>=135&&z<160){
    let u=z-136.82;
    return Math.min(3,Math.max(0,Math.floor(u/5.91)+Math.min(1,(u%5.91)/4.23)))*1.757;
  }
  return 0;
}
function outdoor(canvas,world){
  const g=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
  if(!g)throw Error('当前浏览器不支持 WebGL 2，请使用全景模式');
  const {buffer,index,base}=world;
  function program(v,f){
    const p=g.createProgram();
    for(const [type,code] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
      const s=g.createShader(type);g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);
      g.compileShader(s); if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
      g.attachShader(p,s);g.deleteShader(s);
    }
    g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
    const uniforms={};
    for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
      const key=g.getActiveUniform(p,i).name; uniforms[key]=g.getUniformLocation(p,key);
    }
    return {p,...uniforms};
  }
  const attrs=`
    layout(location=0) in vec3 localPos;
    layout(location=1) in vec4 normalAO;
    layout(location=2) in vec4 tint;
    layout(location=3) in vec4 inst;
    layout(location=4) in float scale;
    uniform vec3 origin,extent;
    uniform bool instance;
    vec3 point(out vec3 n){
      vec3 p=localPos*extent+origin; n=(normalAO.rgb*255.-128.)/126.;
      if(instance){
        float c=cos(inst.w),s=sin(inst.w);
        mat2 a=mat2(c,-s,s,c);
        p.xz=a*p.xz;n.xz=a*n.xz;p=inst.xyz+p*scale;
      }
      return p;
    }
    vec3 shadowCoords(vec3 p){
      return vec3((p.x-0.53*p.y-45.)/377.,(p.z+0.38*p.y-108.)/180.,0.82-p.y/55.);
    }
  `;
  const lighting=`
    const vec3 sun=vec3(.445,.837,-.32);
    vec3 sky(vec3 d){
      float h=max(d.y,0.);
      vec3 col=mix(vec3(.918,.925,.886),vec3(.31,.60,.85),sqrt(clamp(h*1.66,0.,1.)));
      float a=max(dot(d,sun),0.);
      return col+vec3(1.,.74,.43)*(.13*pow(a,6.)+.5*pow(a,92.));
    }
  `;
  const viewUniforms='uniform vec3 eye,forward,right,up;uniform vec2 lens;\n';
  const shadows=program(attrs+`void main(){vec3 n;gl_Position=vec4(shadowCoords(point(n)),1.);}`,`void main(){}`);
  const sky=program(`out vec2 xy;void main(){
    xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(xy,1.,1.);
  }`,viewUniforms+lighting+`in vec2 xy;out vec4 color;
    void main(){color=vec4(sky(normalize(forward+right*xy.x*lens.x+up*xy.y*lens.y)),1.);}`);
  const main=program(attrs+viewUniforms+`
    out vec3 position,norm;out vec4 base;flat out int category;
    void main(){
      vec3 n; position=point(n);norm=n;
      vec3 v=position-eye;float z=dot(v,forward);
      gl_Position=vec4(vec2(dot(v,right),dot(v,up))/lens,z*1.00048-.24,z);
      base=vec4(tint.rgb,normalAO.a);category=int(round(tint.a*255.));
    }`,viewUniforms+lighting+`
    in vec3 position,norm; in vec4 base; flat in int category;
    uniform highp sampler2DShadow shade;
    out vec4 color;
    float tile(vec2 p) {
      vec2 r=abs(fract(p+.5)-.5);
      vec2 foot=max(fwidth(p),vec2(.001));
      vec2 edge=smoothstep(vec2(.0),foot*.8+.018,r);
      return (1.-min(edge.x,edge.y))*(1.-smoothstep(.12,.55,max(foot.x,foot.y)));
    }
    void main(){
      vec3 n=normalize(norm);vec3 delta=position-eye;float dist=length(delta);
      vec3 ray=delta/max(dist,.01);
      vec3 p=position;
      vec3 uv=vec3((p.x-.53*p.y-45.)/377.,(p.z+.38*p.y-108.)/180.,.82-p.y/55.)*.5+.5;
      float occ=texture(shade,uv-vec3(0.,0.,.0024));
      vec3 albedo=base.rgb;
      if(category==1){
        vec2 brick=vec2(abs(n.x)>.5?p.z:p.x,p.y)/vec2(.39,.135);
        brick.x+=.5*floor(brick.y);
        albedo=mix(albedo,vec3(.79,.74,.68),.16*tile(brick));
      }
      if(category==4||category==2)albedo*=1.-.13*tile(p.xz/vec2(.86,.58))*abs(n.y);
      float sunlit=max(dot(n,sun),0.);
      vec3 ambient=mix(vec3(.48,.45,.45),vec3(.76,.816,.88),.5+.5*n.y);
      vec3 c=albedo*(ambient*(.44+.56*base.a)+vec3(.44,.394,.32)*sunlit*occ);
      if(category==10||category==11){
        vec3 d=reflect(ray,n);
        float f=pow(1.-abs(dot(n,ray)),3.);
        if(category==11){
          d.y+=.024*sin(p.x*9.+sin(p.z*12.));
          c=mix(c,sky(d)*vec3(.58,.86,.93),.2+.56*f);
        }else c=mix(c,sky(d)*vec3(.65,.79,.91),.15+.48*f);
      }
      if(category==14||category==16)c+=vec3(.05,.065,.012)*occ;
      if(category==12)c=albedo*1.1;
      float mist=1.-exp(-dist*dist*.000012);
      c=mix(c,sky(ray),mist);
      color=vec4(c,1.);
    }`);
  const meshes=[];
  function upload(type,data,usage=g.STATIC_DRAW){
    const b=g.createBuffer();g.bindBuffer(type,b);g.bufferData(type,data,usage);return b;
  }
  function attr(i,n,t,normalize,stride,offset,div=0){
    g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,normalize,stride,offset);g.vertexAttribDivisor(i,div);
  }
  for(const [off,v,num,count,kind,...bounds] of index){
    const vao=g.createVertexArray();g.bindVertexArray(vao);
    const at=base+off;
    upload(g.ARRAY_BUFFER,new Uint8Array(buffer,at,14*v));
    attr(0,3,g.UNSIGNED_SHORT,true,14,0);attr(1,4,g.UNSIGNED_BYTE,true,14,6);attr(2,4,g.UNSIGNED_BYTE,true,14,10);
    upload(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(buffer,at+14*v,num));
    const m={vao,num,count,kind,lo:bounds.slice(0,3),span:bounds.slice(3),x:bounds[0]+bounds[3]/2,
      z:bounds[2]+bounds[5]/2,r:Math.hypot(bounds[3],bounds[5])/2};
    if(count){
      m.all=new Float32Array(buffer,(at+14*v+num*2+3)&~3,count*5).slice();
      m.stage=new Float32Array(count*5);
      m.instances=upload(g.ARRAY_BUFFER,m.all,g.DYNAMIC_DRAW);
      attr(3,4,g.FLOAT,false,20,0,1);attr(4,1,g.FLOAT,false,20,16,1);
    }
    meshes.push(m);
  }
  g.bindVertexArray(null);
  function draw(m,s,count){
    g.bindVertexArray(m.vao);
    g.uniform3fv(s.origin,m.lo);g.uniform3fv(s.extent,m.span);g.uniform1i(s.instance,m.count?1:0);
    if(m.count)g.drawElementsInstanced(g.TRIANGLES,m.num,g.UNSIGNED_SHORT,0,count);
    else g.drawElements(g.TRIANGLES,m.num,g.UNSIGNED_SHORT,0);
  }
  // The campus is static. Generate one sun depth map per context, never once per frame.
  const shadow=g.createTexture(),fb=g.createFramebuffer();
  g.bindTexture(g.TEXTURE_2D,shadow);
  g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,2048,1024,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
  for(const [key,val] of [[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL],
      [g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])
    g.texParameteri(g.TEXTURE_2D,key,val);
  g.bindFramebuffer(g.FRAMEBUFFER,fb);
  g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,shadow,0);
  g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('此设备不支持校园阴影贴图');
  g.viewport(0,0,2048,1024);g.enable(g.DEPTH_TEST);g.clear(g.DEPTH_BUFFER_BIT);g.useProgram(shadows.p);
  for(const m of meshes)draw(m,shadows,m.count);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(fb);
  return function frame(cam){
    const a=cam.yaw,b=cam.pitch,sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b);
    const dpr=Math.min(devicePixelRatio||1,1.75,Math.sqrt(1350000/(canvas.clientWidth*canvas.clientHeight)));
    const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const vertical=Math.min(1.12,Math.max(.58,.88*Math.sqrt(h/w))),horizontal=vertical*w/h;
    g.viewport(0,0,w,h);
    function set(s){
      g.useProgram(s.p);
      g.uniform3f(s.forward,sa*cb,sb,ca*cb);g.uniform3f(s.right,ca,0,-sa);g.uniform3f(s.up,-sa*sb,cb,-ca*sb);
      g.uniform2f(s.lens,horizontal,vertical);
    }
    g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.DEPTH_TEST);g.bindVertexArray(null);set(sky);
    g.drawArrays(g.TRIANGLES,0,3);g.enable(g.DEPTH_TEST);set(main);
    g.uniform3f(main.eye,cam.x,cam.y,cam.z);
    const tan=horizontal/Math.max(.15,cb-Math.abs(sb)*vertical),side=Math.sqrt(1+tan*tan);
    function visible(x,z,r,range){
      const dx=x-cam.x,dz=z-cam.z;
      if(dx*dx+dz*dz>(range+r)*(range+r))return false;
      if(cb<Math.abs(sb)*vertical)return true;
      const front=dx*sa+dz*ca;
      return front>=-r&&Math.abs(dx*ca-dz*sa)<=front*tan+r*side;
    }
    for(const m of meshes){
      if(m.count){
        let k=0;
        for(let i=0;i<m.all.length;i+=5){
          if(!visible(m.all[i],m.all[i+2],8,m.kind===2?118:74))continue;
          for(let j=0;j<5;j++)m.stage[k++]=m.all[i+j];
        }
        if(!k)continue;
        g.bindBuffer(g.ARRAY_BUFFER,m.instances);g.bufferSubData(g.ARRAY_BUFFER,0,m.stage,0,k);draw(m,main,k/5);
      }else if(visible(m.x,m.z,m.r,420))draw(m,main,1);
    }
    g.bindVertexArray(null);
  };
}
