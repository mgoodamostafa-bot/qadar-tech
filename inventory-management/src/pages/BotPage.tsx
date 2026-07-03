import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input } from "../components/ui";
import { showToast } from "../components/Toast";
import { useApp } from "../context/AppContext";

export default function BotPage() {
  const { state } = useApp();
  const [waStatus, setWaStatus] = useState("disconnected");
  const [waQr, setWaQr] = useState<string | null>(null);
  const [isWaLoading, setIsWaLoading] = useState(false);

  const [tgToken, setTgToken] = useState("");
  const [isTgLoading, setIsTgLoading] = useState(false);
  const [tgStatus, setTgStatus] = useState("disconnected");

  const CHATBOT_API = "http://localhost:3001/api/bot";
  // The tenantId is the licenseKey
  const tenantId = localStorage.getItem("qedar-license-key") || "demo-tenant";

  const fetchWaStatus = async () => {
    try {
      const res = await fetch(`${CHATBOT_API}/whatsapp/status?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        setWaStatus(data.status);
        setWaQr(data.qr);
      }
    } catch (err) {
      console.error("Failed to fetch WA status", err);
    }
  };

  const fetchTgStatus = async () => {
    try {
      const res = await fetch(`${CHATBOT_API}/telegram/status?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        setTgStatus(data.status);
        if (data.token && !tgToken) {
          setTgToken(data.token);
        }
      }
    } catch (err) {
      console.error("Failed to fetch TG status", err);
    }
  };

  useEffect(() => {
    fetchWaStatus();
    fetchTgStatus();
    const interval = setInterval(() => {
      fetchWaStatus();
      fetchTgStatus();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleWhatsApp = async (action: "start" | "stop") => {
    setIsWaLoading(true);
    try {
      const res = await fetch(`${CHATBOT_API}/whatsapp/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, action })
      });
      if (res.ok) {
        showToast("success", action === "start" ? "جاري تشغيل الواتساب..." : "تم إيقاف الواتساب");
        fetchWaStatus();
      } else {
        const errorData = await res.json();
        showToast("error", errorData.error || "حدث خطأ");
      }
    } catch (err) {
      showToast("error", "تعذر الاتصال بخادم البوت");
    }
    setIsWaLoading(false);
  };

  const toggleTelegram = async (action: "start" | "stop") => {
    if (action === "start" && !tgToken) {
      showToast("error", "يرجى إدخال التوكن أولاً");
      return;
    }
    setIsTgLoading(true);
    try {
      const res = await fetch(`${CHATBOT_API}/telegram/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, action, botToken: tgToken })
      });
      if (res.ok) {
        showToast("success", action === "start" ? "تم تشغيل بوت التليجرام بنجاح" : "تم إيقاف بوت التليجرام");
        fetchTgStatus();
      } else {
        const errorData = await res.json();
        showToast("error", errorData.error || "حدث خطأ");
      }
    } catch (err) {
      showToast("error", "تعذر الاتصال بخادم البوت");
    }
    setIsTgLoading(false);
  };

  return (
    <div className="space-y-6">
      <Card padding="md">
        <CardHeader className="p-0 mb-6">
          <CardTitle>مساعد واتساب الآلي (Chatbot)</CardTitle>
          <CardDescription>
            اربط رقم الواتساب الخاص بالمتجر للرد الآلي على استفسارات العملاء وإرسال الفواتير.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 space-y-4">
          <div className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full ${waStatus === 'connected' ? 'bg-emerald-500' : waStatus === 'qr_ready' ? 'bg-amber-500' : waStatus === 'connecting' ? 'bg-cyan-500 animate-pulse' : 'bg-rose-500'}`}></div>
            <span className="font-semibold text-sm">الحالة: {waStatus === 'connected' ? 'متصل' : waStatus === 'qr_ready' ? 'في انتظار مسح الكود' : waStatus === 'connecting' ? 'جاري التحضير...' : 'غير متصل'}</span>
          </div>

          {waStatus === 'disconnected' && (
            <Button onClick={() => toggleWhatsApp('start')} isLoading={isWaLoading}>
              توليد كود الربط (QR)
            </Button>
          )}

          {waStatus === 'connecting' && (
            <Button isLoading={true} disabled>
              جاري تجهيز البوت...
            </Button>
          )}

          {waStatus === 'qr_ready' && waQr && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">افتح تطبيق الواتساب في هاتفك، اختر الأجهزة المرتبطة، ثم امسح هذا الكود:</p>
              {/* Simple generic QR renderer, replace with qrcode.react if available */}
              <div className="bg-white p-4 inline-block rounded-xl">
                 <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(waQr)}`} alt="WhatsApp QR" className="w-48 h-48" />
              </div>
            </div>
          )}

          {waStatus === 'connected' && (
            <Button onClick={() => toggleWhatsApp('stop')} variant="danger" isLoading={isWaLoading}>
              فصل الواتساب
            </Button>
          )}
        </CardContent>
      </Card>

      <Card padding="md">
        <CardHeader className="p-0 mb-6">
          <CardTitle>مساعد تليجرام الآلي</CardTitle>
          <CardDescription>
            اربط بوت تليجرام من BotFather للرد الآلي وإرسال الإشعارات.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 space-y-4">
          <div className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full ${tgStatus === 'connected' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
            <span className="font-semibold text-sm">الحالة: {tgStatus === 'connected' ? 'متصل ويعمل' : 'غير متصل'}</span>
          </div>

          <Input 
            label="توكن البوت (Bot Token)" 
            value={tgToken} 
            onChange={(e) => setTgToken(e.target.value)} 
            placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
            dir="ltr"
            className="text-left font-mono"
            disabled={tgStatus === 'connected'}
          />
          <div className="flex gap-4">
            {tgStatus === 'disconnected' && (
              <Button onClick={() => toggleTelegram('start')} isLoading={isTgLoading}>
                تشغيل البوت
              </Button>
            )}
            {tgStatus === 'connected' && (
              <Button onClick={() => toggleTelegram('stop')} variant="danger" isLoading={isTgLoading}>
                إيقاف البوت
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
