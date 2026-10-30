export type Risk = 'CRITICAL'|'HIGH'|'MEDIUM'|'CONTEXT_DEPENDENT';
export type Candidate = {category:string;value:string;start:number;end:number;risk:Risk;detection_confidence:number;reason:string};
const D=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const P=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
export function validAadhaar(value:string){const s=value.replace(/\D/g,'');let c=0;if(!/^[2-9]\d{11}$/.test(s))return false;[...s].reverse().forEach((v,i)=>{c=D[c][P[i%8][Number(v)]]});return c===0;}
export function detect(text:string):Candidate[]{
 const found:Candidate[]=[];
 const patterns:[string,RegExp,Risk,number,string,number?][]=[
 ['EMAIL',/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'MEDIUM',.99,'Email syntax'],
 ['PAN_CANDIDATE',/\b[A-Z]{5}\d{4}[A-Z]\b/gi,'HIGH',.9,'PAN-shaped candidate; not identity validation'],
 ['INDIAN_MOBILE',/(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)/g,'MEDIUM',.91,'Indian mobile number pattern'],
 ['IFSC',/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi,'HIGH',.97,'IFSC structure'],
 ['UPI_ID',/\b[a-z0-9._-]{2,256}@[a-z][a-z0-9-]{1,63}(?![a-z0-9.-])/gi,'HIGH',.85,'Payment handle candidate'],
 ['BANK_ACCOUNT_CANDIDATE',/(?:account(?:\s+number|\s+no\.?)?|a\/c|खाता|ಖಾತೆ)\s*[:#-]?\s*([0-9]{9,18})\b/gi,'HIGH',.88,'Explicit account label',1],
 ['CREDENTIAL_OR_SECRET',/\b(?:api[_-]?key|access[_-]?token|secret|password|passwd|client[_-]?secret)\s*[:=]\s*["']?([A-Za-z0-9_./+=!-]{4,})/gi,'CRITICAL',.97,'Explicit credential label',1],
 ['DATE_OF_BIRTH',/(?:date of birth|dob|ಜನ್ಮ ದಿನಾಂಕ|जन्म तिथि)\s*[:=-]?\s*(\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4})/gi,'CONTEXT_DEPENDENT',.85,'Explicit date-of-birth label',1],
 ['STUDENT_OR_EMPLOYEE_ID',/\b(?:student\s*id|employee\s*id|USN|roll\s*(?:no|number))\s*[:#=-]?\s*([A-Z0-9-]{4,30})\b/gi,'HIGH',.85,'Explicit institutional identifier label',1],
 ['AADHAAR_VIRTUAL_ID',/\b(?:VID|virtual\s+(?:identification\s+)?id)\s*[:#-]?\s*((?:\d[ -]?){15}\d)(?!\d)/gi,'HIGH',.97,'16-digit Aadhaar virtual identifier; redact separately from Aadhaar',1],
 ['ENROLMENT_NUMBER',/\b(?:enrolment|enrollment)\s*(?:no|number)\.?\s*[:#-]?\s*(\d{4}\s*\/\s*\d{5}\s*\/\s*\d{5})/gi,'HIGH',.93,'Aadhaar enrolment identifier',1],
 ['PERSON_NAME_REVIEW',/(?:^|\n)\s*(?:name|father(?:\x27s)?\s*name|mother(?:\x27s)?\s*name|[SDWC]\/O)\s*[:=-]?\s*([^\n]{4,65})/gim,'HIGH',.65,'Labelled person name / guardian name; review full line',1],
 ['ADDRESSEE_REVIEW',/(?:^|\n)\s*To\s*\n\s*([^\n]{4,65})/gim,'HIGH',.62,'Addressee line; review manually',1],
 ['ADDRESS_REVIEW',/(?:^|\n)\s*((?:No\.?\s*\d{1,5}\b|(?:\d+(?:st|nd|rd|th)?\s+)?(?:Main|Cross|Street|Road|Lane)\b|Near\b|Address\s*:)[^\n]{3,95})/gim,'HIGH',.67,'Address-like line; inspect neighboring lines',1],
 ['POSTAL_CODE_REVIEW',/\b([1-9]\d{5})\b/g,'MEDIUM',.55,'Indian PIN-shaped sequence; context review',1],
 ];
 for(const [category,re,risk,confidence,reason,group] of patterns)for(const m of text.matchAll(re)){const value=m[group??0];const start=m.index!+(group?m[0].lastIndexOf(value):0);if(/^\s*\[REDACTED\]\s*$/i.test(value))continue;
 if(category==='POSTAL_CODE_REVIEW'&&!/(?:\bpin(?:\s*code)?|\bpostal\s*code|\bpostcode)\s*[:=-]?\s*$/i.test(text.slice(Math.max(0,start-40),start)))continue;
 if(category==='UPI_ID'&&found.some(f=>f.category==='EMAIL'&&f.start<=start&&f.end>=start+value.length))continue;found.push({category,value,start,end:start+value.length,risk,detection_confidence:confidence,reason});}

 // Address blocks in scanned government letters often start with a standalone
 // "To" line. Select the following name/address lines together for explicit review.
 // This is a heuristic: it must never be presented as confirmed identity extraction.
 const lines=text.split('\n');let cursor=0;
 for(let i=0;i<lines.length;i++){
   const line=lines[i];
   if(/^\s*To\s*$/i.test(line)){
     const begin=cursor+line.length+1;let end=begin,linesAdded=0;
     for(let j=i+1;j<Math.min(lines.length,i+12);j++){
       const next=lines[j].trim();
       if(!next||/^(?:signature|signed|your aadhaar|aadhaar no|vid\b|photo|government of india|भारत सरकार)/i.test(next))break;
       if(lines[j].length>140)break;
       end+=lines[j].length+1;linesAdded++;
     }
     if(linesAdded>=2&&end>begin&&text.slice(begin,end).replace(/\[REDACTED\]/gi,'').trim())found.push({category:'PERSONAL_DETAILS_BLOCK',value:text.slice(begin,end).trimEnd(),start:begin,end:end-1,risk:'HIGH',detection_confidence:.64,reason:'Name/address block after addressee; verify all highlighted lines'});
   }
   cursor+=line.length+1;
 }
 for(const m of text.matchAll(/(?<!\d)(?:\d[ -]?){11}\d(?!\d)/g)){const valid=validAadhaar(m[0]);const context=text.slice(Math.max(0,m.index!-45),m.index!).toLowerCase();if(valid||/aadha[ar]*|आधार|ಆಧಾರ್/.test(context)||/aadha[ar]*|आधार|ಆಧಾರ್|uidai/i.test(text))found.push({category:valid?'AADHAAR_CANDIDATE':'AADHAAR_REVIEW',value:m[0],start:m.index!,end:m.index!+m[0].length,risk:'HIGH',detection_confidence:valid?.94:.45,reason:valid?'Verhoeff checksum passed; identity not verified':'Aadhaar label but checksum failed; review possible OCR error'});}
 return found.sort((a,b)=>a.start-b.start);
}
export const masked=(value:string)=>value.length<=4?'••••':'••••'+value.slice(-3);
export function verificationStatus(residuals:number,incomplete:boolean){return residuals?'FLAG':incomplete?'UNVERIFIED':'SCOPED_CLEAR';}
