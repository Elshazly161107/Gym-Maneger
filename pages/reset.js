// 1. إعداد الاتصال بـ Supabase
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const resetPasswordForm = document.getElementById("resetPasswordForm");
const saveBtn = document.getElementById("saveNewPasswordBtn");

if (resetPasswordForm) {
  resetPasswordForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const newPassword = document.getElementById("newPassword").value;
    const confirmNewPassword =
      document.getElementById("confirmNewPassword").value;

    if (newPassword !== confirmNewPassword) {
      alert("كلمتا المرور غير متطابقتين!");
      return;
    }

    if (newPassword.length < 6) {
      alert("كلمة المرور يجب أن تكون 6 خانات على الأقل.");
      return;
    }

    try {
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "جاري الحفظ...";
      }

      // تحديث كلمة المرور للمستخدم الحالي صاحب الرابط
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      alert(
        "تم تغيير كلمة المرور بنجاح! 🔒 يمكنك الآن تسجيل الدخول بكودك الجديد.",
      );
      window.location.href = "../index.html";
    } catch (error) {
      console.error("خطأ أثناء تعيين كلمة المرور الجديدة:", error.message);
      alert("خطأ: " + error.message);
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = "حفظ كلمة المرور الجديدة";
      }
    }
  });
}
