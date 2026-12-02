// Browser transport for the future same-origin Ateliér API. No login or demo integration.
// A trusted authentication provider must supply {sessionKey, token}; never use a demo profile.
export class AtelierApiError extends Error {
 constructor(code,status=0){super(code);this.name='AtelierApiError';this.code=code;this.status=status;}
}
const bad=()=>{throw new AtelierApiError('invalid')};
const ident=v=>{if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(v))bad();return v};
const fields=(v,allowed)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))bad();return v};
const errors=new Set(['unauthenticated','forbidden','invalid','conflict','state','scan_required','unsafe_document','scan_unavailable','too_large','unsupported_media','not_found','method_not_allowed','internal']);
const types=new Set(['application/pdf','image/jpeg','image/png']);
export function createAtelierApi({getSession,origin=globalThis.location?.origin,fetchImpl=globalThis.fetch}={}){
 if(typeof getSession!=='function'||typeof fetchImpl!=='function')bad();
 let u;try{u=new URL(origin)}catch{bad();}if(u.origin!==origin||u.username||u.password||!(u.protocol==='https:'||(!globalThis.location&&u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname))))bad();
 // The existing GitHub Pages site is a public demonstration, even without ?demo=1.
 if(globalThis.location&&(origin!==globalThis.location.origin||new URL(globalThis.location.href).searchParams.get('demo')==='1'||/(^|\.)github\.io$/i.test(u.hostname)))bad();
 let boundKey=null,closed=false;
 const aborter=new AbortController();
 function close(){if(!closed){closed=true;aborter.abort();}}
 async function session(){
  if(closed)throw new AtelierApiError('session_changed');
  let s;try{s=await getSession();}catch{if(closed)throw new AtelierApiError('session_changed');if(boundKey!==null)close();throw new AtelierApiError('unauthenticated',401);}
  if(closed)throw new AtelierApiError('session_changed');
  if(!s||typeof s.sessionKey!=='string'||!s.sessionKey||typeof s.token!=='string'||!/^\S+$/.test(s.token)||s.token.length>16000){if(boundKey!==null)close();throw new AtelierApiError('unauthenticated',401);}
  if(boundKey===null)boundKey=s.sessionKey;
  if(s.sessionKey!==boundKey){close();throw new AtelierApiError('session_changed');}return s;
 }
 async function request(path,{body,binary=false}={}){
  const payload=body===undefined?undefined:JSON.stringify(body);const s=await session();if(closed)throw new AtelierApiError('session_changed');let res;
  try{res=await fetchImpl(origin+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+s.token,...(body===undefined?{}:{'Content-Type':'application/json'})},body:payload,signal:aborter.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});}catch{await session();throw new AtelierApiError('network');}
  // A server-side authentication rejection invalidates the entire bound client,
  // even if the local provider still offers a cached token. Never retry a write.
  if(closed)throw new AtelierApiError('session_changed');
  if(res.status===401){close();throw new AtelierApiError('unauthenticated',401);}
  await session();
  if(!res.ok){let v;try{v=await res.json()}catch{}await session();throw new AtelierApiError(errors.has(v?.error)?v.error:'request_failed',res.status);}
  const type=(res.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();let value;
  if(binary){if(!types.has(type))throw new AtelierApiError('invalid_response');try{value=await res.blob();}catch{await session();throw new AtelierApiError('invalid_response');}}
  else{if(type!=='application/json')throw new AtelierApiError('invalid_response');try{value=await res.json()}catch{await session();throw new AtelierApiError('invalid_response');}}
  await session();return value;
 }
 const query=(input,allowed)=>{fields(input,allowed);const p=new URLSearchParams();for(const [k,v] of Object.entries(input)){if(k==='limit'){if(!Number.isSafeInteger(v)||v<1||v>50)bad();}else if(k==='after'&&v==='')continue;else ident(v);p.set(k,String(v));}return p.size?'?'+p:''};
 const placement=id=>'/api/placements/'+ident(id),document=id=>'/api/documents/'+ident(id);
 return Object.freeze({
  close,
  listPlacements(q={}){return request('/api/placements'+query(q,['after','limit']));},
  getPlacement(id){return request(placement(id));},
  createPlacement(practiceId){return request('/api/placements',{body:{practiceId:ident(practiceId)}});},
  command(id,body){return request(placement(id)+'/commands',{body:fields(body,['action','expectedVersion','primary','backup','focus','note','schoolId','mentorUid'])});},
  listDocuments(q={}){return request('/api/documents'+query(q,['studentUid','practiceId','after','limit']));},
  getDocument(id){return request(document(id));},
  uploadDocument(body){fields(body,['practiceId','title','competencies','base64','requestId']);if(typeof body.requestId!=='string'||!/^[A-Za-z0-9_-]{16,100}$/.test(body.requestId))bad();return request('/api/documents',{body});},
  submitDocument(id,expectedVersion,noPupilIdentifiers){if(noPupilIdentifiers!==true||!Number.isSafeInteger(expectedVersion)||expectedVersion<0)bad();return request(document(id)+'/submit',{body:{expectedVersion,noPupilIdentifiers}});},
  downloadDocument(id){return request(document(id)+'/file',{binary:true});}
 });
}
