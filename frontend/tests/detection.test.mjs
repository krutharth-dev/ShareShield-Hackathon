import test from 'node:test';
import assert from 'node:assert/strict';
import {detect,validAadhaar,verificationStatus} from '../src/detection.ts';
test('detects supported labelled identifiers without confusing severity and confidence',()=>{
 const f=detect('Email: demo@example.test PAN ABCDE1234F Password: DemoSecret_4829 Account number: 123456789012');
 for(const name of ['EMAIL','PAN_CANDIDATE','CREDENTIAL_OR_SECRET','BANK_ACCOUNT_CANDIDATE'])assert.ok(f.some(x=>x.category===name));
 assert.equal(f.find(x=>x.category==='CREDENTIAL_OR_SECRET').risk,'CRITICAL');
});
test('invalid Aadhaar with explicit context is reviewable rather than silently discarded',()=>{const f=detect('Aadhaar: 1234 5678 9012');assert.equal(f[0].category,'AADHAAR_REVIEW');assert.equal(f[0].risk,'HIGH');assert.ok(f[0].detection_confidence<.5);});
test('unlabelled order number is not a bank account',()=>{assert.ok(!detect('Order 123456789012').some(f=>f.category==='BANK_ACCOUNT_CANDIDATE'));});
test('valid Aadhaar checksum requires allowed starting digit',()=>{assert.equal(validAadhaar('000000000000'),false);});
test('email is not duplicated as a UPI handle',()=>{assert.deepEqual(detect('demo.person@example.test').map(x=>x.category),['EMAIL']);});
test('mixed script context preserves identifier detection',()=>{assert.ok(detect('ಖಾತೆ: 123456789012').some(x=>x.category==='BANK_ACCOUNT_CANDIDATE'));assert.ok(detect('खाता: 123456789012').some(x=>x.category==='BANK_ACCOUNT_CANDIDATE'));});
test('FLAG precedes incomplete checks; missing checks never clear',()=>{assert.equal(verificationStatus(1,true),'FLAG');assert.equal(verificationStatus(0,true),'UNVERIFIED');assert.equal(verificationStatus(0,false),'SCOPED_CLEAR');});

test('detects Aadhaar virtual ID separately',()=>{assert.ok(detect('VID : 9107 2702 3707 5395').some(x=>x.category==='VIRTUAL_ID'));});
test('detects enrolment identifier',()=>{assert.ok(detect('Enrolment No.: 0000/00593/24474').some(x=>x.category==='ENROLMENT_NUMBER'));});
test('reviews names and addresses in printed OCR lines',()=>{
 const f=detect('To\nSample Person\nS/O Fictional Guardian\nNo 106 Example House\n3rd Main 3rd Cross\nNear Sample Landmark');
 assert.ok(f.some(x=>x.category==='ADDRESSEE_REVIEW'));
 assert.ok(f.some(x=>x.category==='PERSON_NAME_REVIEW'));
 assert.ok(f.some(x=>x.category==='ADDRESS_REVIEW'));
});

test('review labels do not re-flag actual redaction placeholders',()=>{
 const d=detect('Name: [REDACTED]\nTo\n[REDACTED]\n[REDACTED]');
 assert.equal(d.filter(x=>['PERSON_NAME_REVIEW','ADDRESSEE_REVIEW','PERSONAL_DETAILS_BLOCK'].includes(x.category)).length,0);
});

test('institution letterhead postal code alone is not a private-data match',()=>{
 assert.ok(!detect('Malnad College\nHassan 573202 Karnataka').some(x=>x.category==='POSTAL_CODE_REVIEW'));
 assert.ok(detect('PIN Code: 573202').some(x=>x.category==='POSTAL_CODE_REVIEW'));
});
test('Aadhaar documents retain checksum-failing repeated number candidates for review',()=>{
 const hits=detect('Your Aadhaar No. 1234 5678 9012\nVID: 1234 5678 9012 3456\nAnother copy 1234 5678 9012');
 assert.ok(hits.filter(x=>x.category==='AADHAAR_REVIEW').length>=2);
});

test('Kannada legal parties, household details and case identifiers are reviewed',()=>{
 const text='ಕ್ರಿಮಿನಲ್ ಅಪೀಲು ಸಂಖ್ಯೆ 12/2019\nದೂರುದಾರರು: ಶ್ರೀ ಮಾದೇಶ್\nತಂದೆ ರಾಮಣ್ಣ\n38 ವರ್ಷ\nಹಾಸನ ತಾಲ್ಲೂಕು\n\nವಿರುದ್ಧ\nಪ್ರತಿವಾದಿಗಳು: ಶ್ರೀಮತಿ ಗೌರಿ\nಹೆಸರು: ಕುಮಾರಿ ಶಾಂತಿ\nವಿಳಾಸ: ಮೈಸೂರು ಗ್ರಾಮ';
 const hits=detect(text);
 assert.ok(hits.some(x=>x.category==='KANNADA_PARTY_IDENTITY_REVIEW'&&x.value.includes('ಮಾದೇಶ್')));
 assert.ok(hits.some(x=>x.category==='KANNADA_PARTY_IDENTITY_REVIEW'&&x.value.includes('ರಾಮಣ್ಣ')));
 assert.ok(hits.some(x=>x.category==='KANNADA_ADDRESS_REVIEW'));
 assert.ok(hits.some(x=>x.category==='KANNADA_PERSONAL_DETAIL_REVIEW'&&x.value.includes('ಶಾಂತಿ')));
 assert.ok(hits.some(x=>x.category==='KANNADA_CASE_REFERENCE_REVIEW'));
});
test('Kannada review candidates keep original text offsets and skip placeholders',()=>{
 const text='ಹೆಸರು: ಶ್ರೀ ಮಂಜುನಾಥ\nವಿಳಾಸ: [REDACTED]\nಪ್ರತಿವಾದಿ: [REDACTED]';
 const hits=detect(text);
 for(const h of hits)assert.equal(text.slice(h.start,h.end),h.value);
 assert.ok(!hits.some(h=>h.value.trim()==='[REDACTED]'));
});

