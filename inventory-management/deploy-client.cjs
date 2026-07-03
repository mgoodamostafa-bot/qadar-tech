const { execSync } = require('child_process');

const projectId = process.argv[2];

if (!projectId) {
  console.log('\x1b[31m%s\x1b[0m', 'خطأ: يرجى كتابة معرف المشروع (Project ID) الخاص بالعميل.');
  console.log('مثال التشغيل: node deploy-client.js test-968ef');
  process.exit(1);
}

try {
  console.log('\x1b[36m%s\x1b[0m', `1. جاري بناء النظام وإنتاج ملفات الويب (npm run build)...`);
  execSync('npm run build', { stdio: 'inherit' });

  console.log('\x1b[36m%s\x1b[0m', `2. جاري رفع الكود وتحديث استضافة العميل وقواعد البيانات (${projectId})...`);
  execSync(`npx firebase deploy --project ${projectId} --only hosting,firestore`, { stdio: 'inherit' });

  console.log('\x1b[32m%s\x1b[0m', `\n✓ تم الرفع والربط بنجاح! الرابط الآن جاهز للعمل: https://${projectId}.web.app`);
} catch (error) {
  console.log('\x1b[31m%s\x1b[0m', '\nحدث خطأ أثناء عملية البناء أو الرفع. تأكد من صحة معرف المشروع وتسجيل الدخول في Firebase CLI.');
}
