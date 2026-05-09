import { useState, useMemo, useEffect, useRef } from "react";
import * as THREE from "three";

// ── DATA ──────────────────────────────────────────────────────────────────────
const PRODUCTS = [
  { id:1, name:"Premium T-Shirt", price:1000, originalPrice:null, category:"Clothing", subcat:"Tops", rating:4.8, reviews:0, stock:50, badge:"New", colors:["#1a1a1a","#ffffff"], sizes:["S","M","L","XL"], desc:"Premium quality T-shirt. Soft breathable fabric. Regular fit for all-day comfort. Available in Black and White.", tags:["tshirt","cotton","basics","premium"], accentHex:0xc8a96e },
];

const CATS  = ["All","Clothing"];
const SORTS = ["Featured","Price: Low to High","Price: High to Low","Highest Rated","Most Reviews"];
const SIZES = ["XS","S","M","L","XL"];
const MARQUEE = ["ZAIHAM","FREE SHIPPING","NEW ARRIVALS","PREMIUM QUALITY","LIMITED EDITION","ZAIHAM.XYZ","MADE TO ORDER","EXCLUSIVE DROPS"];
const EMOJIS  = {1:"👕"};

function makeGeo(id){
  switch(id){
    case 1: return new THREE.TorusKnotGeometry(1.1,0.36,180,48,2,3);
    case 2: return new THREE.TorusKnotGeometry(1.0,0.30,180,48,3,5);
    case 3: return new THREE.TorusKnotGeometry(1.2,0.40,180,48,2,5);
    case 4: return new THREE.OctahedronGeometry(1.2,1);
    case 5: return new THREE.IcosahedronGeometry(1.2,1);
    case 6: return new THREE.TorusGeometry(0.9,0.34,32,100);
    case 7: return new THREE.TorusKnotGeometry(1.1,0.38,180,48,2,3);
    case 8: return new THREE.OctahedronGeometry(1.1,2);
    case 9: return new THREE.TorusKnotGeometry(1.0,0.32,180,48,3,4);
    default: return new THREE.SphereGeometry(1.1,32,32);
  }
}

// ── ZHM LOGO ─────────────────────────────────────────────────────────────────
function ZHMLogo({ size=40, animated=false }){
  return(
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg"
      style={animated?{animation:"zhmSpin 12s linear infinite"}:{}}>
      <polygon points="22,1.5 40.5,11.5 40.5,32.5 22,42.5 3.5,32.5 3.5,11.5" stroke="#c8a96e" strokeWidth="0.9" fill="none"/>
      <polygon points="22,6 36,14 36,30 22,38 8,30 8,14" stroke="#c8a96e" strokeWidth="0.4" fill="none" opacity="0.28"/>
      <line x1="22" y1="1.5" x2="22" y2="42.5" stroke="#c8a96e" strokeWidth="0.3" opacity="0.18"/>
      <line x1="3.5" y1="22" x2="40.5" y2="22" stroke="#c8a96e" strokeWidth="0.3" opacity="0.18"/>
      <text x="22" y="26.5" textAnchor="middle" fontFamily="'Bebas Neue',sans-serif" fontSize="11.5" fill="#c8a96e" letterSpacing="2.5">ZHM</text>
      {[["22","1.5"],["40.5","11.5"],["40.5","32.5"],["22","42.5"],["3.5","32.5"],["3.5","11.5"]].map(([cx,cy],i)=>
        <circle key={i} cx={cx} cy={cy} r="1.2" fill="#c8a96e"/>)}
    </svg>
  );
}

// ── 3D CARD VIEWER ────────────────────────────────────────────────────────────
function ThreeCard({ product }){
  const ref = useRef(null);
  useEffect(()=>{
    const canvas = ref.current; if(!canvas) return;
    let raf, renderer;
    const init = ()=>{
      const W = canvas.offsetWidth, H = canvas.offsetHeight;
      if(!W||!H){ raf=requestAnimationFrame(init); return; }
      renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
      renderer.setSize(W,H); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.4;
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(55, W/H, 0.1, 50); cam.position.z=3.6;
      scene.add(new THREE.AmbientLight(0x111111));
      const aL = new THREE.PointLight(product.accentHex, 10, 14); aL.position.set(2,3,4); scene.add(aL);
      const bL = new THREE.PointLight(0xffffff, 1.5, 12); bL.position.set(-3,-2,2); scene.add(bL);
      const geo = makeGeo(product.id);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color:0x080808,roughness:0.06,metalness:0.97}));
      const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color:product.accentHex,wireframe:true,transparent:true,opacity:0.12}));
      scene.add(mesh,wire);
      const clock = new THREE.Clock();
      const tick=()=>{
        raf=requestAnimationFrame(tick); const t=clock.getElapsedTime();
        mesh.rotation.x+=0.004; mesh.rotation.y+=0.009;
        wire.rotation.copy(mesh.rotation);
        aL.position.x=Math.sin(t*0.5)*3; aL.position.z=Math.cos(t*0.5)*3+3;
        renderer.render(scene,cam);
      }; tick();
    };
    raf=requestAnimationFrame(init);
    return()=>{ cancelAnimationFrame(raf); renderer&&renderer.dispose(); };
  },[product.id]);
  return <canvas ref={ref} style={{width:"100%",height:"100%",display:"block"}}/>;
}

