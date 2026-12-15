import {useEffect,useRef} from 'react'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

export function Model({url,x,y}:{url:string;x:number;y:number}){
 const ref=useRef<HTMLCanvasElement>(null)
 const angles=useRef([x,y])
 angles.current=[x,y]
 useEffect(()=>{
  const canvas=ref.current!
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.01,100)
  camera.position.z=6
  scene.background=new T.Color(0x263645)
  const light=new T.DirectionalLight(0xffffff,3)
  light.position.set(3,5,4)
  const group=new T.Group()
  scene.add(group,light,new T.HemisphereLight(0xffffff,0x8999ae,1.8))
  let closed=false
  function crate(){
   const mesh=new T.Mesh(new T.BoxGeometry(2,1.2,1),new T.MeshStandardMaterial({color:0xe79530}))
   group.add(mesh)
   for(const i of [-.65,.65]){
    const band=new T.Mesh(new T.BoxGeometry(.12,1.24,1.04),new T.MeshStandardMaterial({color:0x303030}))
    band.position.x=i;group.add(band)
   }
  }
  if(url.split(/[?#]/)[0].toLowerCase().endsWith('.glb')) new GLTFLoader().load(url,g=>{
   if(closed)return
   const box=new T.Box3().setFromObject(g.scene)
   g.scene.position.sub(box.getCenter(new T.Vector3()))
   group.add(g.scene);group.scale.setScalar(2.6/box.getSize(new T.Vector3()).length())
  },undefined,crate)
  else crate()
  renderer.setAnimationLoop(()=>{
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   if(canvas.width!==w||canvas.height!==h){
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
    camera.position.z=4.5/Math.min(1,camera.aspect)
   }
   group.rotation.set(angles.current[0]*Math.PI/180,angles.current[1]*Math.PI/180,0)
   renderer.render(scene,camera)
  })
  return ()=>{closed=true;renderer.setAnimationLoop(null);group.traverse(o=>{
   if(o instanceof T.Mesh){o.geometry.dispose();[o.material].flat().forEach(m=>m.dispose())}
  });renderer.dispose()}
 },[url])
 return <canvas className="video-cikla" ref={ref} style={{width:'100%',height:'100%'}}/>
}