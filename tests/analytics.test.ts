import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyAnalyticsConsent} from '../src/lib/analytics.ts';

function fixture() {
 const scripts: Array<{id?: string; src?: string}> = [];
 const host = {navigator: {doNotTrack: null}, location: {origin: 'https://example.test', pathname: '/privacy', search: '?private=1', hash: '#secret'}} as unknown as Window & {dataLayer?: IArguments[]; 'ga-disable-G-TEST'?: boolean};
 const doc = {getElementById: (id: string) => scripts.find(s => s.id === id), createElement: () => ({}), head: {append: (script: object) => scripts.push(script)}} as unknown as Document;
 return {host, doc, scripts, commands: () => (host.dataLayer || []).map(args => Array.from(args))};
}

test('GA4 never loads until consent and cannot load an invalid ID', () => {
 const {host, doc, scripts} = fixture();
 applyAnalyticsConsent(false, 'G-TEST', host, doc);
 applyAnalyticsConsent(true, 'https://evil.example', host, doc);
 assert.equal(scripts.length, 0);
 assert.equal(host.dataLayer, undefined);
});
test('GA4 sends sanitized page view after consent and honors withdrawal', () => {
 const {host, doc, scripts, commands} = fixture();
 applyAnalyticsConsent(true, 'G-TEST', host, doc);
 assert.equal(scripts.length, 1);
 assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-TEST');
 assert.deepEqual(commands()[0], ['consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'}]);
 assert.deepEqual(commands().find(c => c[0] === 'event'), ['event','page_view',{page_location:'https://example.test/privacy',page_referrer:'',send_to:'G-TEST'}]);
 applyAnalyticsConsent(false, 'G-TEST', host, doc);
 assert.equal(host['ga-disable-G-TEST'], true);
 assert.equal((commands().at(-1)?.[2] as {analytics_storage:string}).analytics_storage, 'denied');
 applyAnalyticsConsent(true, 'G-TEST', host, doc);
 assert.equal(host['ga-disable-G-TEST'], false);
 assert.equal(scripts.length, 1);
 assert.equal(commands().filter(c => c[0] === 'event').length, 1);
});

 test('consented client navigation emits a sanitized page view only for new paths',()=>{
 const {host,doc,commands}=fixture();
 applyAnalyticsConsent(true,'G-TEST',host,doc);
 Object.assign(host.location,{pathname:'/songs',search:'?item=sensitive'});
 applyAnalyticsConsent(true,'G-TEST',host,doc);applyAnalyticsConsent(true,'G-TEST',host,doc);
 const pages=commands().filter(c=>c[0]==='event');assert.equal(pages.length,2);
 assert.deepEqual(pages[1],['event','page_view',{page_location:'https://example.test/songs',page_referrer:'',send_to:'G-TEST'}]);
 });