test('Aadhaar groups with Hindi and Kannada digits are reviewable',()=>{
 const text='ಆಧಾರ್ ಸಂಖ್ಯೆ: ೯೪೦೧ ೮೦೨೪ ೩೦೧೭\nआधार संख्या: ९४०१ ८०२४ ३०१७';
 const hits=detect(text).filter(x=>x.category.startsWith('AADHAAR'));
 assert.ok(hits.length>=2);
 for(const h of hits)assert.equal(text.slice(h.start,h.end),h.value);
});
test('Aadhaar label permits review despite uncertain OCR substitutions',()=>{
 const hits=detect('Your Aadhaar Number: 94OI 8O24 3O17');
 assert.ok(hits.some(x=>x.category==='AADHAAR_OCR_REVIEW'));
});


test('academic subject/course labels are not misclassified as personal names',()=>{
 const sample=[
  'Name of Subject/Course: Computer Science',
  'Name of the Course: BSc Information Technology',
  'Subject Name: Mathematics',
  'Name of Subject: Physics',
  'Course: Engineering',
 ].join('\n');
 assert.equal(detect(sample).filter(f=>f.category==='PERSON_NAME_REVIEW').length,0);
});
test('personal labels and relationship names remain reviewable with accurate source offsets',()=>{
 const sample='Name: Fictional Student\nName of Student: Fictional Learner\nAccount Holder: Fictional Owner\nS/O Fictional Guardian';
 const results=detect(sample).filter(f=>f.category==='PERSON_NAME_REVIEW');
 assert.equal(results.length,4);
 for(const hit of results)assert.equal(sample.slice(hit.start,hit.end),hit.value);
});
test('Kannada-labelled and mixed-script passwords are high-risk without unrelated prose matches',()=>{
 const samples=['ಪಾಸ್‌ವರ್ಡ್: Demo_Only!2026','ಪಾಸ್ವರ್ಡ್: Test-9876','ಗುಪ್ತಪದ: Example@1234','ತಾತ್ಕಾಲಿಕ ಪಾಸ್‌ವರ್ಡ್: FakeKey456'];
 for(const input of samples){
  const hits=detect(input).filter(f=>f.category==='CREDENTIAL_OR_SECRET');
  assert.equal(hits.length,1,'A labelled Kannada credential must be reviewable');
  assert.equal(hits[0].risk,'CRITICAL');
  assert.equal(input.slice(hits[0].start,hits[0].end),hits[0].value);
 }
 assert.equal(detect('ಪಾಸ್‌ವರ್ಡ್: [REDACTED]').filter(f=>f.category==='CREDENTIAL_OR_SECRET').length,0);
 assert.equal(detect('ಸಾಮಾನ್ಯ ಮಾಹಿತಿಯ ಬಗ್ಗೆ ಚರ್ಚೆ.').filter(f=>f.category==='CREDENTIAL_OR_SECRET').length,0);
});

test('judge profile distinguishes 16-digit Aadhaar-labelled field, VID, bank and student IDs',()=>{
 const sample='Aadhaar Number: 1234 5678 9012 3456\nVID: 1234 5678 9012 3456\nBank Account: 1234567890123456\nStudent ID: 1234567890123456';
 const hits=detect(sample,'judge');
 const judge=hits.filter(f=>f.category==='JUDGE_AADHAAR_FIELD_16'),vid=hits.filter(f=>f.category==='VIRTUAL_ID');
 assert.equal(judge.length,1);
 assert.equal(vid.length,1);
 assert.equal(sample.slice(judge[0].start,judge[0].end),judge[0].value);
 assert.equal(sample.slice(vid[0].start,vid[0].end),vid[0].value);
 assert.notEqual(judge[0].start,vid[0].start);
 assert.equal(hits.filter(f=>f.category==='INDIAN_MOBILE').length,0);
});
test('judge mode keeps official 12-digit Aadhaar for separate manual review',()=>{
 const hits=detect('Aadhaar: 1234 5678 9012','judge');
 assert.ok(hits.some(f=>f.category==='AADHAAR_STANDARD_12_REVIEW'));
 assert.ok(!hits.some(f=>f.category==='JUDGE_AADHAAR_FIELD_16'));
});
test('16-digit grouped Aadhaar does not also generate 12-digit Aadhaar findings',()=>{
 const hits=detect('Aadhaar Number: 1234 5678 9012 3456','judge');
 assert.equal(hits.filter(f=>f.category==='AADHAAR_STANDARD_12_REVIEW').length,0);
});
test('phone patterns must not extract substrings from invalid-length or VID fields',()=>{
 const hits=detect('Mobile: +91 9876543210\nPhone: 987654321\nPhone: 98765432101\nVID: 9876543210987654');
 assert.equal(hits.filter(f=>f.category==='INDIAN_MOBILE').length,1);
});
