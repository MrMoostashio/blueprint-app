(function(){
/* Marbled three-color circle: soft color pools pulled around by swirling noise.
   No hard seams and no center point. Each month's seed gives its own pattern. */
function hash(i,j,s){ let h=(i*374761393+j*668265263+s*2147483647)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967295; }
function noise(x,y,s){
  const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi;
  const u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  const a=hash(xi,yi,s), b=hash(xi+1,yi,s), c=hash(xi,yi+1,s), d=hash(xi+1,yi+1,s);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function seedOf(str){ let h=7; for(const c of String(str)) h=(h*33+c.charCodeAt(0))>>>0; return h; }
function vivid(c){ // raise saturation, keep lightness in a rich range
  let [r,g,b]=c.map(v=>v/255); const mx=Math.max(r,g,b), mn=Math.min(r,g,b); let h=0, l=(mx+mn)/2, d=mx-mn, s=d?d/(1-Math.abs(2*l-1)):0;
  if(d){ if(mx===r) h=((g-b)/d)%6; else if(mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0) h+=360; }
  s=Math.min(1,s*1.5+0.18); l=Math.max(0.40,Math.min(0.58,l));
  const k=(1-Math.abs(2*l-1))*s, x=k*(1-Math.abs((h/60)%2-1)), m=l-k/2; let o=[0,0,0];
  if(h<60)o=[k,x,0]; else if(h<120)o=[x,k,0]; else if(h<180)o=[0,k,x]; else if(h<240)o=[0,x,k]; else if(h<300)o=[x,0,k]; else o=[k,0,x];
  return o.map(v=>(v+m)*255);
}
const rgb=h=>{ h=h.replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); const n=parseInt(h,16); return [(n>>16)&255,(n>>8)&255,n&255]; };

BP.marble = (colors, size=240, seedStr='x') => {
  const seed=seedOf(seedStr)%9973, rnd=(k)=>hash(k,seed,3);
  const cv=document.createElement('canvas'); cv.width=cv.height=size;
  cv.style.cssText='width:100%;height:100%;display:block;border-radius:50%';
  const ctx=cv.getContext('2d'), img=ctx.createImageData(size,size), px=img.data;
  const C=colors.slice(0,3).map(rgb).map(vivid);
  const base=rnd(1)*Math.PI*2, tw=0.7+rnd(2)*0.6, ox=rnd(3)*50, oy=rnd(4)*50;
  const A=[0,1,2].map(k=>({x:Math.cos(base+k*2.0944)*0.6, y:Math.sin(base+k*2.0944)*0.6}));
  const inv=2/size;
  for(let py=0;py<size;py++) for(let pxl=0;pxl<size;pxl++){
    let x=(pxl+.5)*inv-1, y=(py+.5)*inv-1;
    const r=Math.hypot(x,y); const i=(py*size+pxl)*4;
    if(r>1.02){ px[i+3]=0; continue; }
    // swirl: rotate more toward the center so boundaries spiral
    const ang=(1-Math.min(r,1))*tw, ca=Math.cos(ang), sa=Math.sin(ang);
    let u=x*ca-y*sa, v=x*sa+y*ca;
    // two passes of domain warping for a fluid look
    u+=(noise(u*1.7+ox,v*1.7+oy,seed)-.5)*0.22;  v+=(noise(u*1.7+oy,v*1.7+ox,seed+1)-.5)*0.22;
    u+=(noise(u*3.1+ox,v*3.1,seed+2)-.5)*0.07;  v+=(noise(u*3.1,v*3.1+oy,seed+3)-.5)*0.07;
    // soft weight of each color pool
    let w0=0,w1=0,w2=0; const W=[0,0,0];
    for(let k=0;k<3;k++){ const dx=u-A[k].x, dy=v-A[k].y; W[k]=Math.exp(-(dx*dx+dy*dy)/(2*0.31*0.31)); }
    w0=W[0]**3.2; w1=W[1]**3.2; w2=W[2]**3.2;
    const sum=w0+w1+w2+1e-6; w0/=sum; w1/=sum; w2/=sum;
    // faint marbling veins
    const vein=1+0.018*Math.sin((u*5+noise(u*2.4,v*2.4,seed+4)*6)*1.2);
    let R=(C[0][0]*w0+C[1][0]*w1+C[2][0]*w2)*vein,
        G=(C[0][1]*w0+C[1][1]*w1+C[2][1]*w2)*vein,
        B=(C[0][2]*w0+C[1][2]*w1+C[2][2]*w2)*vein;
    px[i]=Math.min(255,R); px[i+1]=Math.min(255,G); px[i+2]=Math.min(255,B);
    px[i+3]=Math.max(0,Math.min(1,(1.0-r)*size/2*0.9+0.5))*255;
  }
  ctx.putImageData(img,0,0);
  return cv;
};
})();
