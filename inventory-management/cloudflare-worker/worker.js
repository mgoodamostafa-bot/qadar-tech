/**
 * ============================================================
 *  Qedar Tech — Wildcard Subdomain Reverse Proxy Worker
 * ============================================================
 *  
 *  الحيلة البرمجية 🔥:
 *  أي subdomain (one.qedar.tech, mystore.qedar.tech, ...)
 *  يتحول تلقائياً إلى نفس تطبيق Firebase Hosting
 *  لكن المتصفح يشوف الـ subdomain الأصلي
 *  فالكود في useSubdomain.ts يكتشف اسم المتجر ويربطه أوتوماتيك
 *
 *  مثال:
 *    one.qedar.tech  →  Worker يجيب المحتوى من Firebase  →  المتصفح يشوف one.qedar.tech
 *    useSubdomain يقرأ "one" من window.location.hostname
 *    يبحث في centralDb عن المتجر اللي storeDomain = "one"
 *    يربطه تلقائياً ✅
 */

// ===================== الإعدادات =====================
const FIREBASE_HOST = 'm-gg-7c988.web.app';       // رابط Firebase Hosting
const ROOT_DOMAIN   = 'qedar.tech';                // الدومين الرئيسي
const SKIP_SUBDOMAINS = ['www', 'mail', 'ftp', 'api', 'admin', 'cpanel', 'webmail'];

// ===================== Worker =====================
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname;

    // ---- 1. استخراج الـ subdomain ----
    const subdomain = extractSubdomain(hostname);

    // لو مفيش subdomain أو ده subdomain نظام (www, mail...) → مرّره بدون تدخل
    if (!subdomain || SKIP_SUBDOMAINS.includes(subdomain)) {
      return fetch(request);
    }

    // ---- 2. بناء الرابط الجديد لـ Firebase ----
    const firebaseUrl = new URL(url);
    firebaseUrl.hostname = FIREBASE_HOST;
    firebaseUrl.protocol = 'https:';
    // لا نغير الـ path — نفس المسار يروح لـ Firebase

    // ---- 3. جلب المحتوى من Firebase مع دعم الـ Edge Cache ----
    const cache = caches.default;
    const cacheKey = new Request(firebaseUrl.toString(), request);
    let response;

    // فحص هل الطلب لملف ثابت (صور، سكريبتات، خطوط)
    const isStaticAsset = url.pathname.startsWith('/assets/') || /\.(png|jpg|jpeg|gif|svg|ico|woff2?|ttf|eot|js|css)$/i.test(url.pathname);

    // لو الطلب GET وملف ثابت، نحاول نجيبه من الـ Cache بتاع Cloudflare الأول
    if (request.method === 'GET' && isStaticAsset) {
      response = await cache.match(cacheKey);
    }

    // لو مفيش نسخة في الـ Cache، نجيبه من Firebase
    if (!response) {
      const firebaseRequest = new Request(firebaseUrl.toString(), {
        method: request.method,
        headers: buildHeaders(request.headers),
        body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
        redirect: 'manual',
      });
      
      response = await fetch(firebaseRequest);

      // لو الملف ثابت والرد سليم، نحفظه في الـ Cache للمرات الجاية
      if (request.method === 'GET' && isStaticAsset && response.status === 200) {
        response = new Response(response.body, response);
        response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
    }

    // ---- 4. التعامل مع الـ Redirects من Firebase ----
    if ([301, 302, 307, 308].includes(response.status)) {
      const location = response.headers.get('Location');
      if (location) {
        // لو Firebase بيعمل redirect لنفسه، نرجع الـ redirect للـ subdomain الأصلي
        const redirectUrl = new URL(location, firebaseUrl);
        if (redirectUrl.hostname === FIREBASE_HOST) {
          redirectUrl.hostname = hostname;
          redirectUrl.protocol = url.protocol;
        }
        return Response.redirect(redirectUrl.toString(), response.status);
      }
    }

    // ---- 5. بناء الـ Response الجديد ----
    const newHeaders = new Headers(response.headers);
    
    // حذف headers ممكن تسبب مشاكل
    newHeaders.delete('x-frame-options');
    
    // إضافة Security headers
    newHeaders.set('X-Proxied-By', 'Qedar-Worker');
    newHeaders.set('X-Qedar-Store', subdomain);
    
    // CORS — لو بتحتاج Firebase APIs من الـ subdomain
    newHeaders.set('Access-Control-Allow-Origin', '*');

    // ---- 6. Cache ذكي للأداء ----
    const cacheControl = getCacheControl(url.pathname);
    if (cacheControl) {
      newHeaders.set('Cache-Control', cacheControl);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders,
    });
  },
};

// ===================== Helper Functions =====================

/**
 * استخراج الـ subdomain من الـ hostname
 * one.qedar.tech → "one"
 * www.qedar.tech → "www" (سيتم تخطيه)
 * qedar.tech → null
 */
function extractSubdomain(hostname) {
  // حالة: xxx.qedar.tech
  if (hostname.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = hostname.replace(`.${ROOT_DOMAIN}`, '');
    // تأكد إنه subdomain بسيط (مش nested)
    if (sub && !sub.includes('.')) {
      return sub.toLowerCase();
    }
  }
  return null;
}

/**
 * بناء headers جديدة للـ request لـ Firebase
 * مع تغيير الـ Host header لـ Firebase
 */
function buildHeaders(originalHeaders) {
  const headers = new Headers(originalHeaders);
  headers.set('Host', FIREBASE_HOST);
  headers.set('X-Forwarded-Host', originalHeaders.get('Host') || '');
  headers.set('X-Real-IP', originalHeaders.get('CF-Connecting-IP') || '');
  // حذف headers ممكن تسبب مشاكل مع Firebase
  headers.delete('cf-connecting-ip');
  headers.delete('cf-ipcountry');
  headers.delete('cf-ray');
  headers.delete('cf-visitor');
  return headers;
}

/**
 * Cache Control ذكي:
 * - الملفات الثابتة (JS, CSS, images) → Cache طويل (لأن Vite بيعمل hash في اسم الملف)
 * - index.html → No Cache (عشان التحديثات تظهر فوراً)
 * - باقي المسارات → Short Cache
 */
function getCacheControl(pathname) {
  // ملفات الـ assets اللي ليها hash
  if (pathname.startsWith('/assets/')) {
    return 'public, max-age=31536000, immutable';  // سنة كاملة
  }
  // صور وملفات ثابتة
  if (/\.(png|jpg|jpeg|gif|svg|ico|woff2?|ttf|eot)$/i.test(pathname)) {
    return 'public, max-age=86400';  // يوم
  }
  // index.html و SPA routes
  if (pathname === '/' || pathname === '/index.html' || !pathname.includes('.')) {
    return 'no-cache, no-store, must-revalidate';
  }
  // JS/CSS files
  if (/\.(js|css)$/i.test(pathname)) {
    return 'public, max-age=31536000, immutable';
  }
  return null;
}
