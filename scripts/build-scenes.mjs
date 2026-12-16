import fs from 'node:fs/promises'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Only the binary GLB export path is used in Node.
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const {sites,ways} = JSON.parse(await fs.readFile('data/model-footprints.json','utf8'))
const pi=Math.PI, chalk='#f3e9d6',sand='#dca96e', brick='#b76c44', water='#49bab9', path='#e7c899'
const mats=new Map()
let seed=1
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function put(g,c,x=0,y=0,z=0,rotation=0){
  g.rotateY(rotation).translate(x,y,z)
  if(!mats.has(c))mats.set(c,[])
  g.deleteAttribute('uv')
  mats.get(c).push(g.index?g.toNonIndexed():g)
}
const box=(x,y,z,w,h,d,c,a)=>put(new T.BoxGeometry(w,h,d),c,x,y+h/2,z,a)
const cylinder=(x,y,z,base,top,h,c,n=24)=>put(new T.CylinderGeometry(top,base,h,n),c,x,y+h/2,z)
const oval=(x,y,z,w,h,d,c)=>put(new T.SphereGeometry(1,16,10).scale(w,h,d),c,x,y,z)
const line=(a,b,width,height,c,y=0)=>{
  const ax=b[0]-a[0],az=b[1]-a[1]
  if(ax||az)box(a[0]+ax/2,y,a[1]+az/2,Math.hypot(ax,az)+width*.2,height,width,c,-Math.atan2(az,ax))
}
function polygon(pts,h,c,slope=null){
  const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)))
  const g=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-pi/2)
  if(slope){
    const {angle,drop}=slope
    const a=angle*pi/180
    const proj=(x,z)=>x*Math.sin(a)-z*Math.cos(a)
    const vals=pts.map(([x,z])=>proj(x,z))
    const min=Math.min(...vals),span=Math.max(...vals)-min
    const attr=g.getAttribute('position')
    if(span>0)for(let i=0;i<attr.count;i++)if(attr.getY(i)>h/2)
      attr.setY(i,Math.max(.25,h-drop*(proj(attr.getX(i),attr.getZ(i))-min)/span))
    g.computeVertexNormals()
  }
  put(g,c)
}
function arch(){
  // Local monument axes aligned with the longer, nearly N/S dimension of the OSM footprint.
  const archR=5.8
  const stone=['#c58d66','#d8a580','#ebc098','#daa67c']
  for(const s of [-1,1]){
    const x=10.35*s
    for(let i=0;i<4;i++)box(x,.17+i*.48,0,10.75-i*.29,.5,20-i*.54,stone[i])
    for(let i=0;i<25;i++)box(x,2+i*.62,0,9.14,.614,17.4,stone[2+i%2])
    for(const z of [-1,1]){
      box(13*s,2,8.65*z,3.8,23,.95,stone[2])
      for(let i=0;i<5;i++)box((12+i*.48)*s,2,9.11*z,.26,22,.12,stone[3])
    }
    box(x,16.3,0,9.5,.42,18,stone[0])
    box(x,16.75,0,9.7,.5,18.4,stone[1])
    // Fill between the semicircular soffit and entablature with solid voussoirs.
    const arc=new T.Shape()
    arc.moveTo(0,23.4);arc.lineTo(14.92*s,23.4);arc.lineTo(14.92*s,17.25)
    for(let i=0;i<=28;i++)arc.lineTo(s*archR*Math.cos(i*pi/56),17.25+archR*Math.sin(i*pi/56))
    arc.closePath()
    put(new T.ExtrudeGeometry(arc,{depth:17.2,bevelEnabled:false}),stone[2],0,0,-8.6)
    for(let i=0;i<15;i++){
      const a=(i+.5)*pi/30
      for(const z of [-1,1])put(new T.BoxGeometry(1.4,.688,.45).rotateZ(a*s),stone[i%2+1],6.48*s*Math.cos(a),17.25+6.48*Math.sin(a),8.62*z)
    }
  }
  box(0,23.4,0,29.8,4,17.18,stone[2])
  for(let i=0;i<5;i++)box(0,27.4+i*.42,0,30+i*.62,.43,17.5+i*.7,stone[i%4])
  box(0,29.5,0,28.7,4.5,16.5,stone[1])
  for(const z of [-1,1]){
    box(0,29.9,8.29*z,16,3.6,.4,stone[2])
    for(let i=0;i<28;i++)box((i-13.5)*1.06,26.6,z*8.6,.62,.88,.7,stone[1])
    for(const x of [-10.5,10.5])cylinder(x,34,5.1*z,2.45,2.5,1.25,stone[2])
  }
  box(0,34,0,17,3,15.6,stone[3]);box(0,37,0,18.4,.73,16.2,stone[0])
  cylinder(0,37.7,0,5.4,6.5,1.58,stone[1]);cylinder(0,39.28,0,6.5,6.5,.72,stone[0])
}
// Architectural ornament is estimated, with offsets taken from the four
// minaret footprints and the 8-sided tomb in the OSM site extract.
function taj(){
  const ivory='#f2e6d2',inlay='#9b8672',deep='#5d544b',gold='#b08b46'
  function cupola(x,y,z,r,cap=false){
    const profile=[[0,-.01],[.81,0],[.93,.16],[1,.39],[.97,.62],[.88,.8],[.75,.97],[.54,1.12],[.22,1.28],[.08,1.36],[0,1.4]]
    put(new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u*r,v*r)),cap?12:48),chalk,x,y,z)
    cylinder(x,y+1.17*r,z,.51*r,.09*r,r*.2,gold,16)
    cylinder(x,y+1.29*r,z,.051*r,.022*r,.55*r,gold,8)
    for(let i=0;i<3;i++)oval(x,y+r*(1.42+i*.12),z,.065*r,.071*r,.065*r,gold)
  }
  function pavilionRoof(x,y,z,r){
    cylinder(x,y,z,r*1.22,r*1.22,.16*r,ivory,12)
    for(let i=0;i<8;i++){
      const a=pi*i/4
      cylinder(x+.81*r*Math.cos(a),y,z+.81*r*Math.sin(a),.109*r,.089*r,1.19*r,chalk,8)
    }
    cylinder(x,y+1.15*r,z,r*1.21,r*1.21,.13*r,ivory,12)
    cupola(x,y+1.28*r,z,r,true)
  }
  function portico(x,y,z,width,height,angle,depth){
    function place(g,c,d=0){
      g.translate(0,0,d).rotateY(angle)
      put(g,c,x,y,z)
    }
    const w=.39*width
    const arch=new T.Path()
    arch.moveTo(-w,.03*height)
    arch.lineTo(-w,.52*height)
    arch.bezierCurveTo(-w,.75*height,-.55*w,.75*height,0,.9*height)
    arch.bezierCurveTo(.55*w,.75*height,w,.75*height,w,.52*height)
    arch.lineTo(w,.03*height);arch.closePath()
    const frame=new T.Shape()
    frame.moveTo(-.5*width,0);frame.lineTo(.5*width,0);frame.lineTo(.5*width,height);frame.lineTo(-.5*width,height);frame.closePath()
    frame.holes.push(arch)
    place(new T.ExtrudeGeometry(frame,{depth,bevelEnabled:false,curveSegments:6}),ivory)
    place(new T.ShapeGeometry(new T.Shape(arch.getPoints(6))),inlay,.021)
    place(new T.BoxGeometry(.35*width,.41*height,.04).translate(0,.24*height,0),deep,.07)
    place(new T.BoxGeometry(.22*width,.15*height,.04).translate(0,.59*height,0),deep,.07)
    for(const side of [-1,1])place(new T.BoxGeometry(.017*width,height,.035).translate(side*width*.46,height*.5,0),inlay,depth+.021)
    place(new T.BoxGeometry(.92*width,.022*height,.035).translate(0,height*.97,0),inlay,depth+.021)
    place(new T.BoxGeometry(width*1.04,.033*height,.26).translate(0,height,0),chalk,depth+.08)
  }
  for(let i=0;i<4;i++){
    const a=i*pi/2
    const face=(x,y,z,w,h,d)=>portico(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a),w,h,a,d)
    face(0,5,27.8,23,28.5,3.24)
    for(const s of [-1,1]){
      const x=s*11.42,z=30.19
      const u=x*Math.cos(a)+z*Math.sin(a),v=z*Math.cos(a)-x*Math.sin(a)
      cylinder(u,5,v,.57,.48,30,chalk,8)
      cupola(u,35,v,.83,true)
      for(const h of [5,17.6])face(s*15.94,h,27.8,8.68,12,1.78)
    }
    const corner=a+pi/4
    for(const h of [5,17.6])portico(34.21*Math.sin(corner),h,34.21*Math.cos(corner),10.22,12,corner,1.42)
    pavilionRoof(22.34*Math.sin(corner),30,22.34*Math.cos(corner),4.07)
    const x=67.1*Math.sin(corner),z=67.1*Math.cos(corner)
    cylinder(x,4.9,z,3.11,1.88,32,ivory,16)
    for(const h of [15.8,26.6,36.55]){
      cylinder(x,h-.66,z,2.32,3.62,.56,ivory,16)
      cylinder(x,h-.1,z,3.62,3.62,.54,chalk,16)
      cylinder(x,h+.44,z,3.62,3.62,.13,inlay,16)
    }
    pavilionRoof(x,37,z,2.35)
  }
  cylinder(0,30,0,14.49,14.49,9.35,ivory,48)
  cylinder(0,38.2,0,14.9,14.9,.58,inlay,48)
  cupola(0,39,0,15)
  box(0,2.5,0,96.2,2.61,96.2,ivory)
  for(let i=1;i<12;i++)box(0,0,48+i*.57,11,5-.39*i,.64,ivory)
}
function site(id,[lat,lon,radius]){
  const main=id==='india-gate',lotus=id==='lotus-temple',amber=id==='amber-fort'
  for(const way of ways){
    const t=way.tags,pts=way.points.map(([a,b])=>[(a-lon)*111320*Math.cos(lat*pi/180),(lat-b)*111130])
    if(!pts.some(([x,z])=>Math.hypot(x,z)<radius))continue
    const closed=pts[0][0]===pts.at(-1)[0] && pts[0][1]===pts.at(-1)[1]
    const d=pts.reduce((n,[x,z])=>n+Math.hypot(x,z),0)/pts.length
    if(closed&&pts.length>=4&&pts.every(([x,z])=>Math.hypot(x,z)<radius*1.28)){
      if(t.building||t['building:part']){
        if(main&&d<24)continue
        if(id==='taj-mahal-site'&&t['building:part']&&d<82&&![375377794,695684926].includes(way.id))continue
        let h=Number.parseFloat(t.height)||Number(t['building:levels'])*3.2||(amber?10:8)
        if(lotus&&way.id===44827278)h=1.6
        if(way.id===375257537)h=4.6
        let roof=null
        if(t['roof:shape']==='skillion')roof={angle:+t['roof:direction'],drop:+t['roof:height']}
        if(t['roof:shape']==='dome'){
          const x=pts.slice(1).reduce((n,p)=>n+p[0],0)/(pts.length-1)
          const z=pts.slice(1).reduce((n,p)=>n+p[1],0)/(pts.length-1)
          const r=Math.max(...pts.map(([u,v])=>Math.hypot(u-x,v-z)))
          const rh=Number(t['roof:height'])||r
          h-=rh
          oval(x,h,z,r,rh,r,chalk)
        }
        if(t['roof:shape']==='pyramidal')continue
        polygon(pts,h,amber?sand:lotus||d<85?chalk:'#c98f68',roof)
      }else if(t.natural==='water'||t.water||t.amenity==='fountain')polygon(pts,.175,water)
      else if(t.landuse==='grass'||t.leisure==='garden'||t.leisure==='park')polygon(pts,.095,'#589362')
    }
    if(t.highway||['wall','city_wall'].includes(t.barrier)){
      for(let i=1;i<pts.length;i++){
        const edge=[pts[i-1],pts[i]]
        if(edge.some(([x,z])=>Math.hypot(x,z)>radius*1.21))continue
        if(t.highway)line(...edge,['path','steps','footway'].includes(t.highway)?2:5.5,.14,path)
        else line(...edge,amber?3:1.5,amber?13:2.5,amber?brick:sand)
      }
    }
  }
  if(main){
    const backdrop=new Map(mats);mats.clear();arch()
    for(const list of mats.values())for(const g of list)g.rotateY(pi/2-.04)
    for(const [c,list] of backdrop)mats.set(c,(mats.get(c)||[]).concat(list))
  }
  if(id==='taj-mahal-site'){
    const original=new Map(mats);mats.clear();taj()
    for(const list of mats.values())for(const g of list)g.rotateY(.009).translate(2.86,0,-2.59)
    for(const [c,list] of original)mats.set(c,(mats.get(c)||[]).concat(list))
  }
  cylinder(0,-radius*.04,0,radius*1.315,radius*1.315,radius*.04,amber?'#8b8253':'#457052',128)
}
function tree(x,z,s,conifer=false){
  cylinder(x,0,z,.083*s,.06*s,1.04*s,'#784d33',7)
  const c=['#125740','#186149','#4d8656','#2e7053'][Math.floor(rand()*4)]
  if(conifer)for(let j=0;j<3;j++)cylinder(x,s*(.3+j*.39),z,s*(.52-.07*j),0,s*1.1,c,11)
  else for(let j=0;j<3;j++)put(new T.IcosahedronGeometry(s*(.31+rand()*.16),1),c,x+s*(j-1)*.27,s*(1.04+(j===1?.22:0)),z+rand()*.12)
}
function pavilion(cafe){
  box(0,0,0,4,.3,2.8,path)
  for(let i=0;i<3;i++)box(0,.1*i,1.7-i*.1,1.9,.1,.4,brick)
  for(let i=-2;i<=2;i++)for(const z of [-1.17,1.17]){
    const x=i*.88
    cylinder(x,.3,z,.075,.069,1.8,chalk)
    cylinder(x,.3,z,.16,.13,.18,sand)
    cylinder(x,1.9,z,.12,.18,.2,sand)
  }
  box(0,2,0,4.1,.28,2.81,brick)
  if(cafe){
    box(0,.3,-.34,3.64,1.76,1.65,'#cd8c5d')
    box(0,.93,.5,2.7,.85,.09,'#16403c')
    box(0,.85,.63,2.94,.09,.38,path)
    for(const s of [-1,1])put(new T.BoxGeometry(4.7,.12,1.8).rotateX(.46*s),brick,0,2.55,.8*s)
    for(const x of [-1.7,0,1.7]){
      cylinder(x,0,2.48,.08,.08,.65,brick);cylinder(x,.65,2.48,.46,.46,.08,chalk)
      cylinder(x,.71,2.48,.02,.02,1,sand);cylinder(x,1.71,2.48,.72,.07,.32,brick)
      for(const s of [-1,1])cylinder(x+.6*s,0,2.48,.15,.22,.34,sand)
    }
  }else{
    box(0,2.28,0,4.38,.09,3,chalk)
    cylinder(0,2.36,0,1,1,.36,sand)
    oval(0,2.89,0,1,.83,1,chalk)
    cylinder(0,3.38,0,.3,.025,.85,sand)
    for(const x of [-1.64,1.64])for(const z of [-1,1]){
      cylinder(x,2.34,z,.34,.33,.55,sand)
      oval(x,2.9,z,.35,.28,.35,chalk)
      cylinder(x,3.04,z,.087,.02,.34,sand)
    }
  }
}
function theme(id){
  const beach=id==='beach', mountain=id==='mountain',falls=id==='waterfall',lake=id==='lake'
  const waterScene=lake||falls||beach
  cylinder(0,-.3,0,4.2,4.2,.3,waterScene?water:'#77a365',96)
  if(!waterScene&&!mountain){
    box(0,0,.18,1,.04,7.84,path);box(0,.002,0,7.93,.035,1,path)
    if(id==='heritage'||id==='cafe')pavilion(id==='cafe')
    if(id==='garden'){
      cylinder(0,.04,0,1.56,1.56,.15,chalk,64)
      cylinder(0,.19,0,1.48,1.48,.02,water,64)
      cylinder(0,.2,0,.32,.11,.8,sand)
      cylinder(0,.9,0,.2,.56,.2,chalk)
      for(let i=0;i<52;i++){
        const a=2*pi*i/52
        oval(1.9*Math.cos(a),.1,1.9*Math.sin(a),.16,.16,.16,i%3?brick:'#efbf35')
      }
    }
    for(let i=0;i<30;i++){
      const a=2*pi*i/30,r=3.4+rand()*.4
      if(Math.sin(a)<.75 || id==='forest')tree(r*Math.cos(a),r*Math.sin(a),.65+rand()*.92,id==='forest')
      if(id==='forest'&&i%2===0)tree(r*.5*Math.cos(a),r*.5*Math.sin(a),1+rand(),true)
    }
  }else if(beach){
    oval(0,-.29,-1.35,3.21,.72,2.37,'#f5d899')
    for(const x of [-2,-.8,1.6]){
      cylinder(x,.23,-1,.09,.067,2.25,brick)
      for(let j=0;j<9;j++)put(new T.SphereGeometry(1,9,6).scale(.18,.067,.83).rotateX(.19).translate(0,0,.55),'#477c44',x,2.51,-1,j*2*pi/9)
    }
    for(let i=0;i<13;i++)oval(rand()*4-2,.001,1+rand()*1.7,.2+rand()*.3,.016,.036,'#d1ffff')
  }else{
    for(let j=-2;j<=2;j++){
      const h=(mountain?3.3:1.4)+rand()*1.8,z=-1.65+Math.abs(j)*.47
      cylinder(j*1.23,0,z,1.4,.18,h,'#737770',8)
      if(mountain)cylinder(j*1.23,h*.75,z,.51,0,h*.32,chalk,8)
    }
    if(falls){
      box(0,0,-.7,1.74,2.3,.72,'#657168')
      for(let i=0;i<9;i++)box((i-4)*.15,0,-.36+rand()*.09,.15,2.35,.2,i%2?water:'#c1f9fa')
      for(let i=0;i<12;i++)oval(rand()*1.6-.8,.08,-rand()*.12,.22,.09,.31,chalk)
    }
    for(let i=0;i<12;i++){
      const x=(i%2?-1:1)*(1.7+rand()*1.38),z=.28+rand()
      if(waterScene)oval(x,-.08,z,.8,.25,.57,'#71995f')
      tree(x,z,.66+rand()*.69,true)
    }
  }
}
async function write(id){
  const root=new T.Group()
  for(const [color,geos] of mats){
    const geo=mergeVertices(mergeGeometries(geos))
    root.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:color===water?.28:.8})))
  }
  const bytes=await new GLTFExporter().parseAsync(root,{binary:true})
  await fs.writeFile('public/models/'+id+'.glb',new Uint8Array(bytes))
  mats.clear()
}
for(const [id,origin] of Object.entries(sites)){site(id,origin);await write(id)}
for(const name of process.argv.slice(2)){theme(name);await write('theme-'+name)}
