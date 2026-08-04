// 1. إعداد الاتصال بـ Supabase
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const forgotPasswordForm = document.getElementById("forgotPasswordForm");
const successMessage = document.getElementById("successMessage");
const sendBtn = document.getElementById("sendBtn");

if (forgotPasswordForm) {
  forgotPasswordForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const emailInput = document.getElementById("resetEmail");
    const email = emailInput ? emailInput.value.trim() : "";

    if (!email) {
      alert("يرجى إدخال البريد الإلكتروني!");
      return;
    }

    try {
      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = "جاري الإرسال...";
      }

      // ✅ تم إضافة الشرطة المائلة / قبل اسم الصفحة
      const redirectUrl = window.location.origin + "/reset.html";

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });

      if (error) throw error;

      // إخفاء النموذج وإظهار رسالة النجاح
      forgotPasswordForm.style.display = "none";
      if (successMessage) {
        successMessage.style.display = "block";
      }
    } catch (error) {
      console.error("خطأ أثناء طلب استعادة كلمة المرور:", error);
      // ✅ معالجة استخراج نص الخطأ بشكل واضح ليتجنب إظهار {}
      const msg =
        error.error_description || error.message || "حدث خطأ أثناء الإرسال";
      alert("خطأ: " + msg);
    } finally {
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "إرسال رابط الاستعادة";
      }
    }
  });
}
