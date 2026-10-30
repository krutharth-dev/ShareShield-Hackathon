import test from 'node:test';
import assert from 'node:assert/strict';
import {qrExportStatus} from '../src/verification-policy.ts';
import {verificationStatus} from '../src/detection.ts';

test('unsupported QR scan cannot mark an image/PDF export clear',()=>{
 const state=qrExportStatus(null);
 assert.equal(state,'incomplete');
 assert.equal(verificationStatus(0,state==='incomplete'),'UNVERIFIED');
});
test('zero decoded QR codes is not proof no encoded data remain',()=>{
 const state=qrExportStatus(0);
 assert.equal(state,'incomplete');
 assert.equal(verificationStatus(0,state==='incomplete'),'UNVERIFIED');
});
test('new QR detection on exported pixels flags a residual exposure',()=>{
 const state=qrExportStatus(1);
 assert.equal(state,'failed');
 assert.equal(verificationStatus(1,true),'FLAG');
});
test('invalid detection results are rejected',()=>{
 assert.throws(()=>qrExportStatus(-1),/Invalid/);
 assert.throws(()=>qrExportStatus(1.5),/Invalid/);
});
