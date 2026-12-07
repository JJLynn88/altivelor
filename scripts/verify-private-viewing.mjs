import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const base = 'http://127.0.0.1:8480';
const browser = await chromium.launch({channel:'chrome'});
try {
  const buyer = await browser.newContext({baseURL:base, httpCredentials:{username:'buyer',password:process.env.TEST_BUYER_PASSWORD}});
  const page = await buyer.newPage();
  await page.goto('/');
  await page.getByRole('button',{name:'Decline',exact:true}).click({timeout:2500}).catch(()=>{});
  await page.getByRole('navigation',{name:'Explore Altivelor services'}).getByRole('link',{name:/Find your aircraft fit/}).click();
  await page.getByPlaceholder(/Search .*cities/).fill('Chicago');
  await page.getByRole('button',{name:/Chicago/}).first().click();
  await page.getByPlaceholder(/Add a destination/).fill('Miami');
  await page.getByRole('button',{name:/Miami/}).first().click();
  await page.getByRole('button',{name:'Find my aircraft'}).click();
  const compare = page.getByRole('button',{name:'Compare aircraft',exact:true});
  await compare.nth(0).click();
  await compare.nth(1).click();
  const comparisonLink = await page.getByRole('link',{name:'Compare 2 selected aircraft'}).getAttribute('href');
  assert.ok(comparisonLink);
  const comparison = await page.context().newPage();
  await comparison.goto(base+comparisonLink);
  await comparison.getByText('Comparing 2 aircraft side by side.').waitFor();
  await comparison.close();
  await page.getByRole('link',{name:'Explore Aircraft',exact:true}).first().click();
  await page.waitForURL('**/virtual-showroom/*');
  const aircraftId = new URL(page.url()).pathname.split('/').pop();
  await page.getByRole('button',{name:'Seated',exact:true}).first().click();
  const tour=page.locator('[data-cabin-tour]');
  await tour.getByRole('button',{name:'Ownership Intelligence',exact:true}).click();
  await tour.getByRole('link',{name:'Open ownership model'}).click();
  await page.waitForURL('**/ownership-intelligence**');
  const model = page.getByLabel('Aircraft', { exact: true });
  await model.waitFor();
  assert.equal(await model.inputValue(), aircraftId);
  assert.match(await page.getByLabel('Home airport or market').inputValue(), /Chicago/i);
  await page.getByText('Mission Studio preliminary screening', { exact: false }).waitFor();
  const inputs = page.locator('details input[type=number]');
  for (const input of await inputs.all()) {
    const label = await input.evaluate(element => element.labels?.[0]?.textContent ?? '');
    if (!/^Personal flight hours/i.test(label)) await input.fill('0');
  }
  await page.getByLabel(/Aircraft purchase price/).fill('1000000');
  await page.getByLabel('Source or document').fill('Synthetic smoke assumptions');
  await page.getByLabel('Observation date').fill('2026-12-07');
  await page.getByLabel('Geographic applicability').fill('Chicago');
  await page.getByRole('button',{name:'Record amounts'}).click();
  await page.getByRole('heading',{name:'Cash and economic cost'}).waitFor();
  await page.getByRole('link',{name:'Return to aircraft showroom'}).click();
  await page.waitForURL('**/virtual-showroom/'+aircraftId);
  await tour.locator('[data-shortlist]').click();
  assert.equal(await tour.locator('[data-shortlist]').getAttribute('aria-pressed'),'true');
  const viewingTrigger = tour.locator('[data-private-viewing]');
  await viewingTrigger.click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({state:'hidden'});
  assert.equal(await viewingTrigger.evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Enter');
  const form=page.getByRole('dialog');
  await form.waitFor();
  await form.getByLabel('Name',{exact:true}).fill('Private journey test');
  await form.getByLabel('Email',{exact:true}).fill('journey@example.invalid');
  const response = page.waitForResponse(r=>r.url()===base+'/api/private-viewings' && r.request().method()==='POST');
  await form.getByRole('button',{name:'Submit for private review'}).click();
  const receipt=await response;
  assert.equal(receipt.status(),200);
  const {requestId}=await receipt.json();
  await form.getByText(new RegExp(requestId)).waitFor();
  const reviewer=await browser.newContext({httpCredentials:{username:'reviewer',password:process.env.TEST_REVIEWER_PASSWORD}});
  const inbox=await reviewer.request.get(base+'/api/private-viewings');
  assert.equal(inbox.status(),200);
  assert.ok((await inbox.json()).requests.some(r=>r.request_id===requestId && r.aircraft_id===aircraftId && r.submitted_by==='buyer'));
  const reviewPage=await reviewer.newPage();
  await reviewPage.goto(base+'/admin/private-viewings');
  const received=reviewPage.getByRole('listitem').filter({hasText:requestId});
  await received.getByText('Private journey test',{exact:true}).waitFor();
  await page.goto('/admin/private-viewings');
  await page.getByText('Sign in as an authorized staging reviewer to see these requests.').waitFor();
  assert.equal(await page.getByText('journey@example.invalid',{exact:true}).count(),0);
  console.log('Buyer journey and reviewer receipt verified for '+aircraftId);
  for (const role of ['owner','broker']) {
    await page.goto('/');
    await page.getByRole('navigation',{name:'Explore Altivelor services'}).getByRole('link',{name:/Sell an aircraft/}).click();
    const form = page.locator('main form');
    await form.getByPlaceholder('James',{exact:true}).fill('Staging');
    await form.getByPlaceholder('Harrison',{exact:true}).fill('Review');
    await form.getByPlaceholder('james@example.com').fill(role+'@example.invalid');
    await form.getByLabel('Seller role', { exact: false }).selectOption(role);
    if (role==='broker') await form.getByPlaceholder(/Describe the documentation establishing/).fill('Synthetic owner mandate for staging review only.');
    await form.getByLabel('Fill in manufacturer and model from the showroom').selectOption('g700');
    assert.equal(await form.getByPlaceholder('Gulfstream',{exact:true}).inputValue(),'Gulfstream');
    assert.equal(await form.getByPlaceholder('G500',{exact:true}).inputValue(),'G700');
    await form.getByPlaceholder('2021',{exact:true}).fill('2025');
    await form.getByPlaceholder('e.g. 71234').fill('SYNTHETIC-'+role);
    await form.getByPlaceholder('32000000').fill('1000000');
    await form.getByPlaceholder('United States',{exact:true}).last().fill('United States');
    await form.locator('#attest-authority').check();
    const syntheticPhoto = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 48;
      const drawing = canvas.getContext('2d');
      drawing.fillStyle = '#102039';
      drawing.fillRect(0, 0, 96, 48);
      drawing.fillStyle = '#f2e1ba';
      drawing.fillText('Synthetic', 10, 25);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await form.getByLabel('Select aircraft photos').setInputFiles({
      name: 'synthetic-review.png', mimeType: 'image/png', buffer: Buffer.from(syntheticPhoto, 'base64'),
    });
    await form.getByLabel('I have permission to share these aircraft photos for review.').check();
    const mediaReceipt=page.waitForResponse(r=>r.url()===base+'/api/exchange/listings/photos');
    const receipt=page.waitForResponse(r=>r.url()===base+'/api/exchange/listings/submit');
    await form.locator('button[type=submit]').click();
    const media = await mediaReceipt;
    assert.equal(media.status(),201);
    const mediaReport = await media.json();
    assert.equal(mediaReport.photoCount,1);
    assert.equal(mediaReport.urls,undefined);
    assert.equal((await receipt).status(),200);
    const reference=await page.getByText(/ALT-L-[0-9]+/).first().textContent();
    const id=Number(reference.match(/ALT-L-(\d+)/)[1]);
    const listingInbox=await reviewer.request.get(base+'/api/private-review/listings');
    assert.equal(listingInbox.status(),200);
    assert.ok((await listingInbox.json()).listings.some(l=>l.id===id && l.seller_role===role && l.status==='pending_review'));
    const eventUrl = base+'/api/private-review/listings/'+id+'/events';
    const note = 'Synthetic '+role+' evidence check';
    const denied = await buyer.request.post(eventUrl, {
      headers: { 'X-Review-Identity': 'reviewer' },
      data: { action: 'evidence_requested', note },
    });
    assert.equal(denied.status(), 403);
    assert.equal((await reviewer.request.post(eventUrl, {
      data: { action: 'approved', note },
    })).status(), 400);
    await reviewPage.reload();
    const listing = reviewPage.getByRole('listitem').filter({ has: reviewPage.getByText('ALT-L-'+id+' · '+role, { exact: true }) });
    await listing.getByLabel('Private review note').fill(note);
    const action = role === 'owner' ? 'evidence_requested' : 'scope_reviewed';
    await listing.getByLabel('Review action').selectOption(action);
    await listing.getByRole('button', { name: 'Save review' }).click();
    await listing.getByText('Review recorded.', { exact: true }).waitFor();
    const refreshed = await reviewer.request.get(base+'/api/private-review/listings');
    assert.equal(refreshed.status(), 200);
    const saved = (await refreshed.json()).listings.find(l => l.id === id);
    assert.deepEqual([saved?.review_action, saved?.review_note, saved?.status], [action, note, 'pending_review']);
    await reviewPage.reload();
    await listing.getByTestId('latest-listing-review').waitFor();
    assert.ok((await listing.getByTestId('latest-listing-review').textContent()).includes(note));
    console.log(role+' submission and reviewer action verified');
  }
  if (process.env.REVIEW_SCREENSHOTS_DIR) {
    for (const [name, width] of [['desktop', 1440], ['tablet', 768], ['mobile', 390]]) {
      await reviewPage.setViewportSize({ width, height: 900 });
      const hasOverflow = await reviewPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(hasOverflow, false, name+' viewport has horizontal overflow');
      await reviewPage.screenshot({ path: process.env.REVIEW_SCREENSHOTS_DIR+'/'+name+'.png', fullPage: true });
    }
  }
} finally {await browser.close();}
