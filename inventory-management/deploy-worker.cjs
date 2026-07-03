const { execSync } = require('child_process');
const path = require('path');

console.log('\x1b[36m%s\x1b[0m', '🚀 Qedar Subdomain Proxy — Deployment Script');
console.log('');

const workerDir = path.join(__dirname, 'cloudflare-worker');

try {
  // 1. التحقق من تثبيت wrangler
  console.log('\x1b[33m%s\x1b[0m', '1. التحقق من Wrangler CLI...');
  try {
    execSync('npx wrangler --version', { stdio: 'pipe' });
    console.log('\x1b[32m%s\x1b[0m', '   ✓ Wrangler موجود');
  } catch {
    console.log('\x1b[33m%s\x1b[0m', '   ⟳ جاري تثبيت Wrangler...');
    execSync('npm install -g wrangler', { stdio: 'inherit' });
  }

  // 2. Deploy Worker
  console.log('');
  console.log('\x1b[33m%s\x1b[0m', '2. جاري رفع Worker إلى Cloudflare...');
  execSync('npx wrangler deploy', { cwd: workerDir, stdio: 'inherit' });

  console.log('');
  console.log('\x1b[32m%s\x1b[0m', '═══════════════════════════════════════════════════');
  console.log('\x1b[32m%s\x1b[0m', '  ✅ تم رفع Subdomain Proxy بنجاح!');
  console.log('\x1b[32m%s\x1b[0m', '═══════════════════════════════════════════════════');
  console.log('');
  console.log('\x1b[36m%s\x1b[0m', '  الخطوات المتبقية في Cloudflare Dashboard:');
  console.log('\x1b[37m%s\x1b[0m', '  1. روح Workers & Pages → qedar-subdomain-proxy');
  console.log('\x1b[37m%s\x1b[0m', '  2. Settings → Triggers → Add Route');
  console.log('\x1b[37m%s\x1b[0m', '  3. Route: *.qedar.tech/*  |  Zone: qedar.tech');
  console.log('');
  console.log('\x1b[36m%s\x1b[0m', '  وفي DNS:');
  console.log('\x1b[37m%s\x1b[0m', '  أضف: *.qedar.tech → CNAME → qedar.tech (Proxied ☁️)');
  console.log('');

} catch (error) {
  console.log('\x1b[31m%s\x1b[0m', '\n❌ حدث خطأ أثناء الرفع.');
  console.log('\x1b[31m%s\x1b[0m', '   تأكد من تسجيل الدخول: npx wrangler login');
  process.exit(1);
}
