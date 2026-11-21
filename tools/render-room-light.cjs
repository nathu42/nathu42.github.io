const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const [base, out] = process.argv.slice(2);
if (!base || !out) {
  console.error('Usage: node tools/render-room-light.cjs <extracted-layer-directory> <output-directory>');
  process.exit(1);
}
const mapping = {
  room: 1, window: 4, board: 5, paper: 6, photo1: 7, photo2: 8, photo3: 9,
  tower: 10, door: 11, bed: 12, wallink: 13, desk: 15, deskbit: 16, switch: 17,
  whey: 18, keys: 19, mouse: 20, lamp: 21, headphones: 22, dish: 23,
  monitors: 25, superman: 26, backpack: 44, boxclosed: 46, boxopen: 47,
  slipperA: 48, slipperB: 49, basket: 50
};
const dynamic = new Set(['desk','lamp','headphones','whey','superman','dish','keys','monitors']);
const cutGreen = new Set(['window','photo1','photo2','photo3']);
const shadowStrength = {
  window:.32,board:.38,paper:.3,photo1:.28,photo2:.28,photo3:.28,tower:.37,
  door:.42,bed:.40,desk:.40,switch:.36,whey:.37,keys:.55,mouse:.54,lamp:.44,
  headphones:.34,dish:.52,monitors:.38,backpack:.45,boxclosed:.51,boxopen:.51,
  slipperA:.54,slipperB:.54,basket:.5
};
const nearProps = new Set(['keys','mouse','dish','monitors','lamp','headphones','whey','superman']);
const toLinear = Array.from({length:256},(_,i)=>{
  const c = i/255;
  return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
});
const toByte = new Uint8Array(4097);
for(let i=0;i<=4096;i++){
  const n=i/4096;
  toByte[i]=Math.round((n <= .0031308 ? n*12.92 : 1.055*n**(1/2.4)-.055)*255);
}
const byte = n => toByte[Math.min(Math.max(Math.round(n*4096),0),4096)];
const ellipse = (x,y,cx,cy,rx,ry) => Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
const clamp = (n, lo, hi) => Math.min(hi,Math.max(lo,n));

function shade(slug,x,y,on) {
  const window = ellipse(x,y,1810,625,1750,1120);
  const rightWall = ellipse(x,y,3750,710,1400,1020);
  const bounce = ellipse(x,y,2590,1360,1120,680);
  let r = .072 + .053*window + .026*rightWall + .015*bounce;
  let g = .090 + .068*window + .035*rightWall + .022*bounce;
  let b = .136 + .115*window + .057*rightWall + .037*bounce;
  let ambient = .0;
  let cool = 0;
  let warm = 0;
  if(slug==='room') {
    if(y>1860) {
      const floor = ellipse(x,y,2400,1915,1570,460);
      r *= .71 + .22*floor; g *= .77 + .23*floor; b *= .83 + .26*floor;
    }
    const windowWash=ellipse(x,y,1950,910,560,440);
    r+=.012*windowWash; g+=.023*windowWash; b+=.051*windowWash;
  }
  if(slug==='desk'||slug.startsWith('midi-')||nearProps.has(slug)) {
    ambient = .037;
    cool = .19*ellipse(x,y,2690,1210,570,250);
    warm = .44*ellipse(x,y,2050,1312,430,182);
  }
  if(slug==='desk') {
    const under = clamp((y-1452)/365,0,1);
    ambient -= .068*under;
    warm = .59*ellipse(x,y,2050,1312,435,151) + .10*ellipse(x,y,1960,1230,280,97);
  }
  if(slug==='lamp') {
    warm = .11*ellipse(x,y,1960,850,260,660);
    const bulb = ellipse(x,y,2011,360,55,67);
    warm += .86*bulb;
    if(!on){r+=.095*bulb;g+=.070*bulb;b+=.041*bulb;}
  }
  if(slug==='headphones') {
    warm = .24*ellipse(x,y,1988,491,165,220);
  }
  if(slug==='monitors') {
    warm = .14*ellipse(x,y,1995,786,160,335);
    cool = .077*ellipse(x,y,2650,902,620,430);
  }
  if(slug==='whey') warm = .19*ellipse(x,y,2070,1510,270,260);
  if(slug==='superman') {
    // Broad cool bounce for legibility, and a warm left key that falls off
    // across his face and chest. The feet stay in the desk's contact shadow.
    ambient = .115;
    const chest = ellipse(x,y,2189,1111,136,144);
    const rim = ellipse(x,y,2338,1110,82,169);
    cool = .06*chest + .16*rim;
    warm = .33*ellipse(x,y,2150,1067,176,190) + .05*chest;
  }
  return [
    r + ambient + .43*cool + (on ? warm : 0),
    g + ambient + .67*cool + (on ? .66*warm : 0),
    b + ambient + cool + (on ? .29*warm : 0)
  ];
}

function chroma(slug,r,g,b) {
  if(cutGreen.has(slug)) return clamp((g-Math.max(r,b)-16)/32,0,1);
  if(slug==='monitors') return clamp((b-Math.max(r,g)-25)/46,0,1);
  return 0;
}

