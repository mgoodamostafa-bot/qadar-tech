const http = require('http');
const { exec } = require('child_process');
const url = require('url');

const server = http.createServer((req, res) => {
  // Add CORS headers to allow browser dashboard to talk to localhost:5005
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  
  if (parsedUrl.pathname === '/deploy') {
    const projectId = parsedUrl.query.projectId;
    if (!projectId) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'معرف المشروع مطلوب' }));
      return;
    }

    console.log(`[Auto-Deploy] بدء عملية البناء والرفع للمشروع: ${projectId}...`);
    
    // Command to build and deploy to the client's hosting project
    const command = `npm run build && npx firebase deploy --project ${projectId} --only hosting,firestore`;
    
    exec(command, (error, stdout, stderr) => {
      // Print stdout and stderr to the console so the developer can see them
      console.log(stdout);
      if (error) {
        console.error(`[Auto-Deploy] خطأ أثناء الرفع:`, error.message);
        console.error(`[Auto-Deploy] تفاصيل الخطأ (stderr):`, stderr);
        
        // Return a clean error and full stderr detail
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ 
          error: 'فشل بناء أو رفع المشروع.', 
          details: stderr || error.message 
        }));
        return;
      }
      console.log(`[Auto-Deploy] تم الرفع بنجاح للمشروع: ${projectId}`);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: true, log: stdout }));
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

const PORT = 5005;
server.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(` خادم المساعد للرفع التلقائي يعمل الآن على: http://localhost:${PORT}`);
  console.log(` لتفعيل ميزة الرفع التلقائي بنقرة واحدة من لوحة التحكم، اترك هذه النافذة مفتوحة.`);
  console.log(`================================================================`);
});
