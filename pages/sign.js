// 1. إعداد الاتصال بـ Supabase
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 2. التقاط نموذج التسجيل
const trainerSignupForm = document.getElementById("trainerSignupForm");

if (trainerSignupForm) {
  trainerSignupForm.addEventListener("submit", async (e) => {
    e.preventDefault(); // منع إعادة تحميل الصفحة

    const submitBtn = trainerSignupForm.querySelector(".submit-btn");

    // 3. قراءة القيم من المدخلات
    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const specialty = document.getElementById("specialty").value;
    const experience = document.getElementById("experience").value;
    const certifications = document
      .getElementById("certifications")
      .value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const acceptTerms = document.getElementById("acceptTerms").checked;

    // 4. التحققات الأساسية (Validation)
    if (!acceptTerms) {
      alert("يرجى الموافقة على شروط وسياسات المنصة للمتابعة.");
      return;
    }

    if (password !== confirmPassword) {
      alert("كلمتا المرور غير متطابقتين!");
      return;
    }

    if (password.length < 6) {
      alert("كلمة المرور يجب أن تكون 6 خانات على الأقل.");
      return;
    }

    try {
      // تغيير حالة الزر لمنع الضغط المكرر
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "جاري إرسال الطلب...";
      }

      // -------------------------------------------------------------
      // أ. إنشاء الحساب في نظام الأمان (auth.users)
      // -------------------------------------------------------------
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email,
        password: password,
      });

      if (authError) throw authError;

      const user = authData.user;

      if (!user) {
        throw new Error("حدث خطأ غير متوقع أثناء إنشاء الحساب.");
      }

      // -------------------------------------------------------------
      // ب. رفع كامل بيانات المدرب إلى جدول (trainers)
      // -------------------------------------------------------------
      const { error: trainerError } = await supabase.from("trainers").insert([
        {
          trainer_id: user.id,
          full_name: fullName,
          email: email,
          phone: phone,
          specialty: specialty,
          experience_years: parseInt(experience) || 0,
          certifications: certifications,
        },
      ]);

      if (trainerError) throw trainerError;

      // -------------------------------------------------------------
      // ج. معالجة التنبيه بنجاح العملية (التحقق من تأكيد الإيميل)
      // -------------------------------------------------------------
      // إذا كان Confirm Email مفعلاً، فإن session ستكون null
      if (!authData.session) {
        alert(
          "تم إنشاء الحساب بنجاح! ✉️\n\nلقد أرسلنا رابط التأكيد إلى بريدك الإلكتروني (" +
            email +
            "). يرجى فتح بريدك والضغط على الرابط لتفعيل حسابك قبل تسجيل الدخول.",
        );
      } else {
        alert("تم تقديم طلب إنشاء الحساب بنجاح! 🏋️‍♂️🎉");
      }

      // تفريغ الحقول وإعادة الزر
      trainerSignupForm.reset();
      window.location.href = "../index.html";
    } catch (error) {
      console.error("حدث خطأ أثناء التسجيل:", error);
      const errorMsg =
        error.error_description || error.message || JSON.stringify(error);
      alert("خطأ في التسجيل: " + errorMsg);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "تقديم طلب إنشاء حساب";
      }
    }
  });
}
