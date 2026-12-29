type AnalyticsWindow = Window & {
 dataLayer?: unknown[];
 gtag?: (...args: unknown[]) => void;
 [key: `ga-disable-${string}`]: boolean | undefined;
};

const scriptId = 'swaram-ga4';
const lastPage=new WeakMap<Window,string>();
const consent = (allowed: boolean) => ({
 analytics_storage: allowed ? 'granted' : 'denied',
 ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
});

export function applyAnalyticsConsent(allowed: boolean, id?: string, host: Window = window, doc: Document = document) {
 if (!id || !/^G-[A-Z0-9]+$/.test(id)) return;
 const analytics = host as AnalyticsWindow;
 const enabled = allowed && host.navigator.doNotTrack !== '1';
 const disableKey = `ga-disable-${id}` as const;
 const loaded = Boolean(doc.getElementById(scriptId));
 analytics[disableKey] = !enabled;
 if (!enabled) {
  if (loaded) analytics.gtag?.('consent', 'update', consent(false));
  return;
 }
 const location = host.location.origin + host.location.pathname;
 if (loaded) {
  analytics.gtag?.('consent', 'update', consent(true));
  if(lastPage.get(host)!==location){analytics.gtag?.('event', 'page_view', {page_location:location,page_referrer:'',send_to:id});lastPage.set(host,location)}
  return;
 }
 analytics.dataLayer = analytics.dataLayer || [];
 analytics.gtag = function () { analytics.dataLayer!.push(arguments) };
 analytics.gtag('consent', 'default', consent(false));
 analytics.gtag('consent', 'update', consent(true));
 analytics.gtag('js', new Date());
 analytics.gtag('config', id, {
  send_page_view: false, allow_google_signals: false,
  allow_ad_personalization_signals: false, page_location: location, page_referrer: '',
 });
 analytics.gtag('event', 'page_view', { page_location: location, page_referrer: '', send_to: id });
 lastPage.set(host,location);
 const script = doc.createElement('script');
 script.id = scriptId;
 script.async = true;
 script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
 doc.head.append(script);
}