// ── 3D MODAL VIEWER ───────────────────────────────────────────────────────────
function ThreeModal({ product }){
  const ref = useRef(null);
  useEffect(()=>{
    const canvas = ref.current; if(!canvas) return;
    let raf, renderer, rotX=0, rotY=0, isDrag=false, px=0, py=0, autoRot=true;
    const init=()=>{
      const W=canvas.offsetWidth, H=canvas.offsetHeight;
      if(!W||!H){ raf=requestAnimationFrame(init); return; }
      renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
      renderer.setSize(W,H); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.6;
      const scene=new THREE.Scene();
      const cam=new THREE.PerspectiveCamera(50,W/H,0.1,100); cam.position.z=5;
      scene.add(new THREE.AmbientLight(0x050505));
      const mL=new THREE.PointLight(product.accentHex,16,22); mL.position.set(3,4,5); scene.add(mL);
      const fL=new THREE.PointLight(0x0a1020,4,18); fL.position.set(-5,-3,2); scene.add(fL);
      const rL=new THREE.PointLight(0xffffff,2,10); rL.position.set(-2,2,-4); scene.add(rL);
      const geo=makeGeo(product.id);
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x050505,roughness:0.04,metalness:0.98}));
      const wire=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:product.accentHex,wireframe:true,transparent:true,opacity:0.18}));
      const grid=new THREE.Mesh(new THREE.PlaneGeometry(16,16,16,16),new THREE.MeshBasicMaterial({color:0x1a1a1a,wireframe:true,transparent:true,opacity:0.15}));
      grid.rotation.x=-Math.PI/2; grid.position.y=-2.4;
      scene.add(mesh,wire,grid);
      const onDown=e=>{ isDrag=true; autoRot=false; px=e.clientX??(e.touches?.[0]?.clientX??0); py=e.clientY??(e.touches?.[0]?.clientY??0); };
      const onMove=e=>{ if(!isDrag) return; const cx=e.clientX??(e.touches?.[0]?.clientX??0),cy=e.clientY??(e.touches?.[0]?.clientY??0); rotY+=(cx-px)*0.012; rotX+=(cy-py)*0.012; rotX=Math.max(-Math.PI/2,Math.min(Math.PI/2,rotX)); px=cx; py=cy; };
      const onUp=()=>{ isDrag=false; };
      canvas.addEventListener("mousedown",onDown); window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
      canvas.addEventListener("touchstart",onDown,{passive:true}); window.addEventListener("touchmove",onMove,{passive:true}); window.addEventListener("touchend",onUp);
      const clock=new THREE.Clock();
      const tick=()=>{
        raf=requestAnimationFrame(tick); const t=clock.getElapsedTime();
        if(autoRot){ mesh.rotation.y+=0.008; mesh.rotation.x=Math.sin(t*0.3)*0.15; }
        else{ mesh.rotation.x=rotX; mesh.rotation.y=rotY; }
        wire.rotation.copy(mesh.rotation);
        mL.position.x=Math.sin(t*0.5)*4; mL.position.z=Math.cos(t*0.5)*4+3;
        renderer.render(scene,cam);
      }; tick();
      canvas._clean=()=>{ canvas.removeEventListener("mousedown",onDown); window.removeEventListener("mousemove",onMove); window.removeEventListener("mouseup",onUp); canvas.removeEventListener("touchstart",onDown); window.removeEventListener("touchmove",onMove); window.removeEventListener("touchend",onUp); };
    };
    raf=requestAnimationFrame(init);
    return()=>{ cancelAnimationFrame(raf); canvas._clean&&canvas._clean(); renderer&&renderer.dispose(); };
  },[product.id]);
  return(
    <div style={{position:"relative",width:"100%",height:"100%",background:"#050505"}}>
      <canvas ref={ref} style={{width:"100%",height:"100%",display:"block",cursor:"grab"}}/>
      <div style={{position:"absolute",top:10,left:10,opacity:0.2}}><ZHMLogo size={28}/></div>
      <div style={{position:"absolute",bottom:8,left:"50%",transform:"translateX(-50%)",fontFamily:"'Space Mono',monospace",fontSize:8,letterSpacing:2,color:"#333",whiteSpace:"nowrap",pointerEvents:"none"}}>DRAG TO ROTATE</div>
    </div>
  );
}

