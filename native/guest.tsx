import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {configureStore,createSlice, type PayloadAction} from '@reduxjs/toolkit'
import './guest.css'

const server='192.168.50.230'
const API='http://'+server+':8190/api/cargos'
const threshold=0.28, topK=3
type Card={cargo_id:number;cargo_name:string;description_en:string;cargo_description:string;image_public_url:string;cargo_mass:number;cargo_volume:number;score?:number}
const cache=createSlice({name:'clip',initialState:{} as Record<string,number[]>,reducers:{
 save(state,{payload}:PayloadAction<{text:string;vector:number[]}>){state[payload.text]=payload.vector}
}})
const store=configureStore({reducer:cache.reducer})
function norm(t:ArrayLike<number>){
 const a=Array.from(t),n=Math.hypot(...a)
 return a.map(x=>x/n)
}
async function load(){
 const {env,AutoTokenizer,AutoProcessor,CLIPTextModelWithProjection,CLIPVisionModelWithProjection}=await import('@huggingface/transformers')
 env.allowRemoteModels=false;env.allowLocalModels=true;env.useBrowserCache=false
 env.localModelPath='/models/'
 if(env.backends.onnx.wasm)env.backends.onnx.wasm.numThreads=1
 const model='Xenova/clip-vit-base-patch32'
 const tokenizer=await AutoTokenizer.from_pretrained(model)
 const processor=await AutoProcessor.from_pretrained(model)
 const text=await CLIPTextModelWithProjection.from_pretrained(model,{dtype:'q8',device:'wasm'})
 const vision=await CLIPVisionModelWithProjection.from_pretrained(model,{dtype:'q8',device:'wasm'})
 return {tokenizer,processor,text,vision}
}
let engine:ReturnType<typeof load>|undefined
async function rank(cards:Card[],file:File){
 const {RawImage}=await import('@huggingface/transformers')
 const {tokenizer,processor,text,vision}=await (engine??=load())
 const input=await processor(await RawImage.fromBlob(file))
 const img=norm((await vision(input)).image_embeds.data)
 for(const c of cards){
  const key=c.description_en
  if(!store.getState()[key]){
   const t=tokenizer(key,{padding:true,truncation:true})
   const vector=norm((await text(t)).text_embeds.data)
   store.dispatch(cache.actions.save({text:key,vector}))
  }
  c.score=store.getState()[key].reduce((s,v,i)=>s+v*img[i],0)
 }
 return cards.filter(c=>c.score!>=threshold).sort((a,b)=>b.score!-a.score!).slice(0,topK)
}
function photo(c:Card){return 'http://'+server+':9100'+new URL(c.image_public_url).pathname}
function Guest(){
 const [items,set]=useState<Card[]>([]),[detail,show]=useState<Card>(),[q,query]=useState(''),[min,mass]=useState(0)
 const [page,go]=useState(0),[busy,wait]=useState(false),[error,fail]=useState(''),[clip,mode]=useState(false)
 async function search(i=0,file?:File){
  wait(true);fail('');mode(!!file)
  try{
   const url=new URL(API)
   url.search=new URLSearchParams({q,min_mass:String(min),offset:String(i*12),unique:String(!!file)}).toString()
   const r=await fetch(url,{cache:'no-store'})
   if(!r.ok)throw Error('HTTP '+r.status)
   const rows:Card[]=await r.json()
   set(file?await rank(rows,file):rows);go(i)
  }catch(e){set([]);fail(String(e));engine=undefined}finally{wait(false)}
 }
 useEffect(()=>{void search()},[])
 return <><header><b>WOLFF</b>Грузы для подъёмных работ<small>Гость · {server}:8190</small></header>
 {detail?<article><button onClick={()=>show(undefined)}>← В каталог</button><h1>{detail.cargo_name}</h1>
 <img src={photo(detail)}/><h2>{detail.cargo_mass} т · {detail.cargo_volume} м³</h2>
 <p>{detail.cargo_description}</p><p>{detail.description_en}</p></article>:
 <main><form onSubmit={e=>{e.preventDefault();void search()}}><fieldset disabled={busy}>
 <input type="search" placeholder="Название груза" value={q} onChange={e=>query(e.target.value)}/>
 От <input type="number" step=".1" min="0" value={min} onChange={e=>mass(+e.target.value)}/> т
 <button>Найти</button><label>Поиск по фото<input hidden type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];if(file)void search(0,file);e.target.value=''}}/></label>
 </fieldset></form>
 {busy?'Загрузка…':error||(!items.length?'Совпадений нет':clip?'CLIP · порог '+threshold+' · TopK '+topK+' · в Redux '+Object.keys(store.getState()).length:'Страница '+(page+1))}
 <section>{!busy&&items.slice(0,12).map(c=><button key={c.cargo_id} onClick={()=>show(c)}>
 <img src={photo(c)}/><h3>{c.cargo_name}</h3>{c.cargo_mass} т · {c.cargo_volume} м³ {c.score!=null&&' · '+c.score.toFixed(3)}<p>Подробнее →</p></button>)}</section>
 {!clip&&<><button disabled={busy||!page} onClick={()=>search(page-1)}>Назад</button> <button disabled={busy||items.length<13} onClick={()=>search(page+1)}>Далее</button></>}</main>}</>
}
createRoot(document.getElementById('root')!).render(<Guest/>)


