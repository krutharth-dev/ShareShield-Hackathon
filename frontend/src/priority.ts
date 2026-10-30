/**
 * ShareShield review queue: the user's preferred category order, NOT a
 * prediction of privacy harm, PII validity, or OCR confidence.
 * Unreadable text / QR / portraits remain separately marked for mandatory
 * manual review and must never be interpreted as automatically cleared.
 */
export const PRIORITY_LABELS = [
  'Aadhaar number',
  'PAN number',
  'Passwords / API keys / tokens',
  'Bank account number',
  'Aadhaar VID / enrolment number',
  'Passport number',
  'UPI / financial payment details',
  'Voter ID',
  'Driving licence',
  'Student / employee ID',
  'Date of birth',
  'Mobile / phone number',
  'Email address',
  'Residential address / PIN',
  'Name / guardian name',
  'Legal case reference / other ID'
] as const;

export type RankedFinding={category:string;page?:number;id?:string};
export function priorityForCategory(input:string):number|null{
 const c=input.trim().toUpperCase();
 if(c==='AADHAAR_VIRTUAL_ID'||c==='ENROLMENT_NUMBER')return 5;
 if(c.startsWith('AADHAAR'))return 1;
 if(c.startsWith('PAN'))return 2;
 if(/^(CREDENTIAL_OR_SECRET|PASSWORD|API_KEY|ACCESS_TOKEN|SECRET_TOKEN|CLIENT_SECRET)$/.test(c))return 3;
 if(c.startsWith('BANK_ACCOUNT'))return 4;
 if(c.startsWith('PASSPORT'))return 6;
 if(c==='UPI_ID'||c==='IFSC'||c.startsWith('PAYMENT_'))return 7;
 if(c.startsWith('VOTER_ID')||c==='EPIC_NUMBER')return 8;
 if(c.startsWith('DRIVING_LICEN')||c.startsWith('DRIVER_LICENSE'))return 9;
 if(c.startsWith('STUDENT_')||c.startsWith('EMPLOYEE_')||c==='USN')return 10;
 if(c==='DATE_OF_BIRTH'||c==='DOB')return 11;
 if(c==='INDIAN_MOBILE'||c.startsWith('PHONE_')||c==='MOBILE_NUMBER')return 12;
 if(c==='EMAIL'||c==='EMAIL_ADDRESS')return 13;
 if(c==='PERSONAL_DETAILS_BLOCK'||c==='ADDRESS_REVIEW'||c==='KANNADA_ADDRESS_REVIEW'||c==='POSTAL_CODE_REVIEW'||c.startsWith('RESIDENTIAL_ADDRESS'))return 14;
 if(c==='PERSON_NAME_REVIEW'||c==='ADDRESSEE_REVIEW'||c==='KANNADA_PARTY_IDENTITY_REVIEW'||c.startsWith('GUARDIAN_NAME'))return 15;
 if(c==='KANNADA_CASE_REFERENCE_REVIEW'||c==='LEGAL_CASE_REFERENCE'||c==='OTHER_IDENTIFIER')return 16;
 return null;
}
/** Needs special attention regardless of whether a numerical category exists. */
export function needsMandatoryReview(category:string):boolean{
 const c=category.trim().toUpperCase();
 return /^(QR_CODE|FACE|PORTRAIT|PHOTO|UNREADABLE_TEXT_LINE_REVIEW|HANDWRITING_REVIEW|KANNADA_PERSONAL_DETAIL_REVIEW)$/.test(c)||
        c==='AADHAAR_NUMBER_REGION_REVIEW'||c==='AADHAAR_OCR_REVIEW';
}
export function sortByPriority<T extends RankedFinding>(findings:readonly T[]):T[]{
 return findings.map((finding,index)=>({finding,index}))
  .sort((a,b)=>{
   const ra=priorityForCategory(a.finding.category)??(needsMandatoryReview(a.finding.category)?17:18);
   const rb=priorityForCategory(b.finding.category)??(needsMandatoryReview(b.finding.category)?17:18);
   return ra-rb||a.index-b.index;
  }).map(item=>item.finding);
}