// ── HERO 3D ───────────────────────────────────────────────────────────────────
function HeroCanvas(){
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current; if(!canvas) return;
    const parent=canvas.parentElement;
    let W=parent.offsetWidth, H=parent.offsetHeight, raf, renderer;
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setSize(W,H); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.5;
    const scene=new THREE.Scene();
    const cam=new THREE.PerspectiveCamera(60,W/H,0.1,100); cam.position.z=6;
    scene.add(new THREE.AmbientLight(0x020202));
    const gL=new THREE.PointLight(0xc8a96e,10,20); gL.position.set(4,3,5); scene.add(gL);
    const pL=new THREE.PointLight(0x201848,6,22); pL.position.set(-6,-3,2); scene.add(pL);
    const tk=new THREE.Mesh(new THREE.TorusKnotGeometry(1.6,0.5,256,64,2,3),new THREE.MeshStandardMaterial({color:0x060606,roughness:0.04,metalness:0.96}));
    tk.position.set(4,0,0); scene.add(tk);
    const tkW=new THREE.Mesh(new THREE.TorusKnotGeometry(1.62,0.51,120,32,2,3),new THREE.MeshBasicMaterial({color:0xc8a96e,wireframe:true,transparent:true,opacity:0.07}));
    scene.add(tkW);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.055,16,100),new THREE.MeshStandardMaterial({color:0xc8a96e,roughness:0.2,metalness:0.9}));
    ring.position.set(6.5,2.5,-0.5); ring.rotation.x=1.1; scene.add(ring);
    const sp=new THREE.Mesh(new THREE.SphereGeometry(0.45,32,32),new THREE.MeshStandardMaterial({color:0x040404,roughness:0.04,metalness:1.0}));
    sp.position.set(1.5,3.5,1); scene.add(sp);
    const oct=new THREE.Mesh(new THREE.OctahedronGeometry(0.65,0),new THREE.MeshStandardMaterial({color:0x070710,roughness:0.3,metalness:0.85}));
    oct.position.set(7,-2.5,0.5); scene.add(oct);
    const pc=450, pp=new Float32Array(pc*3);
    for(let i=0;i<pc;i++){ pp[i*3]=(Math.random()-.2)*30; pp[i*3+1]=(Math.random()-.5)*18; pp[i*3+2]=(Math.random()-.9)*15; }
    const pGeo=new THREE.BufferGeometry(); pGeo.setAttribute("position",new THREE.BufferAttribute(pp,3));
    scene.add(new THREE.Points(pGeo,new THREE.PointsMaterial({color:0xc8a96e,size:0.022,transparent:true,opacity:0.4})));
    let mx=0,my=0;
    const onM=e=>{ mx=e.clientX/innerWidth-.5; my=-(e.clientY/innerHeight-.5); };
    window.addEventListener("mousemove",onM);
    const clock=new THREE.Clock();
    const tick=()=>{
      raf=requestAnimationFrame(tick); const t=clock.getElapsedTime();
      tk.rotation.x+=0.003; tk.rotation.y+=0.007; tk.position.y=Math.sin(t*.45)*.35;
      tkW.rotation.copy(tk.rotation); tkW.position.copy(tk.position);
      ring.rotation.z+=0.005; ring.position.y=2.5+Math.sin(t*.5+1)*.3;
      sp.position.y=3.5+Math.sin(t*.7+2)*.25;
      oct.rotation.x+=0.009; oct.rotation.z+=0.005; oct.position.y=-2.5+Math.sin(t*.6+.5)*.4;
      cam.position.x+=(mx*1.8-cam.position.x)*.025; cam.position.y+=(my*1.2-cam.position.y)*.025;
      cam.lookAt(2.5,0,0); renderer.render(scene,cam);
    }; tick();
    const onR=()=>{ W=parent.offsetWidth; H=parent.offsetHeight; renderer.setSize(W,H); cam.aspect=W/H; cam.updateProjectionMatrix(); };
    window.addEventListener("resize",onR);
    return()=>{ cancelAnimationFrame(raf); window.removeEventListener("mousemove",onM); window.removeEventListener("resize",onR); renderer.dispose(); };
  },[]);
  return <canvas ref={ref} style={{position:"absolute",inset:0,width:"100%",height:"100%"}}/>;
}