async function layer(id, spec, on, filename, rawLayers) {
  const {slug,x,y,w,h}=spec;
  const asset = sharp(path.join(base, id+'.png')).ensureAlpha();
  const {data, info} = await asset.raw().toBuffer({resolveWithObject:true});
  const [left,top]=rawLayers[id].box;
  const scale = slug==='room' ? .56 : slug==='door' || slug==='bed' || slug.startsWith('box') ? .81 : 1;
  const backing=Buffer.alloc(w*h*4);
  const alphaShadow=Buffer.alloc(w*h);
  const strength=shadowStrength[slug]||0;
  const ox=slug==='keys'||slug==='mouse' ? 6 : 12;
  const oy=ox===6 ? 9 : 16;
  const bx=left-x, by=top-y;
  for(let j=0;j<info.height;j++) for(let i=0;i<info.width;i++) {
    const xx=i+bx, yy=j+by;
    if(xx<0||yy<0||xx>=w||yy>=h)continue;
    const src=(j*info.width+i)*4;
    const a=data[src+3];
    if(!a)continue;
    const matte=chroma(slug,data[src],data[src+1],data[src+2]);
    const idx=(yy*w+xx)*4;
    backing[idx+3]=Math.round(a*(1-matte));
    if (xx+ox<w&&yy+oy<h) alphaShadow[(yy+oy)*w+xx+ox] = backing[idx+3];
    if(!backing[idx+3])continue;
    const light=shade(slug,x+xx,y+yy,on);
    const lin=[toLinear[data[src]],toLinear[data[src+1]],toLinear[data[src+2]]];
    const luma=.2126*lin[0]+.7152*lin[1]+.0722*lin[2];
    const sat=slug==='superman'?.75:slug==='board'?.64:slug==='room'?.41:.86;
    for(let c=0;c<3;c++)backing[idx+c]=byte((luma+(lin[c]-luma)*sat)*light[c]);
    // Keep the bulb small and incandescent. This is emission from the bulb,
    // not a uniform exposure lift on the entire lamp sprite.
    if(slug==='lamp'&&on) {
      const glow=.28*ellipse(x+xx,y+yy,2015,360,39,51);
      backing[idx]=Math.round(backing[idx]*(1-glow)+255*glow);
      backing[idx+1]=Math.round(backing[idx+1]*(1-glow)+205*glow);
      backing[idx+2]=Math.round(backing[idx+2]*(1-glow)+124*glow);
    }
  }
  // Add the shadows to each illustration at export time, so mobile only
  // composites small transparent textures during panning.
  if(strength) {
    const spread=slug==='keys'||slug==='mouse'||slug==='dish'?6:slug==='door'?11:16;
    const blur=await sharp(alphaShadow,{raw:{width:w,height:h,channels:1}})
      .blur(spread).extractChannel(0).raw().toBuffer();
    const under=Buffer.alloc(backing.length);
    for(let i=0;i<blur.length;i++){const j=i*4;under[j]=8;under[j+1]=12;under[j+2]=23;under[j+3]=Math.round(blur[i]*strength);}
    const merged=await sharp(under,{raw:{width:w,height:h,channels:4}}).composite([{input:backing,raw:{width:w,height:h,channels:4}}]).raw().toBuffer();
    await sharp(merged,{raw:{width:w,height:h,channels:4}}).resize(Math.round(w*scale)).webp({quality:91}).toFile(path.join(out,filename));
  } else {
    await sharp(backing,{raw:{width:w,height:h,channels:4}}).resize(Math.round(w*scale)).webp({quality:91}).toFile(path.join(out,filename));
  }
}
async function wallArt(art) {
  const source = path.join(root, 'img/room2/art', art.image || art.slug + '.webp');
  const { data, info } = await sharp(source).resize({ height: 560, withoutEnlargement: true })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const light = art.size === 'sm' ? [.41,.45,.54] : [.66,.69,.76];
  for (let i = 0; i < data.length; i += 4) {
    const saturation = art.size === 'sm' ? .70 : .91;
    const r = toLinear[data[i]], g = toLinear[data[i+1]], b = toLinear[data[i+2]];
    const value = r*.2126 + g*.7152 + b*.0722;
    for (let c = 0; c < 3; c++) {
      const original = toLinear[data[i+c]];
      data[i+c] = byte((value + (original - value) * saturation) * light[c]);
    }
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .webp({ quality: 88 }).toFile(path.join(out, 'art', 'wall', art.slug + '.webp'));
}

(async()=>{
 const raw=JSON.parse(await fs.readFile(path.join(base,'layers.json'),'utf8'));
 const rawLayers=Object.fromEntries(raw.map(l=>[l.id,l]));
 const man=JSON.parse(await fs.readFile(path.join(root,'img/room2/room.json'),'utf8'));
 await fs.mkdir(path.join(out,'art','wall'),{recursive:true});
 const layers=man.layers.filter(spec=>mapping[spec.slug]!=null);
 for(const spec of layers) {
  const {slug}=spec;
  await layer(mapping[slug],spec,true,slug+'.webp',rawLayers);
  if(dynamic.has(slug)) await layer(mapping[slug],spec,false,slug+'-off.webp',rawLayers);
  console.log(slug);
 }
 for(const l of raw.filter(l=>l.id>=28&&l.id<=43)){
  const slug='midi-'+(l.id===28?'default':l.name.toLowerCase());
  const spec={...man.midiPos,slug};
  for(const on of [true,false]) await layer(l.id,spec,on,slug+(on?'':'-off')+'.webp',rawLayers);
 }
 for (const art of man.art) await wallArt(art);
})().catch(err=>{console.error(err);process.exit(1)});
