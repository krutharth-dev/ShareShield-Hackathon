// Provisional integration contract: coordinate endpoint names with backend owner before release.
export type Risk = "CRITICAL" | "HIGH" | "MEDIUM" | "CONTEXT_DEPENDENT";
export type VerificationStatus = "FLAG" | "UNVERIFIED" | "SCOPED_CLEAR";
export type Finding = { id: string; category: string; risk: Risk; confidence?: number; preview: string; location?: {page?:number; bbox?:[number,number,number,number]}; selected?: boolean };
export type Analysis = { file_id:string; filename:string; status:"ready"|"processing"|"unsupported"|"error"; findings:Finding[]; language?:string; message?:string };
export type Verification = { status:VerificationStatus; summary:string; checks?:{name:string; passed:boolean|null; detail?:string}[] };
export type RedactionResult = {file_id:string;download_url?:string;verification:Verification};
const BASE=(import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/,"");
export class ApiError extends Error {constructor(message:string, public status:number){super(message)}}
async function api<T>(path:string, init?:RequestInit):Promise<T>{
  let response:Response;
  try{response=await fetch(BASE+path,{...init,credentials:"omit",headers:{...(init?.body instanceof FormData?{}:{"Content-Type":"application/json"}),...init?.headers}})}
  catch{throw new ApiError("Could not connect to the processing service. Check the API configuration.",0)}
  if(!response.ok){let message="Request failed ("+response.status+")";try{const data=await response.json();message=typeof data.detail==="string"?data.detail:message}catch{/* non-JSON error */}throw new ApiError(message,response.status)}
  return await response.json() as T
}
export async function checkHealth(){return api<{status:string}>("/health")}
export async function analyzeFiles(files:File[]):Promise<Analysis[]>{
 const form=new FormData();files.forEach(f=>form.append("files",f,f.name));
 const data=await api<{files:Analysis[]}>("/api/v1/analyze",{method:"POST",body:form});
 if(!Array.isArray(data.files))throw new ApiError("Invalid backend analysis response.",502);
 return data.files
}
export async function redactFile(fileId:string,findingIds:string[]):Promise<RedactionResult>{
 return api<RedactionResult>("/api/v1/files/"+encodeURIComponent(fileId)+"/redact",{method:"POST",body:JSON.stringify({finding_ids:findingIds})})
}
export function downloadUrl(path:string){const url=new URL(path,window.location.origin);const base=new URL(BASE,window.location.origin);if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname.replace(/\/$/,"")+"/"))throw new Error("Backend returned an unauthorized download URL");return url.href}
