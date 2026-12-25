import { test, expect } from '@playwright/test';
import { fixture } from './fixture.mjs';

test.use({ channel: process.env.BROWSER_CHANNEL || 'chrome' });

test('school fundraiser history across breakpoints', async ({page},info)=>{
  const site=await fixture();
  try {
    await page.goto(site.url);
    await page.getByLabel('Setup key').fill(site.key);
    await page.getByLabel('Organization name').fill('North County Student Fundraisers');
    await page.getByLabel('First chapter').fill('Westside High School');
    await page.getByRole('button',{name:'Continue'}).click();
    await page.getByLabel('Full name').fill('Avery Lee');
    await page.getByLabel('Personal email').fill('avery@example.org');
    await page.getByLabel('Password',{exact:true}).fill('Example-password1');
    await page.getByLabel('Confirm password').fill('Example-password1');
    await page.getByRole('button',{name:'Finish setup'}).click();
    const csrf=await page.locator('input[name="csrf"]').first().inputValue();
    for (const [activity,day,hours,minutes,action] of [
      ['Community bake sale',10,3,30,'approve'],['Volunteer orientation',12,1,0,'approve'],
      ['Donation drive',13,2,45,'approve'],['Poster design',15,1,30,'pending'],['Weekend outreach',17,0,45,'draft']
    ]) {
      const id=crypto.randomUUID();
      const result=await page.request.post(site.url+'/hours/'+id,{form:{
        csrf,revision:0,activity,description:'School fundraiser',date:'2025-05-'+day,hours,minutes,
        action:action==='draft'?'draft':'submit',
      },maxRedirects:0});
      expect(result.status()).toBe(303);
      if(action==='approve') {
        const reply=await page.request.post(site.url+'/records/'+id,{form:{csrf,revision:1,action},maxRedirects:0});
        expect(reply.status()).toBe(303);
      }
    }
    await page.reload();
    await page.reload();
    await expect(page.locator('.totals')).toContainText('7 h 15 min');
    await expect(page.locator('.totals')).toContainText('1 h 30 min');
    await expect(page.locator('.log tbody tr')).toHaveCount(5);
    await expect(page.locator('details')).toHaveCount(0);
    await page.evaluate(()=>document.fonts.ready);
    for(const width of [1440,1280,1024,961,960,768,390,320]){
      await page.setViewportSize({width,height:width>1000?1050:850});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
      expect(await page.locator('.log a.plain').evaluateAll(links=>links.every(a=>
        a.offsetHeight<48 && a.scrollWidth<=a.clientWidth
      ))).toBeTruthy();
      if([1440,1024,390].includes(width)) await page.screenshot({path:info.outputPath('overview-'+width+'.png')});
    }
    await page.setViewportSize({width:768,height:950});
    await page.addStyleTag({content:'html {font-size:200%}'});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await page.goto(site.url+'/hours');
    await page.getByRole('row',{name:/Poster design/}).getByRole('link',{name:'Edit'}).click();
    await page.getByLabel('Minutes',{exact:true}).fill('40');
    await page.getByRole('button',{name:'Save changes'}).click();
    await expect(page.locator('.totals')).toContainText('1 h 40 min');
    await page.getByRole('row',{name:/Poster design/}).getByRole('button',{name:'Delete submission'}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Delete submission'}).click();
    await expect(page.locator('.totals')).toContainText('0 h 0 min');
    await expect(page.locator('.totals')).toContainText('7 h 15 min');
  } finally {
    await page.close();
    await site.cleanup();
  }
});

test('set up and sign back in across screen sizes', async ({ page }, info) => {
  const site = await fixture();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  async function inspect(name) {
    await expect(page.locator('h1')).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.screenshot({ path: info.outputPath(name + '.png'), fullPage: true });
  }
  try {
    await page.goto(site.url);
    await inspect('desktop');
    await page.setViewportSize({ width: 375, height: 820 });
    await inspect('mobile');
    await page.getByLabel('Setup key').fill('invalid');
    await page.getByLabel('Organization name').fill('North County Food Pantry');
    await page.getByLabel('First chapter').fill('Central');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('First chapter')).toHaveValue('Central');
    await page.getByLabel('Setup key').fill(site.key);
    await page.getByRole('button', { name: 'Continue' }).click();
    await inspect('operator');
    await page.getByLabel('Full name').fill('Jordan');
    await page.getByLabel('Personal email').fill('jordan@example.org');
    const password = page.getByLabel('Password', { exact: true });
    const confirmation = page.getByLabel('Confirm password', { exact: true });
    const checks = page.locator('#requirements .met');
    await expect(page.getByText(/Do not use a school-issued email/)).toBeVisible();
    await expect(page.locator('#requirements b')).toHaveText(['×','×','×','×']);
    await password.fill('Example-password');
    await expect(checks).toHaveCount(3);
    await password.fill('Example-password1');
    await expect(checks).toHaveCount(4);
    await page.getByRole('button', { name: 'Show password', exact: true }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(confirmation).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await confirmation.fill('Example-password2');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await expect(page.locator('#match')).toHaveText('Passwords do not match.');
    await confirmation.fill('Example-password1');
    await password.fill('Example-password');
    await expect(checks).toHaveCount(3);
    await expect(page.locator('#match')).toHaveText('Passwords do not match.');
    await password.fill('Example-password1');
    await expect(page.locator('#match')).toHaveText('Passwords match.');
    await page.setViewportSize({ width: 1280, height: 900 });
    await inspect('matching');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await expect(page.getByRole('banner').getByText('Central', { exact: true })).toBeVisible();
    await inspect('home');
    await page.getByText('Sign out').click();
    await page.getByLabel('Personal email').fill('jordan@example.org');
    await expect(confirmation).toHaveCount(0);
    await expect(page.locator('#requirements')).toHaveCount(0);
    await password.fill('Example-password1');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await password.press('Enter');
    await page.getByRole('button',{name:'Manage chapters'}).click();
    await expect(page.getByRole('heading', {name:'Chapters'})).toBeVisible();
    const code = await page.locator('code').innerText();
    await page.keyboard.press('Escape');
    await page.getByText('Sign out').click();
    await page.getByText('Join with a chapter code').click();
    await page.setViewportSize({ width: 320, height: 780 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.getByLabel('Chapter join code').fill(code);
    await page.getByLabel('Full name').fill('Maya');
    await page.getByLabel('Personal email').fill('maya@example.org');
    await password.fill('Pantry-Volunteer2');
    await confirmation.fill('Pantry-Volunteer2');
    await page.getByRole('button', { name: 'Show confirmation password' }).click();
    await expect(confirmation).toHaveAttribute('type', 'text');
    await expect(password).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hide confirmation password' }).click();
    await inspect('member');
    await page.getByRole('button', { name: 'Join a chapter' }).click();
    await expect(page.getByText('Membership confirmed')).toBeVisible();
    await page.getByRole('link',{name:'My hours',exact:true}).click();
    await expect(page.getByText('No hours recorded yet.')).toBeVisible();
    await expect(page.getByRole('link',{name:'Members'})).toHaveCount(0);
    await inspect('ledger');
    await page.getByText('Log hours').click();
    await page.route('**/hours/*', route => route.abort(), {times:1});
    await page.getByLabel('Activity',{exact:true}).fill('Paused work');
    await expect(page.getByRole('status')).toContainText('Could not confirm save');
    await expect(page.getByLabel('Activity',{exact:true})).toHaveValue('Paused work');
    await page.getByLabel('Activity',{exact:true}).fill('Paused work resumed');
    await expect(page.getByRole('status')).toContainText('Draft saved');
    await page.getByRole('button',{name:'Delete draft'}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Delete draft'}).click();
    await expect(page.getByRole('status')).toHaveText('Entry deleted.');
    await page.reload();
    await expect(page.getByText('No hours recorded yet.')).toBeVisible();
    await page.getByText('Log hours').click();
    await page.getByLabel('Activity',{exact:true}).fill('Fundraiser '+ 'A'.repeat(120));
    await page.getByLabel('Minutes',{exact:true}).fill('12');
    await page.getByLabel('Description').fill('Packing donations');
    await page.getByText('Submit for review').click();
    await inspect('long-title');
    await page.getByRole('button',{name:'Delete submission'}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Delete submission'}).click();
    await expect(page.getByRole('status')).toHaveText('Entry deleted.');
    await page.reload();
    await expect(page.getByText('No hours recorded yet.')).toBeVisible();
    await page.getByText('Log hours').click();
    await page.getByLabel('Activity').fill('Pantry sorting');
    await expect(page.getByRole('status')).toContainText('Draft saved');
    await page.reload();
    await expect(page.getByLabel('Activity')).toHaveValue('Pantry sorting');
    await page.getByText('Start and end').click();
    await page.getByLabel('Start time').fill('14:08');
    await page.getByLabel('End time').fill('15:25');
    await page.getByLabel('Description').fill('Sorted fresh produce');
    await inspect('entry');
    await page.setViewportSize({width:1280,height:900});
    await inspect('entry-wide');
    await page.setViewportSize({width:320,height:780});
    await page.getByText('Submit for review').click();
    await expect(page.locator('.summary')).toContainText('1 h 17 min');
    await inspect('pending');
    await page.setViewportSize({width:1280,height:850});
    await page.emulateMedia({colorScheme:'light'});
    await page.getByRole('link',{name:'Home'}).click();
    await inspect('populated');
    await page.getByRole('button',{name:'Delete submission'}).click();
    await inspect('confirmation');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button',{name:'Delete submission'})).toBeFocused();
    await page.setViewportSize({width:320,height:780});
    await page.emulateMedia({colorScheme:'dark'});
    await page.getByText('Sign out').click();
    await page.getByText('Forgot password?').click();
    await expect(page.getByText(/Email recovery is off/)).toBeVisible();
    await page.getByText('Back to sign in').click();
    await page.getByLabel('Personal email').fill('jordan@example.org');
    await password.fill('Example-password1');
    await password.press('Enter');
    await page.getByRole('link',{ name:'Review',exact:true }).click();
    await inspect('queue');
    await page.getByRole('searchbox').fill('Maya');
    await page.getByRole('button',{name:'Filter'}).click();
    await page.getByRole('link',{name:'Pantry sorting'}).press('Enter');
    await inspect('record');
    await page.getByLabel('New private note').fill('Ask at the desk');
    await page.getByRole('button',{name:'Add private note'}).click();
    await page.getByRole('button',{name:'Edit note'}).click();
    await page.getByLabel('Private note for reviewers').fill('Verified with desk');
    await page.getByRole('button',{name:'Save note'}).click();
    await expect(page.locator('.note .prose').first()).toHaveText('Verified with desk');
    await page.setViewportSize({width:1440,height:940});
    await page.getByRole('button',{name:/Switch light/}).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme','light');
    await inspect('review-wide');
    await page.getByRole('button',{name:'Delete note'}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Delete note'}).click();
    await page.reload();
    await expect(page.locator('.note')).toHaveCount(0);
    await page.getByRole('link',{name:'Review hours'}).click();
    await expect(page.getByRole('searchbox')).toHaveValue('maya');
    await page.getByRole('link',{name:'Pantry sorting'}).click();
    await page.getByRole('button',{name:'Approve',exact:true}).click();
    await page.getByRole('button',{name:'Approve · 77 min'}).click();
    await expect(page.locator('.page-title .badge')).toHaveText('approved');
    await page.getByRole('link',{ name:'Members' }).click();
    await page.getByRole('searchbox').fill('Maya');
    await expect(page.getByText('jordan@example.org')).not.toBeVisible();
    await page.getByRole('button',{name:'Change role'}).click();
    await page.getByRole('radio',{name:/Organization officer/}).check();
    await inspect('role');
    await page.getByText('Save role').click();
    await expect(page.getByRole('status')).toContainText('Role updated');
    await inspect('roster');
    await page.setViewportSize({width:768,height:980});
    await inspect('roster-tablet');
    await page.getByRole('link',{name:'Home'}).click();
    await page.getByRole('link',{name:'Settings',exact:true}).click();
    await page.setViewportSize({width:1280,height:900});
    await inspect('settings-wide');
    await page.setViewportSize({width:320,height:780});
    await page.getByLabel('Organization name').fill('Community pantry');
    await page.getByText('Save settings').click();
    await expect(page.getByRole('status')).toContainText('settings saved');
    await page.getByText('Transfer server ownership').click();
    await inspect('settings');
    await page.getByLabel('New server operator').selectOption({index:1});
    await password.fill('Example-password1');
    await page.getByText('Confirm ownership transfer').click();
    await expect(page.getByRole('status')).toContainText('Operator transferred');
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await site.cleanup();
  }
});
