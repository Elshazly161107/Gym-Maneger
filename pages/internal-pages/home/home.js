// 1. إعداد الاتصال بـ Supabase
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 2. عند تحميل الصفحة، ابدأ بتنفيذ المهام
document.addEventListener("DOMContentLoaded", async () => {
  // أ. التحقق من وجود مدرب مسجل الدخول حالياً
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    // إذا لم يكن مسجل دخوله، توجيهه لصفحة الدخول
    window.location.href = "../index.html";
    return;
  }

  const trainerId = user.id;

  // ب. تنفيذ جلب البيانات بالتوازي لسرعة الأداء
  await Promise.all([
    loadTrainerProfile(trainerId),
    loadDashboardStats(trainerId),
    loadRecentPlayers(trainerId),
    loadExpiringSubscriptions(trainerId),
  ]);

  // ج. تفعيل زر تسجيل الخروج
  setupLogout();
});

// -------------------------------------------------------------
// 1. جلب اسم وبيانات المدرب
// -------------------------------------------------------------
async function loadTrainerProfile(trainerId) {
  try {
    const { data: trainer, error } = await supabase
      .from("trainers")
      .select("full_name")
      .eq("trainer_id", trainerId)
      .single();

    if (error) throw error;

    if (trainer) {
      document.getElementById("trainerName").textContent = trainer.full_name;
      document.getElementById("headerTrainerName").textContent =
        trainer.full_name;
    }
  } catch (err) {
    console.error("خطأ في جلب بيانات المدرب:", err.message);
  }
}

// -------------------------------------------------------------
// 2. حساب كروت الإحصائيات الأربعة
// -------------------------------------------------------------
async function loadDashboardStats(trainerId) {
  try {
    // إجمالي اللاعبين
    const { count: playersCount } = await supabase
      .from("players")
      .select("*", { count: "exact", head: true })
      .eq("trainer_id", trainerId);

    document.getElementById("totalPlayersCount").textContent =
      playersCount || 0;

    // الاشتراكات النشطة
    const { count: activeSubsCount } = await supabase
      .from("subscriptions")
      .select("*", { count: "exact", head: true })
      .eq("trainer_id", trainerId)
      .eq("status", "نشط");

    document.getElementById("activeSubscriptionsCount").textContent =
      activeSubsCount || 0;

    // الخطط التدريبية الفعالة
    const { count: plansCount } = await supabase
      .from("workout_plans")
      .select("*", { count: "exact", head: true })
      .eq("trainer_id", trainerId)
      .eq("is_active", true);

    document.getElementById("activePlansCount").textContent = plansCount || 0;

    // أرباح الشهر الحالي (مجموع المبالغ)
    const { data: subscriptions } = await supabase
      .from("subscriptions")
      .select("amount")
      .eq("trainer_id", trainerId);

    const totalRevenue = subscriptions
      ? subscriptions.reduce((sum, sub) => sum + Number(sub.amount), 0)
      : 0;
    document.getElementById("monthlyRevenue").textContent =
      `${totalRevenue.toLocaleString()} ج.م`;
  } catch (err) {
    console.error("خطأ في حساب الإحصائيات:", err.message);
  }
}

// -------------------------------------------------------------
// 3. جلب أحدث 5 لاعبين مضافين
// -------------------------------------------------------------
async function loadRecentPlayers(trainerId) {
  const tableBody = document.getElementById("recentPlayersTable");

  try {
    const { data: players, error } = await supabase
      .from("players")
      .select("full_name, phone, fitness_goal, joined_at")
      .eq("trainer_id", trainerId)
      .order("joined_at", { ascending: false })
      .limit(5);

    if (error) throw error;

    if (!players || players.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="4" class="loading-td">لا يوجد لاعبين مضافين حتى الآن.</td></tr>`;
      return;
    }

    tableBody.innerHTML = players
      .map((player) => {
        const date = new Date(player.joined_at).toLocaleDateString("ar-EG");
        return `
                <tr>
                    <td><strong>${player.full_name}</strong></td>
                    <td>${player.phone || "غير محدد"}</td>
                    <td>${player.fitness_goal || "عام"}</td>
                    <td>${date}</td>
                </tr>
            `;
      })
      .join("");
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="4" class="loading-td" style="color:#ef4444;">حدث خطأ أثناء تحميل البيانات</td></tr>`;
  }
}

// -------------------------------------------------------------
// 4. جلب الاشتراكات الموشكة على الانتهاء
// -------------------------------------------------------------
async function loadExpiringSubscriptions(trainerId) {
  const tableBody = document.getElementById("expiringSubscriptionsTable");

  try {
    // نأخذ الاشتراكات ونربطها مع اسم اللاعب
    const { data: subs, error } = await supabase
      .from("subscriptions")
      .select("end_date, status, players(full_name)")
      .eq("trainer_id", trainerId)
      .order("end_date", { ascending: true })
      .limit(5);

    if (error) throw error;

    if (!subs || subs.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="3" class="loading-td">لا توجد اشتراكات تنتهي قريباً.</td></tr>`;
      return;
    }

    tableBody.innerHTML = subs
      .map((sub) => {
        const endDate = new Date(sub.end_date).toLocaleDateString("ar-EG");
        let badgeClass = "active";

        if (sub.status === "منتهي") badgeClass = "expired";
        else if (sub.status === "ملغى") badgeClass = "warning";

        return `
                <tr>
                    <td><strong>${sub.players?.full_name || "لاعب محذوف"}</strong></td>
                    <td>${endDate}</td>
                    <td><span class="badge ${badgeClass}">${sub.status}</span></td>
                </tr>
            `;
      })
      .join("");
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="3" class="loading-td" style="color:#ef4444;">حدث خطأ أثناء تحميل البيانات</td></tr>`;
  }
}

// -------------------------------------------------------------
// 5. زر تسجيل الخروج
// -------------------------------------------------------------
function setupLogout() {
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      const confirmLogout = confirm("هل أنت تأكد من تسجيل الخروج؟");
      if (confirmLogout) {
        await supabase.auth.signOut();
        window.location.href = "../../../index.html";
      }
    });
  }
}
