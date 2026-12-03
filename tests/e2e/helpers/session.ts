// Oturumsuz tarayıcı durumu. Testler Türkçe arayüz metinleriyle yazıldığı için dil tercihi 'tr' (uygulamanın varsayılan
// dili 'en'; tarayıcıdaki tercih onu ezer). Sunucunun çizdiği HTML (SSR, JS'siz) yine varsayılan dilde gelir.
export const ORIGIN = 'http://localhost:5173';
export const NO_SESSION = { cookies: [], origins: [{ origin: ORIGIN, localStorage: [{ name: 'slc:lang', value: 'tr' }] }] };