// ── CSS ───────────────────────────────────────────────────────────────────────
const css=`
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Bebas+Neue&family=Space+Mono:wght@400;700&family=Inter:wght@300;400;500;600;700&display=swap');
*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter',sans-serif;background:#fafafa;color:#111;-webkit-font-smoothing:antialiased}
::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#c8a96e44;border-radius:2px}
.root{min-height:100vh;display:flex;flex-direction:column}

/* NAV */
.nav{background:#080808;border-bottom:1px solid #181818;position:sticky;top:0;z-index:100}
.nav-inner{max-width:1280px;margin:0 auto;padding:0 28px;height:66px;display:flex;align-items:center;gap:24px}
.logo{display:flex;align-items:center;gap:12px;cursor:pointer;flex-shrink:0}
.logo-word{font-family:'Bebas Neue',sans-serif;font-size:24px;letter-spacing:7px;color:#f0ebe0;line-height:1}
.logo-tag{font-family:'Space Mono',monospace;font-size:7px;letter-spacing:3px;color:#3a3028;text-transform:uppercase;margin-top:1px}
.search-bar{flex:1;max-width:460px;position:relative}
.search-bar input{width:100%;padding:10px 16px 10px 40px;border:1.5px solid #1e1e1e;border-radius:8px;font-size:13px;outline:none;transition:border-color .2s;background:#111;color:#f0ebe0;font-family:'Inter',sans-serif}
.search-bar input::placeholder{color:#3a3028}
.search-bar input:focus{border-color:#c8a96e;background:#0d0d0d}
.s-icon{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#3a3028;font-size:15px;pointer-events:none}
.nav-actions{margin-left:auto;display:flex;align-items:center;gap:8px}
.nav-btn{background:none;border:1px solid #1e1e1e;padding:8px 14px;cursor:pointer;font-size:12px;font-weight:500;color:#5a5040;border-radius:7px;transition:all .2s;display:flex;align-items:center;gap:6px;font-family:'Space Mono',monospace;letter-spacing:1px}
.nav-btn:hover{border-color:#c8a96e;color:#c8a96e}
.cart-btn{background:#c8a96e;color:#080808;border-radius:8px;padding:9px 18px;font-size:12px;font-weight:700;border:none;cursor:pointer;display:flex;align-items:center;gap:8px;transition:opacity .2s;font-family:'Space Mono',monospace;letter-spacing:1px}
.cart-btn:hover{opacity:.85}
.cart-badge{background:#080808;color:#c8a96e;border-radius:99px;font-size:11px;font-weight:700;padding:1px 7px}

/* HERO */
.hero{position:relative;height:72vh;overflow:hidden}
.hero-content{position:absolute;top:50%;left:48px;transform:translateY(-50%);z-index:10;max-width:520px}
.eyebrow{font-family:'Space Mono',monospace;font-size:9px;letter-spacing:6px;color:#c8a96e;margin-bottom:14px;text-transform:uppercase}
.hero-logo-row{display:flex;align-items:center;gap:16px;margin-bottom:10px}
.hero-title{font-family:'Bebas Neue',sans-serif;font-size:clamp(64px,9vw,130px);line-height:.88;letter-spacing:2px;color:#f0ebe0}
.hero-sub{font-family:'Cormorant Garamond',serif;font-size:18px;font-style:italic;color:#5a5040;line-height:1.7;margin-bottom:32px}
.hero-btns{display:flex;gap:14px;align-items:center}
.btn-gold{font-family:'Space Mono',monospace;font-size:9px;letter-spacing:4px;text-transform:uppercase;background:transparent;border:1.5px solid #c8a96e;color:#c8a96e;padding:13px 32px;cursor:pointer;position:relative;overflow:hidden;transition:color .35s}
.btn-gold::after{content:'';position:absolute;inset:0;background:#c8a96e;transform:scaleX(0);transform-origin:left;transition:transform .35s cubic-bezier(.23,1,.32,1)}
.btn-gold:hover::after{transform:scaleX(1)}
.btn-gold:hover{color:#080808}
.btn-gold span{position:relative;z-index:1}
.hero-stats{display:flex;gap:32px;margin-top:32px;padding-top:24px;border-top:1px solid #181818}
.stat-n{font-family:'Bebas Neue',sans-serif;font-size:26px;color:#c8a96e;letter-spacing:1px}
.stat-l{font-family:'Space Mono',monospace;font-size:8px;letter-spacing:2px;color:#3a3028;text-transform:uppercase;margin-top:1px}

/* MARQUEE */
.mq-bar{background:#080808;border-top:1px solid #141414;border-bottom:1px solid #141414;padding:13px 0;overflow:hidden}
.mq-track{display:inline-flex;animation:mq 28s linear infinite;white-space:nowrap}
.mq-item{font-family:'Bebas Neue',sans-serif;font-size:11px;letter-spacing:5px;color:#1e1e1e;padding:0 24px}
.mq-sep{color:#c8a96e}
@keyframes mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}

/* MAIN */
.main{max-width:1280px;margin:0 auto;padding:36px 24px;display:flex;gap:28px;flex:1}

/* SIDEBAR */
.sidebar{width:210px;flex-shrink:0}
.sidebar-section{margin-bottom:28px}
.sb-title{font-family:'Space Mono',monospace;font-size:9px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#9ca3af;margin-bottom:12px}
.filter-btn{display:block;width:100%;text-align:left;background:none;border:none;padding:8px 10px;border-radius:6px;font-size:13px;font-weight:500;color:#6b7280;cursor:pointer;transition:all .15s;font-family:'Inter',sans-serif}
.filter-btn:hover{background:#f3f4f6;color:#111}
.filter-btn.active{background:#111;color:#c8a96e;font-weight:600}
.price-inputs{display:flex;gap:8px;align-items:center}
.price-input{width:80px;padding:8px 10px;border:1.5px solid #e5e7eb;border-radius:6px;font-size:12px;outline:none;font-family:'Inter',sans-serif}
.price-input:focus{border-color:#c8a96e}
.rating-filter{display:flex;flex-direction:column;gap:6px}
.rating-opt{display:flex;align-items:center;gap:8px;cursor:pointer;padding:4px 0;font-size:12px;color:#6b7280}
.rating-opt input{accent-color:#c8a96e}
.r-stars{color:#f59e0b}

/* CONTENT */
.content{flex:1;min-width:0}
.toolbar{display:flex;align-items:center;gap:12px;margin-bottom:20px}
.result-count{font-size:13px;color:#6b7280;flex:1}
.result-count strong{color:#111}
.sort-select{padding:9px 32px 9px 12px;border:1.5px solid #e5e7eb;border-radius:8px;font-size:12px;font-weight:500;outline:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%239ca3af' d='M6 8L1 3h10z'/%3E%3C/svg%3E") no-repeat right 10px center;appearance:none;cursor:pointer;color:#374151;font-family:'Inter',sans-serif}
.view-toggle{display:flex;border:1.5px solid #e5e7eb;border-radius:8px;overflow:hidden}
.view-btn{background:none;border:none;padding:7px 11px;cursor:pointer;font-size:14px;color:#9ca3af;transition:all .15s}
.view-btn.active{background:#111;color:#c8a96e}

/* GRID */
.products-grid{display:grid;gap:16px;grid-template-columns:repeat(3,1fr)}
.products-grid.list-view{grid-template-columns:1fr}

/* CARD */
.card{background:#fff;border:1px solid #f0f0f0;border-radius:12px;overflow:hidden;cursor:pointer;transition:all .25s;position:relative}
.card:hover{box-shadow:0 12px 32px rgba(200,169,110,.12);transform:translateY(-3px);border-color:#c8a96e44}
.card-canvas{height:200px;background:#050505;position:relative}
.card-badge{position:absolute;top:10px;left:10px;z-index:5;font-family:'Space Mono',monospace;font-size:9px;font-weight:700;padding:3px 9px;border-radius:99px;letter-spacing:.3px}
.badge-Bestseller{background:#fef3c7;color:#92400e}
.badge-Sale{background:#fee2e2;color:#991b1b}
.badge-New{background:#d1fae5;color:#065f46}
.badge-Premium{background:#ede9fe;color:#5b21b6}
.badge-Low.Stock{background:#fff3cd;color:#856404}
.wishlist-btn{position:absolute;top:10px;right:10px;z-index:5;background:#111;border:1.5px solid #222;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:13px;transition:all .15s}
.wishlist-btn:hover,.wishlist-btn.active{border-color:#c8a96e}
.card-body{padding:14px}
.card-subcat{font-family:'Space Mono',monospace;font-size:9px;color:#9ca3af;letter-spacing:.4px;text-transform:uppercase;margin-bottom:4px}
.card-name{font-size:15px;font-weight:600;color:#111;margin-bottom:6px;line-height:1.3}
.card-rating{display:flex;align-items:center;gap:6px;margin-bottom:8px}
.stars{color:#f59e0b;font-size:12px;letter-spacing:-1px}
.rating-n{font-size:11px;color:#9ca3af}
.card-colors{display:flex;gap:5px;margin-bottom:10px}
.color-dot{width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px #e5e7eb;cursor:pointer}
.card-footer{display:flex;align-items:center;justify-content:space-between;gap:8px}
.price-row{display:flex;align-items:baseline;gap:6px}
.price{font-size:18px;font-weight:700;color:#111}
.price-orig{font-size:12px;color:#9ca3af;text-decoration:line-through}
.price-disc{font-size:10px;font-weight:700;color:#059669;background:#d1fae5;padding:2px 5px;border-radius:4px}
.add-btn{font-family:'Space Mono',monospace;font-size:9px;letter-spacing:2px;background:#111;color:#c8a96e;border:none;padding:9px 14px;border-radius:7px;cursor:pointer;transition:all .2s;white-space:nowrap}
.add-btn:hover{background:#c8a96e;color:#080808}

/* LIST */
.list-view .card{display:flex;align-items:stretch}
.list-view .card-canvas{width:160px;height:auto;flex-shrink:0}
.list-view .card-body{flex:1;display:flex;flex-direction:column;justify-content:space-between}

/* MODAL */
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(8px)}
.modal{background:#0a0a0a;border:1px solid #1e1e1e;border-radius:16px;width:100%;max-width:880px;max-height:90vh;overflow:hidden;display:grid;grid-template-columns:1fr 1fr}
.modal-viewer{position:relative;aspect-ratio:1;background:#050505}
.modal-body{padding:36px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;background:#0a0a0a}
.m-close{position:relative;margin-left:auto;flex-shrink:0;background:transparent;border:1px solid #222;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;color:#5a5040;transition:all .2s}
.m-close:hover{border-color:#c8a96e;color:#c8a96e}
.m-cat{font-family:'Space Mono',monospace;font-size:9px;letter-spacing:4px;color:#c8a96e;text-transform:uppercase}
.m-name{font-family:'Bebas Neue',sans-serif;font-size:36px;letter-spacing:2px;color:#f0ebe0;line-height:1.1}
.m-rating-row{display:flex;align-items:center;gap:8px}
.m-price-row{display:flex;align-items:baseline;gap:10px}
.m-price{font-size:28px;font-weight:700;color:#c8a96e;font-family:'Bebas Neue',sans-serif;letter-spacing:1px}
.m-desc{font-size:13px;color:#4a4038;line-height:1.8;font-style:italic;font-family:'Cormorant Garamond',serif}
.m-label{font-family:'Space Mono',monospace;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#3a3028;margin-bottom:8px}
.m-colors{display:flex;gap:8px}
.m-color{width:26px;height:26px;border-radius:50%;cursor:pointer;border:3px solid transparent;transition:all .15s;box-shadow:0 0 0 1.5px #222}
.m-color.active{box-shadow:0 0 0 2.5px #c8a96e}
.m-sizes{display:flex;gap:8px;flex-wrap:wrap}
.sz{padding:7px 14px;border:1.5px solid #1e1e1e;border-radius:7px;font-family:'Space Mono',monospace;font-size:10px;font-weight:500;cursor:pointer;transition:all .15s;background:transparent;color:#5a5040}
.sz:hover{border-color:#c8a96e;color:#c8a96e}
.sz.active{border-color:#c8a96e;background:#c8a96e;color:#080808}
.m-stock{font-family:'Space Mono',monospace;font-size:10px;color:#059669;letter-spacing:1px}
.m-stock.low{color:#d97706}
.qty-row{display:flex;align-items:center;gap:12px}
.qty-btn{width:36px;height:36px;border:1.5px solid #222;background:transparent;border-radius:7px;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#c8a96e;transition:all .15s}
.qty-btn:hover{border-color:#c8a96e}
.qty-n{font-family:'Bebas Neue',sans-serif;font-size:20px;color:#f0ebe0;min-width:24px;text-align:center}
.m-add{font-family:'Space Mono',monospace;font-size:9px;letter-spacing:3px;background:#c8a96e;color:#080808;border:none;padding:14px 24px;border-radius:9px;cursor:pointer;flex:1;transition:opacity .2s;text-transform:uppercase}
.m-add:hover{opacity:.85}
.m-wish{background:transparent;border:1.5px solid #1e1e1e;width:48px;height:48px;border-radius:9px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:18px;transition:all .15s}
.m-wish:hover{border-color:#c8a96e}
.tags-row{display:flex;gap:6px;flex-wrap:wrap}
.tag{font-family:'Space Mono',monospace;font-size:9px;background:#111;color:#3a3028;padding:4px 9px;border-radius:4px;border:1px solid #1e1e1e}

/* CART PANEL */
.cart-panel{position:fixed;right:0;top:0;bottom:0;width:380px;background:#0a0a0a;border-left:1px solid #1e1e1e;z-index:300;display:flex;flex-direction:column;transform:translateX(100%);transition:transform .3s cubic-bezier(.23,1,.32,1)}
.cart-panel.open{transform:translateX(0)}
.cart-header{padding:20px 24px;border-bottom:1px solid #141414;display:flex;align-items:center;justify-content:space-between}
.cart-title{font-family:'Bebas Neue',sans-serif;font-size:22px;letter-spacing:3px;color:#f0ebe0}
.cart-x{background:none;border:none;font-size:20px;cursor:pointer;color:#3a3028;transition:color .2s}
.cart-x:hover{color:#c8a96e}
.cart-items{flex:1;overflow-y:auto;padding:16px 24px;display:flex;flex-direction:column;gap:16px}
.cart-item{display:flex;gap:12px;align-items:center;padding-bottom:16px;border-bottom:1px solid #111}
.ci-img{width:56px;height:56px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:22px;background:#111;flex-shrink:0;border:1px solid #1e1e1e}
.ci-name{font-size:13px;font-weight:600;color:#f0ebe0;margin-bottom:2px}
.ci-meta{font-family:'Space Mono',monospace;font-size:9px;color:#3a3028;letter-spacing:1px}
.ci-price{font-family:'Bebas Neue',sans-serif;font-size:17px;color:#c8a96e;letter-spacing:1px;margin-top:2px}
.ci-remove{background:none;border:none;color:#222;cursor:pointer;font-size:16px;padding:4px;transition:color .15s;margin-left:auto}
.ci-remove:hover{color:#ef4444}
.cart-footer{padding:20px 24px;border-top:1px solid #141414}
.cart-row{display:flex;justify-content:space-between;font-size:13px;color:#3a3028;margin-bottom:6px;font-family:'Space Mono',monospace}
.cart-total-row{display:flex;justify-content:space-between;margin-bottom:20px;font-family:'Bebas Neue',sans-serif;font-size:22px;letter-spacing:2px;color:#f0ebe0}
.cart-total-row span:last-child{color:#c8a96e}
.checkout-btn{font-family:'Space Mono',monospace;font-size:10px;letter-spacing:4px;width:100%;background:#c8a96e;color:#080808;border:none;padding:15px;border-radius:9px;cursor:pointer;transition:opacity .2s;text-transform:uppercase}
.checkout-btn:hover{opacity:.85}
.empty-cart{padding:48px 24px;text-align:center;color:#3a3028;font-size:13px;font-family:'Space Mono',monospace;letter-spacing:1px}

/* TOAST */
.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0a0a0a;border:1px solid #c8a96e;color:#c8a96e;padding:10px 20px;border-radius:8px;font-family:'Space Mono',monospace;font-size:9px;letter-spacing:3px;z-index:400;animation:tIn .3s ease;white-space:nowrap;display:flex;align-items:center;gap:10px;text-transform:uppercase}
@keyframes tIn{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}

/* FOOTER */
.footer{background:#080808;border-top:1px solid #141414;padding:48px 24px 24px}
.footer-inner{max-width:1280px;margin:0 auto;display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:32px;margin-bottom:36px}
.footer-brand{font-family:'Bebas Neue',sans-serif;font-size:36px;letter-spacing:6px;color:#c8a96e;margin-bottom:6px}
.footer-desc{font-family:'Cormorant Garamond',serif;font-size:14px;font-style:italic;color:#2a2018;line-height:1.7}
.f-title{font-family:'Space Mono',monospace;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:#c8a96e;margin-bottom:14px}
.f-links{list-style:none;display:flex;flex-direction:column;gap:9px}
.f-links li{font-size:13px;color:#2a2018;cursor:pointer;transition:color .15s}
.f-links li:hover{color:#5a5040}
.footer-bottom{max-width:1280px;margin:0 auto;padding-top:20px;border-top:1px solid #111;display:flex;justify-content:space-between;align-items:center}
.f-copy{font-family:'Space Mono',monospace;font-size:8px;letter-spacing:2px;color:#1a1a1a}
.f-bottom-logo{display:flex;align-items:center;gap:10px}
.f-bottom-logo span{font-family:'Space Mono',monospace;font-size:8px;letter-spacing:2px;color:#1a1a1a}

@keyframes zhmSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
`;

