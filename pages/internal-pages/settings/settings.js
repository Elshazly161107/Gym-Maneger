// 1. إعداد الاتصال بـ Supabase
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentTrainerId = null;
let currentTrainerEmail = null; // متغيّر لحفظ البريد الإلكتروني

document.addEventListener("DOMContentLoaded", async () => {
  // 1. التحقق من تسجيل الدخول
  const {
    data: { user },
    error,
  } = await supabaseClient.auth.getUser();

  if (error || !user) {
    window.location.href = "../../../index.html";
    return;
  }

  currentTrainerId = user.id;
  currentTrainerEmail = user.email; // حفظ البريد الإلكتروني للمستخدم الحالي

  // 2. تعبئة البريد الإلكتروني والبيانات الحالية
  const emailInput = document.getElementById("trainerEmail");
  if (emailInput) {
    emailInput.value = currentTrainerEmail || "";
  }

  await loadTrainerProfile();

  // 3. ربط الأحداث
  setupEventListeners();
});

// -------------------------------------------------------------
// 1. جلب بيانات المدرب الحالي من جدول trainers
// -------------------------------------------------------------
async function loadTrainerProfile() {
  try {
    const { data: trainer, error } = await supabaseClient
      .from("trainers")
      .select("full_name, phone")
      .eq("trainer_id", currentTrainerId)
      .single();

    if (error && error.code !== "PGRST116") throw error; // إهمال خطأ لا توجد صفوف إذا كان جديداً

    if (trainer) {
      const nameInput = document.getElementById("trainerName");
      const phoneInput = document.getElementById("trainerPhone");

      if (nameInput) nameInput.value = trainer.full_name || "";
      if (phoneInput) phoneInput.value = trainer.phone || "";
    }
  } catch (err) {
    console.error("خطأ في جلب بيانات المدرب:", err.message);
  }
}

// -------------------------------------------------------------
// 2. تحديث البيانات الشخصية
// -------------------------------------------------------------
async function handleUpdateProfile(e) {
  e.preventDefault();
  const saveBtn = document.getElementById("saveProfileBtn");

  const fullName = document.getElementById("trainerName").value.trim();
  const phone = document.getElementById("trainerPhone").value.trim();

  try {
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = "جاري الحفظ...";
    }

    // إرسال email لتجنب خطأ null value in column "email"
    const { error } = await supabaseClient.from("trainers").upsert({
      trainer_id: currentTrainerId,
      email: currentTrainerEmail,
      full_name: fullName,
      phone: phone,
    });

    if (error) throw error;

    alert("تم تحديث البيانات الشخصية بنجاح! 🎉");
  } catch (err) {
    alert("حدث خطأ أثناء التحديث: " + err.message);
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> حفظ التغيرات`;
    }
  }
}

// -------------------------------------------------------------
// 3. تغيير كلمة المرور الآمن عبر التحقق من كلمة المرور الحالية
// -------------------------------------------------------------
async function handleUpdatePassword(e) {
  e.preventDefault();
  const saveBtn = document.getElementById("savePasswordBtn");

  const currentPassword = document.getElementById("currentPassword").value;
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // 1. التحقق من تطابق كلمتي المرور الجديدتين
  if (newPassword !== confirmPassword) {
    alert("كلمتا المرور الجديدتان غير متطابقتين!");
    return;
  }

  // 2. التحقق من أن كلمة المرور الجديدة ليست هي نفسها القديمة
  if (currentPassword === newPassword) {
    alert("كلمة المرور الجديدة يجب أن تكون مختلفة عن كلمة المرور الحالية!");
    return;
  }

  try {
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = "جاري التحقق والتحديث...";
    }

    // 3. إعادة تسجيل الدخول للتحقق من صحة كلمة المرور الحالية أولاً
    const { error: authError } = await supabaseClient.auth.signInWithPassword({
      email: currentTrainerEmail,
      password: currentPassword,
    });

    if (authError) {
      throw new Error("كلمة المرور الحالية غير صحيحة!");
    }

    // 4. التحديث بعد إثبات الملكية
    const { error: updateError } = await supabaseClient.auth.updateUser({
      password: newPassword,
    });

    if (updateError) throw updateError;

    alert("تم تحديث كلمة المرور بنجاح وبأمان! 🔒");
    document.getElementById("passwordForm").reset();
  } catch (err) {
    alert("خطأ: " + err.message);
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = `<i class="fa-solid fa-key"></i> تحديث كلمة المرور`;
    }
  }
}

// -------------------------------------------------------------
// 4. ربط النماذج والأحداث
// -------------------------------------------------------------
function setupEventListeners() {
  const profileForm = document.getElementById("profileForm");
  const passwordForm = document.getElementById("passwordForm");
  const logoutBtn = document.getElementById("logoutBtn");

  if (profileForm) {
    profileForm.addEventListener("submit", handleUpdateProfile);
  }

  if (passwordForm) {
    passwordForm.addEventListener("submit", handleUpdatePassword);
  }

  // تسجيل الخروج
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await supabaseClient.auth.signOut();
      window.location.href = "../../../index.html";
    });
  }
}
