// Images remain on this browser, separate from localStorage text drafts.
function openArt():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('postforge-local-art',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('images')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(Error('Local image storage unavailable.'))
 })
}
export async function saveArt(id:string,image:string){
 const db=await openArt()
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('images','readwrite');if(image)tx.objectStore('images').put(image,id);else tx.objectStore('images').delete(id);tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('Local image storage failed.'))})}finally{db.close()}
}
export async function loadArt(id:string):Promise<string>{
 const db=await openArt()
 try{return await new Promise((resolve,reject)=>{const request=db.transaction('images').objectStore('images').get(id);request.onsuccess=()=>resolve(typeof request.result==='string'?request.result:'');request.onerror=()=>reject(Error('Local image could not be loaded.'))})}finally{db.close()}
}
