import test from 'node:test';
import assert from 'node:assert/strict';
import {isVirtualId,selectableFinding,selectableFindingIds} from '../src/selection-policy.ts';
const findings=[
 {id:'a',category:'JUDGE_AADHAAR_FIELD_16'},
 {id:'v',category:'VIRTUAL_ID'},
 {id:'bank',category:'BANK_ACCOUNT_CANDIDATE'},
 {id:'legacy',category:'AADHAAR_VIRTUAL_ID'},
 {id:'ocr',category:'UNREADABLE_PAGE_REVIEW'}
];
test('both modern and legacy VID categories are never selectable',()=>{
 assert.equal(isVirtualId(findings[1]),true);
 assert.equal(isVirtualId(findings[3]),true);
 assert.equal(selectableFinding(findings[1]),false);
 assert.equal(selectableFinding(findings[3]),false);
});
test('all bulk shortcuts select Aadhaar and other findings, but exclude VID',()=>{
 assert.deepEqual(selectableFindingIds(findings),['a','bank','ocr']);
});
test('VID protection is independent of case/whitespace of imported category',()=>{
 assert.equal(isVirtualId({category:' virtual_id '}),true);
});
