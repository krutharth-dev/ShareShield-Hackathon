import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({acceptDownloads:true});
try{
 await page.goto('http://127.0.0.1:4174/app',{waitUntil:'networkidle'});
 await page.locator('input[type="file"]').setInputFiles({
   name:'fictional-identity.txt',mimeType:'text/plain',
   buffer:Buffer.from('Name: Sample Person\nEmail: fictional@example.test\nPassword: DummySecret4829\nStudent ID: TEST2026A\n')
 });
 await page.getByRole('button',{name:/Analyze pending files/}).click();
 await page.locator('.finding-card').first().waitFor({timeout:20000});
 assert.ok(await page.locator('.finding-card').count()>=3,'Expected email/password/student-ID candidates');
 await page.getByRole('button',{name:'Redact & verify export'}).click();
 await page.locator('.report').waitFor({timeout:20000});
 const status=(await page.locator('.report-heading h2').textContent())?.trim()??'';
 assert.equal(status,'SCOPED CLEAR','Text-only synthetic output should pass configured checks');
 const downloadEvent=page.waitForEvent('download');
 await page.getByRole('link',{name:/Download scoped-checked file/}).click();
 const download=await downloadEvent;
 const file=await download.path();
 assert.ok(file,'Downloaded export must exist');
 const exported=(await readFile(file)).toString('utf8');
 assert.ok(exported.includes('[REDACTED]'),'Redaction placeholders required');
 for(const secret of ['fictional@example.test','DummySecret4829','TEST2026A'])
   assert.ok(!exported.includes(secret),'Downloaded export must not contain '+secret);
 console.log('PASS browser redaction and reopened downloaded-file inspection');
 await page.getByRole('button',{name:'Clear selection'}).click();
 await page.getByRole('button',{name:'Redact & verify export'}).click();
 await page.locator('.report').waitFor({timeout:20000});
 const unsafe=(await page.locator('.report-heading h2').textContent())?.trim()??'';
 assert.notEqual(unsafe,'SCOPED CLEAR','Export with zero approved redactions must not be safe');
 console.log('PASS browser zero-selection cannot clear');
}finally{await page.close();await browser.close();}
