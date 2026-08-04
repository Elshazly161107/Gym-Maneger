let rememberMeBtn = document.querySelector(
  ".remember-me input[type='checkbox']",
);
let logEmailIn = document.querySelector("input[type='email']");
let logPassIn = document.querySelector("input[type='password']");
rememberMeBtn.addEventListener("change", (e) => {
  if (e.target.checked) {
    localStorage.setItem("remEmail", logEmailIn.value);
    localStorage.setItem("remPass", logPassIn.value);
    localStorage.setItem("remChecked", "true");
  } else {
    localStorage.removeItem("remEmail");
    localStorage.removeItem("remPass");
    localStorage.removeItem("remChecked");
  }
});
if (
  logEmailIn.value === "" &&
  logPassIn.value === "" &&
  localStorage.getItem("remEmail") &&
  localStorage.getItem("remPass")
) {
  logEmailIn.value = localStorage.getItem("remEmail");
  logPassIn.value = localStorage.getItem("remPass");
  if (localStorage.getItem("remChecked")) {
    rememberMeBtn.setAttribute("checked", "");
  } else {
    rememberMeBtn.removeAttribute("checked");
  }
}

//
//
//

// 1. إعداد الاتصال بـ Supabase (ضع بيانات مشروعك هنا)
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

document.addEventListener("DOMContentLoaded", () => {
  // 2. التقاط نموذج تسجيل الدخول بالـ ID
  const loginForm = document.getElementById("loginForm");

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault(); // منع الصفحة من إعادة التحميل

      // 3. قراءة القيم من Inputs الصفحات
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const submitBtn = loginForm.querySelector(".submit-btn");

      try {
        // تغيير نص زر الدخول مؤقتاً للتنبيه
        submitBtn.disabled = true;
        submitBtn.textContent = "جاري تسجيل الدخول...";

        // 4. تنفيذ طلب تسجيل الدخول عبر Supabase Auth
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email,
          password: password,
        });

        if (error) throw error;

        // 5. عند نجاح تسجيل الدخول: التوجيه مباشرة إلى الصفحة الرئيسية (home.html)
        window.location.href = "pages/internal-pages/home/home.html";
      } catch (error) {
        console.error("خطأ في تسجيل الدخول:", error.message);

        // إعادة الزر لحالته الطبيعية
        submitBtn.disabled = false;
        submitBtn.textContent = "تسجيل الدخول";

        // إظهار رسائل خطأ واضحة باللغة العربية
        if (error.message.includes("Invalid login credentials")) {
          alert("البريد الإلكتروني أو كلمة المرور غير صحيحة!");
        } else {
          alert("حدث خطأ أثناء تسجيل الدخول: " + error.message);
        }
      }
    });
  }
});