const star=n=>"★".repeat(Math.floor(n))+(n%1>=.5?"½":"")+"☆".repeat(5-Math.ceil(n));
const disc=p=>p.originalPrice?Math.round((1-p.price/p.originalPrice)*100):null;
const fmt=n=>`${n.toLocaleString("en-PK")} PKR`;

export default function App(){
  const [search,setSearch]=useState("");
  const [cat,setCat]=useState("All");
  const [sort,setSort]=useState("Featured");
  const [minP,setMinP]=useState(""); const [maxP,setMaxP]=useState("");
  const [minRating,setMinRating]=useState(0);
  const [view,setView]=useState("grid");
  const [modal,setModal]=useState(null);
  const [selColor,setSelColor]=useState(0);
  const [selSize,setSelSize]=useState(null);
  const [qty,setQty]=useState(1);
  const [cart,setCart]=useState([]);
  const [cartOpen,setCartOpen]=useState(false);
  const [wishlist,setWishlist]=useState([]);
  const [toast,setToast]=useState(null);

  const showToast=msg=>{ setToast(msg); setTimeout(()=>setToast(null),2200); };

  const filtered=useMemo(()=>{
    let p=[...PRODUCTS];
    if(search) p=p.filter(x=>x.name.toLowerCase().includes(search.toLowerCase())||x.tags.some(t=>t.includes(search.toLowerCase())));
    if(cat!=="All") p=p.filter(x=>x.category===cat);
    if(minP) p=p.filter(x=>x.price>=Number(minP));
    if(maxP) p=p.filter(x=>x.price<=Number(maxP));
    if(minRating>0) p=p.filter(x=>x.rating>=minRating);
    if(sort==="Price: Low to High") p.sort((a,b)=>a.price-b.price);
    else if(sort==="Price: High to Low") p.sort((a,b)=>b.price-a.price);
    else if(sort==="Highest Rated") p.sort((a,b)=>b.rating-a.rating);
    else if(sort==="Most Reviews") p.sort((a,b)=>b.reviews-a.reviews);
    return p;
  },[search,cat,sort,minP,maxP,minRating]);

  const addToCart=(p,size,color,q=1)=>{
    const key=`${p.id}-${size}-${color}`;
    setCart(c=>{ const ex=c.find(x=>x.key===key); return ex?c.map(x=>x.key===key?{...x,qty:x.qty+q}:x):[...c,{...p,key,size:size||"OS",colorIdx:color,qty:q}]; });
    showToast(`${p.name} added to cart`); setModal(null);
  };

  const cartTotal=cart.reduce((s,x)=>s+x.price*x.qty,0);
  const cartCount=cart.reduce((s,x)=>s+x.qty,0);

  const openModal=p=>{ setModal(p); setSelColor(0); setSelSize(p.sizes[0]||null); setQty(1); };

  return(
    <div className="root">
      <style>{css}</style>

      {/* NAV */}
      <nav className="nav">
        <div className="nav-inner">
          <div className="logo">
            <ZHMLogo size={38}/>
            <div><div className="logo-word">ZAIHAM</div><div className="logo-tag">Premium Store</div></div>
          </div>
          <div className="search-bar">
            <span className="s-icon">🔍</span>
            <input placeholder="Search products..." value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <div className="nav-actions">
            <button className="nav-btn">🤍 ({wishlist.length})</button>
            <button className="cart-btn" onClick={()=>setCartOpen(true)}>
              🛒 CART <span className="cart-badge">{cartCount}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <div className="hero">
        <HeroCanvas/>
        <div className="hero-content">
          <p className="eyebrow">SS 2025 — New Collection</p>
          <div className="hero-logo-row"><ZHMLogo size={50}/></div>
          <h1 className="hero-title">ZAIHAM<br/><span style={{color:"transparent",WebkitTextStroke:"1.5px #c8a96e"}}>STORE</span></h1>
          <p className="hero-sub">Premium products. Luxury experience.<br/>Free shipping on orders over $50.</p>
          <div className="hero-btns">
            <button className="btn-gold" onClick={()=>document.querySelector('.main').scrollIntoView({behavior:'smooth'})}><span>SHOP NOW →</span></button>
          </div>
          <div className="hero-stats">
            <div><div className="stat-n">50K+</div><div className="stat-l">Customers</div></div>
            <div><div className="stat-n">200+</div><div className="stat-l">Products</div></div>
            <div><div className="stat-n">4.8★</div><div className="stat-l">Avg Rating</div></div>
          </div>
        </div>
      </div>

      {/* MARQUEE */}
      <div className="mq-bar">
        <div className="mq-track">
          {[...MARQUEE,...MARQUEE].map((t,i)=><span key={i} className="mq-item">{t} <span className="mq-sep">✦</span></span>)}
        </div>
      </div>

      {/* MAIN */}
      <div className="main">
        {/* SIDEBAR */}
        <aside className="sidebar">
          <div className="sidebar-section">
            <div className="sb-title">Categories</div>
            {CATS.map(c=><button key={c} className={`filter-btn${cat===c?" active":""}`} onClick={()=>setCat(c)}>{c}</button>)}
          </div>
          <div className="sidebar-section">
            <div className="sb-title">Price Range</div>
            <div className="price-inputs">
              <input className="price-input" placeholder="Min" value={minP} onChange={e=>setMinP(e.target.value)} type="number"/>
              <span style={{color:"#9ca3af",fontSize:13}}>–</span>
              <input className="price-input" placeholder="Max" value={maxP} onChange={e=>setMaxP(e.target.value)} type="number"/>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sb-title">Min Rating</div>
            <div className="rating-filter">
              {[4,3,2,0].map(r=>(
                <label key={r} className="rating-opt">
                  <input type="radio" name="rating" checked={minRating===r} onChange={()=>setMinRating(r)}/>
                  <span className="r-stars">{r>0?`${"★".repeat(r)}${"☆".repeat(5-r)} & up`:"All Ratings"}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sb-title">Availability</div>
            <button className="filter-btn">In Stock Only</button>
            <button className="filter-btn">On Sale</button>
            <button className="filter-btn">New Arrivals</button>
          </div>
        </aside>

        {/* PRODUCTS */}
        <div className="content">
          <div className="toolbar">
            <div className="result-count"><strong>{filtered.length}</strong> products found</div>
            <select className="sort-select" value={sort} onChange={e=>setSort(e.target.value)}>
              {SORTS.map(s=><option key={s}>{s}</option>)}
            </select>
            <div className="view-toggle">
              <button className={`view-btn${view==="grid"?" active":""}`} onClick={()=>setView("grid")}>⊞</button>
              <button className={`view-btn${view==="list"?" active":""}`} onClick={()=>setView("list")}>☰</button>
            </div>
          </div>

          <div className={`products-grid${view==="list"?" list-view":""}`}>
            {filtered.map(p=>{
              const d=disc(p); const inW=wishlist.includes(p.id);
              return(
                <div key={p.id} className="card" onClick={()=>openModal(p)}>
                  <div className="card-canvas">
                    <ThreeCard product={p}/>
                    {p.badge&&<span className={`card-badge badge-${p.badge.replace(" ",".")}`}>{p.badge}</span>}
                    <button className={`wishlist-btn${inW?" active":""}`} onClick={e=>{e.stopPropagation();setWishlist(w=>inW?w.filter(x=>x!==p.id):[...w,p.id]);showToast(inW?"Removed from wishlist":"Added to wishlist");}}>
                      {inW?"💛":"🤍"}
                    </button>
                  </div>
                  <div className="card-body">
                    <div className="card-subcat">{p.subcat}</div>
                    <div className="card-name">{p.name}</div>
                    <div className="card-rating">
                      <span className="stars">{star(p.rating)}</span>
                      <span className="rating-n">{p.rating} ({p.reviews})</span>
                    </div>
                    <div className="card-colors">{p.colors.map((c,i)=><div key={i} className="color-dot" style={{background:c}}/>)}</div>
                    <div className="card-footer">
                      <div className="price-row">
                        <span className="price">{fmt(p.price)}</span>
                        {p.originalPrice&&<span className="price-orig">{fmt(p.originalPrice)}</span>}
                        {d&&<span className="price-disc">-{d}%</span>}
                      </div>
                      <button className="add-btn" onClick={e=>{e.stopPropagation();addToCart(p,p.sizes[0]||"OS",0,1);}}>+ ADD</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {filtered.length===0&&(
            <div style={{textAlign:"center",padding:"80px 20px",color:"#3a3028",fontFamily:"'Space Mono',monospace",fontSize:12,letterSpacing:2}}>
              <div style={{fontSize:40,marginBottom:16}}>◎</div>
              NO PRODUCTS FOUND
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {modal&&(
        <div className="overlay" onClick={()=>setModal(null)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-viewer"><ThreeModal product={modal}/></div>
            <div className="modal-body">
              <div style={{display:"flex",justifyContent:"flex-end"}}><button className="m-close" onClick={()=>setModal(null)}>✕</button></div>
              <div className="m-cat">{modal.category} › {modal.subcat}</div>
              <div className="m-name">{modal.name}</div>
              <div className="m-rating-row">
                <span className="stars" style={{fontSize:13}}>{star(modal.rating)}</span>
                <span style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#3a3028"}}>{modal.rating} · {modal.reviews} reviews</span>
              </div>
              <div className="m-price-row">
                <span className="m-price">{fmt(modal.price)}</span>
                {modal.originalPrice&&<><span className="price-orig" style={{fontSize:15}}>{fmt(modal.originalPrice)}</span><span className="price-disc">-{disc(modal)}%</span></>}
              </div>
              <div className="m-desc">{modal.desc}</div>
              {modal.colors.length>0&&<div>
                <div className="m-label">Color</div>
                <div className="m-colors">{modal.colors.map((c,i)=><div key={i} className={`m-color${selColor===i?" active":""}`} style={{background:c}} onClick={()=>setSelColor(i)}/>)}</div>
              </div>}
              {modal.sizes.length>0&&<div>
                <div className="m-label">Size</div>
                <div className="m-sizes">{modal.sizes.map(s=><button key={s} className={`sz${selSize===s?" active":""}`} onClick={()=>setSelSize(s)}>{s}</button>)}</div>
              </div>}
              <div className={`m-stock${modal.stock<20?" low":""}`}>
                {modal.stock<20?`⚠ Only ${modal.stock} left`:`✓ In stock (${modal.stock} available)`}
              </div>
              <div>
                <div className="m-label">Quantity</div>
                <div className="qty-row">
                  <button className="qty-btn" onClick={()=>setQty(q=>Math.max(1,q-1))}>−</button>
                  <span className="qty-n">{qty}</span>
                  <button className="qty-btn" onClick={()=>setQty(q=>Math.min(modal.stock,q+1))}>+</button>
                </div>
              </div>
              <div style={{display:"flex",gap:10}}>
                <button className="m-add" onClick={()=>addToCart(modal,selSize,selColor,qty)}>ADD TO CART — {fmt(modal.price*qty)}</button>
                <button className="m-wish" onClick={()=>{setWishlist(w=>w.includes(modal.id)?w.filter(x=>x!==modal.id):[...w,modal.id]);showToast("Wishlist updated");}}>
                  {wishlist.includes(modal.id)?"💛":"🤍"}
                </button>
              </div>
              <div className="tags-row">{modal.tags.map(t=><span key={t} className="tag">#{t}</span>)}</div>
            </div>
          </div>
        </div>
      )}

      {/* CART */}
      <div className={`cart-panel${cartOpen?" open":""}`}>
        <div className="cart-header">
          <div className="cart-title">YOUR CART ({cartCount})</div>
          <button className="cart-x" onClick={()=>setCartOpen(false)}>✕</button>
        </div>
        {cart.length===0
          ?<div className="empty-cart"><div style={{fontSize:36,marginBottom:12}}>◎</div>YOUR CART IS EMPTY</div>
          :<div className="cart-items">
            {cart.map(item=>(
              <div key={item.key} className="cart-item">
                <div className="ci-img">{EMOJIS[item.id]}</div>
                <div style={{flex:1}}>
                  <div className="ci-name">{item.name}</div>
                  <div className="ci-meta">{item.size!=="OS"&&`SIZE: ${item.size} · `}QTY: {item.qty}</div>
                  <div className="ci-price">{fmt(item.price*item.qty)}</div>
                </div>
                <button className="ci-remove" onClick={()=>setCart(c=>c.filter(x=>x.key!==item.key))}>🗑</button>
              </div>
            ))}
          </div>
        }
        <div className="cart-footer">
          <div className="cart-row"><span>Subtotal</span><span>{fmt(cartTotal)}</span></div>
          <div className="cart-row"><span>Shipping</span><span style={{color:"#c8a96e"}}>{cartTotal>=5000?"FREE":"Rs. 200"}</span></div>
          <div className="cart-total-row"><span>Total</span><span>{fmt(cartTotal+(cartTotal>=5000?0:200))}</span></div>
          <button className="checkout-btn" onClick={()=>showToast("Checkout coming soon!")}>PROCEED TO CHECKOUT →</button>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-inner">
          <div>
            <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:8}}><ZHMLogo size={44}/><div className="footer-brand">ZAIHAM</div></div>
            <div className="footer-desc">Premium products. Luxury experience. Quality you can trust.</div>
          </div>
          {[["Shop",["New Arrivals","Best Sellers","Sale","Gift Cards"]],["Support",["Help Center","Returns","Shipping","Track Order"]],["Company",["About Us","Blog","Careers","Contact"]]].map(([t,ls])=>(
            <div key={t}>
              <div className="f-title">{t}</div>
              <ul className="f-links">{ls.map(l=><li key={l}>{l}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span className="f-copy">© 2025 ZAIHAM · ALL RIGHTS RESERVED · ZAIHAM.XYZ</span>
          <div className="f-bottom-logo"><ZHMLogo size={18}/><span>ZHM · PREMIUM STORE</span></div>
        </div>
      </footer>

      {toast&&<div className="toast">✦ {toast}</div>}
    </div>
  );
}
