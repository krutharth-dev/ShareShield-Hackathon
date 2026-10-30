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

test('detects Aadhaar virtual ID separately',()=>{assert.ok(detect('VID : 9107 2702 3707 5395').some(x=>x.category==='AADHAAR_VIRTUAL_ID'));});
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
