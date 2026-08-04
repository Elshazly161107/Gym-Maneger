const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentTrainerId = null;
let allPlans = [];
let allPlanExercises = [];
let currentSelectedPlan = null;

// =============================================================
// 🏋️‍♂️ 1. مكتبة تمارين الجيم الشاملة والموحدة
// =============================================================
const GYM_EXERCISES_LIBRARY = {
  "عضلات الصدر (Chest)": [
    "بنش برس مستوي بالبار",
    "بنش برس مائل بالبار",
    "تجميع مستوي بالدمبلز",
    "تجميع مائل بالدمبلز",
    "جهاز الفراشة (Pec Deck)",
    "تقاطعات الكابل للصدر (Cable Crossover)",
    "الغرغرة / المتوازي للصدر (Dips)",
  ],
  "عضلات الظهر (Back)": [
    "سحب عالي بالكيبل (Lat Pulldown)",
    "سحب بار منحني (Barbell Row)",
    "سحب أرضي بالكابيل (Seated Cable Row)",
    "سحب دمبل فردي (Dumbbell Row)",
    "ديدليفت (Deadlift)",
    "عقلة (Pull-ups)",
  ],
  "عضلات الأكتاف (Shoulders)": [
    "ضغط أكتاف بالدمبلز (Dumbbell Press)",
    "ضغط أكتاف عالي بالبار (Overhead Press)",
    "رفرفة جانبي بالدمبلز (Lateral Raise)",
    "رفرفة خلفي بالكابل / جهاز",
    "سحب للذقن بالبار (Upright Row)",
    "شراجز بالدمبلز (Shrugs)",
  ],
  "عضلات الذراعين (Arms)": [
    "تبادل بايسبس بالدمبلز",
    "بايسبس كيرل بالبار الزيجزاك",
    "بايسبس كابل مستقيم",
    "ترايسبس دفع بالكيبل (Pushdown)",
    "ترايسبس فوق الرأس بالدمبل",
    "ترايسبس بار مائل (Skullcrusher)",
  ],
  "عضلات الأرجل (Legs)": [
    "سكوات بالبار (Squat)",
    "جهاز دفع الأرجل (Leg Press)",
    "جهاز رفرفة أرجل أمامي (Leg Extension)",
    "جهاز ثني أرجل خلفي (Leg Curl)",
    "طعنات بالدمبلز (Lunges)",
    "سمانة واقف (Calf Raise)",
  ],
  "عضلات البطن والأصالة (Core)": [
    "طحن بطن (Crunches)",
    "رفع أرجل معلق (Leg Raise)",
    "بلانك (Plank)",
  ],
};

// =============================================================
// 🏋️‍♂️ 2. القوالب الجاهزة
// =============================================================
const PRESET_PROGRAMS = {
  PPL_6DAYS: [
    {
      day_index: 0,
      exercise_name: "بنش برس مستوي بالبار",
      sets: 4,
      reps: "8-10",
      rest_seconds: 90,
    },
    {
      day_index: 0,
      exercise_name: "تجميع مائل بالدمبلز",
      sets: 3,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 0,
      exercise_name: "ضغط أكتاف بالدمبلز (Dumbbell Press)",
      sets: 3,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 0,
      exercise_name: "ترايسبس دفع بالكيبل (Pushdown)",
      sets: 3,
      reps: "12",
      rest_seconds: 60,
    },

    {
      day_index: 1,
      exercise_name: "سحب عالي بالكيبل (Lat Pulldown)",
      sets: 4,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 1,
      exercise_name: "سحب بار منحني (Barbell Row)",
      sets: 3,
      reps: "8-10",
      rest_seconds: 90,
    },
    {
      day_index: 1,
      exercise_name: "تبادل بايسبس بالدمبلز",
      sets: 3,
      reps: "10-12",
      rest_seconds: 60,
    },

    {
      day_index: 2,
      exercise_name: "سكوات بالبار (Squat)",
      sets: 4,
      reps: "8-10",
      rest_seconds: 120,
    },
    {
      day_index: 2,
      exercise_name: "جهاز دفع الأرجل (Leg Press)",
      sets: 3,
      reps: "10-12",
      rest_seconds: 90,
    },
    {
      day_index: 2,
      exercise_name: "جهاز ثني أرجل خلفي (Leg Curl)",
      sets: 4,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 2,
      exercise_name: "سمانة واقف (Calf Raise)",
      sets: 4,
      reps: "15",
      rest_seconds: 45,
    },

    {
      day_index: 3,
      exercise_name: "بنش برس مائل بالبار",
      sets: 4,
      reps: "8-10",
      rest_seconds: 90,
    },
    {
      day_index: 3,
      exercise_name: "جهاز الفراشة (Pec Deck)",
      sets: 3,
      reps: "12-15",
      rest_seconds: 60,
    },
    {
      day_index: 3,
      exercise_name: "ضغط أكتاف عالي بالبار (Overhead Press)",
      sets: 3,
      reps: "8-10",
      rest_seconds: 90,
    },

    {
      day_index: 5,
      exercise_name: "ديدليفت (Deadlift)",
      sets: 3,
      reps: "6-8",
      rest_seconds: 120,
    },
    {
      day_index: 5,
      exercise_name: "سحب دمبل فردي (Dumbbell Row)",
      sets: 3,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 5,
      exercise_name: "طعنات بالدمبلز (Lunges)",
      sets: 3,
      reps: "12 لكل رجل",
      rest_seconds: 60,
    },
  ],

  ARNOLD_SPLIT: [
    {
      day_index: 0,
      exercise_name: "بنش برس مستوي بالبار",
      sets: 4,
      reps: "8-10",
      rest_seconds: 90,
    },
    {
      day_index: 0,
      exercise_name: "سحب عالي بالكيبل (Lat Pulldown)",
      sets: 4,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 0,
      exercise_name: "سحب بار منحني (Barbell Row)",
      sets: 3,
      reps: "8-10",
      rest_seconds: 90,
    },

    {
      day_index: 1,
      exercise_name: "ضغط أكتاف بالدمبلز (Dumbbell Press)",
      sets: 4,
      reps: "10",
      rest_seconds: 60,
    },
    {
      day_index: 1,
      exercise_name: "رفرفة جانبي بالدمبلز (Lateral Raise)",
      sets: 4,
      reps: "12-15",
      rest_seconds: 45,
    },
    {
      day_index: 1,
      exercise_name: "تبادل بايسبس بالدمبلز",
      sets: 3,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 1,
      exercise_name: "ترايسبس دفع بالكيبل (Pushdown)",
      sets: 3,
      reps: "10-12",
      rest_seconds: 60,
    },

    {
      day_index: 2,
      exercise_name: "سكوات بالبار (Squat)",
      sets: 4,
      reps: "8-10",
      rest_seconds: 120,
    },
    {
      day_index: 2,
      exercise_name: "جهاز دفع الأرجل (Leg Press)",
      sets: 3,
      reps: "10-12",
      rest_seconds: 90,
    },
    {
      day_index: 2,
      exercise_name: "جهاز ثني أرجل خلفي (Leg Curl)",
      sets: 4,
      reps: "12",
      rest_seconds: 60,
    },

    {
      day_index: 3,
      exercise_name: "تجميع مائل بالدمبلز",
      sets: 4,
      reps: "10",
      rest_seconds: 60,
    },
    {
      day_index: 3,
      exercise_name: "سحب أرضي بالكابيل (Seated Cable Row)",
      sets: 4,
      reps: "10",
      rest_seconds: 60,
    },

    {
      day_index: 5,
      exercise_name: "ضغط أكتاف عالي بالبار (Overhead Press)",
      sets: 3,
      reps: "8-10",
      rest_seconds: 90,
    },
    {
      day_index: 5,
      exercise_name: "بايسبس كيرل بالبار الزيجزاك",
      sets: 3,
      reps: "10",
      rest_seconds: 60,
    },
  ],

  UPPER_LOWER: [
    {
      day_index: 0,
      exercise_name: "بنش برس مستوي بالبار",
      sets: 4,
      reps: "8-10",
      rest_seconds: 90,
    },
    {
      day_index: 0,
      exercise_name: "سحب عالي بالكيبل (Lat Pulldown)",
      sets: 4,
      reps: "10-12",
      rest_seconds: 60,
    },
    {
      day_index: 0,
      exercise_name: "ضغط أكتاف بالدمبلز (Dumbbell Press)",
      sets: 3,
      reps: "10-12",
      rest_seconds: 60,
    },

    {
      day_index: 1,
      exercise_name: "سكوات بالبار (Squat)",
      sets: 4,
      reps: "8-10",
      rest_seconds: 120,
    },
    {
      day_index: 1,
      exercise_name: "جهاز دفع الأرجل (Leg Press)",
      sets: 3,
      reps: "10-12",
      rest_seconds: 90,
    },
    {
      day_index: 1,
      exercise_name: "سمانة واقف (Calf Raise)",
      sets: 4,
      reps: "15",
      rest_seconds: 45,
    },

    {
      day_index: 3,
      exercise_name: "بنش برس مائل بالبار",
      sets: 4,
      reps: "8-10",
      rest_seconds: 90,
    },
    {
      day_index: 3,
      exercise_name: "سحب بار منحني (Barbell Row)",
      sets: 4,
      reps: "8-10",
      rest_seconds: 90,
    },

    {
      day_index: 4,
      exercise_name: "ديدليفت (Deadlift)",
      sets: 4,
      reps: "6-8",
      rest_seconds: 120,
    },
    {
      day_index: 4,
      exercise_name: "طعنات بالدمبلز (Lunges)",
      sets: 3,
      reps: "10 لكل رجل",
      rest_seconds: 60,
    },
  ],

  FULL_BODY: [
    {
      day_index: 0,
      exercise_name: "سكوات بالبار (Squat)",
      sets: 3,
      reps: "10",
      rest_seconds: 90,
    },
    {
      day_index: 0,
      exercise_name: "بنش برس مستوي بالبار",
      sets: 3,
      reps: "10",
      rest_seconds: 60,
    },
    {
      day_index: 0,
      exercise_name: "سحب عالي بالكيبل (Lat Pulldown)",
      sets: 3,
      reps: "10",
      rest_seconds: 60,
    },

    {
      day_index: 2,
      exercise_name: "جهاز دفع الأرجل (Leg Press)",
      sets: 3,
      reps: "12",
      rest_seconds: 90,
    },
    {
      day_index: 2,
      exercise_name: "تجميع مائل بالدمبلز",
      sets: 3,
      reps: "10",
      rest_seconds: 60,
    },
    {
      day_index: 2,
      exercise_name: "سحب أرضي بالكابيل (Seated Cable Row)",
      sets: 3,
      reps: "10",
      rest_seconds: 60,
    },

    {
      day_index: 4,
      exercise_name: "ديدليفت (Deadlift)",
      sets: 3,
      reps: "8",
      rest_seconds: 120,
    },
    {
      day_index: 4,
      exercise_name: "جهاز الفراشة (Pec Deck)",
      sets: 3,
      reps: "12",
      rest_seconds: 60,
    },
    {
      day_index: 4,
      exercise_name: "رفرفة جانبي بالدمبلز (Lateral Raise)",
      sets: 4,
      reps: "15",
      rest_seconds: 45,
    },
  ],
};

const ARABIC_DAYS = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

document.addEventListener("DOMContentLoaded", async () => {
  const {
    data: { user },
    error,
  } = await supabaseClient.auth.getUser();

  if (error || !user) {
    window.location.href = "../index.html";
    return;
  }

  currentTrainerId = user.id;

  populateExercisesDropdown();
  await Promise.all([loadPlayersDropdown(), loadWorkoutPlans()]);

  setupEventListeners();
  setupLogout();
});

// -------------------------------------------------------------
// 📋 تعبئة القائمة المنسدلة للتمارين اليدوية
// -------------------------------------------------------------
function populateExercisesDropdown() {
  const select = document.getElementById("exSelect");
  if (!select) return;

  let html = `<option value="" disabled selected>-- اختر التمرين --</option>`;

  for (const [category, exercises] of Object.entries(GYM_EXERCISES_LIBRARY)) {
    html += `<optgroup label="${category}">`;
    exercises.forEach((ex) => {
      html += `<option value="${ex}">${ex}</option>`;
    });
    html += `</optgroup>`;
  }

  html += `<optgroup label="خيارات أخرى">`;
  html += `<option value="CUSTOM">-- تمرين آخر (إدخال يدوي) --</option>`;
  html += `</optgroup>`;

  select.innerHTML = html;
}

function formatDateWithDayName(dateObj) {
  const dayName = ARABIC_DAYS[dateObj.getDay()];
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
  const dd = String(dateObj.getDate()).padStart(2, "0");
  return {
    fullText: `${dayName} (${dd}/${mm}/${yyyy})`,
    isoDate: `${yyyy}-${mm}-${dd}`,
    dayName: dayName,
  };
}

async function handlePlayerChange() {
  const playerId = document.getElementById("planPlayerSelect").value;
  const startDateInput = document.getElementById("planStartDate");
  const endDateInput = document.getElementById("planEndDate");
  const infoBox = document.getElementById("subInfoNotice");

  if (!playerId) return;

  try {
    // 🔍 جلب الاشتراك النشط فقط (is_active = true أو status = 'active')
    const { data: activeSub, error } = await supabaseClient
      .from("subscriptions")
      .select("start_date, end_date, status")
      .eq("player_id", playerId)
      .eq("trainer_id", currentTrainerId)
      .eq("status", "نشط") // فلترة الاشتراك النشط حصراً
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (activeSub) {
      startDateInput.value = activeSub.start_date;
      endDateInput.value = activeSub.end_date;

      if (infoBox) {
        infoBox.style.display = "block";
        infoBox.style.backgroundColor = "rgba(14, 165, 233, 0.15)";
        infoBox.style.color = "#38bdf8";
        infoBox.style.border = "1px solid #0284c7";
        infoBox.innerHTML = `<i class="fa-solid fa-circle-check"></i> تم جلب تواريخ الاشتراك النشط: <strong>${activeSub.start_date}</strong> إلى <strong>${activeSub.end_date}</strong>`;
      }
    } else {
      // إذا لم يجد اشتراك نشط تنبيه بسيط
      if (infoBox) {
        infoBox.style.display = "block";
        infoBox.style.backgroundColor = "rgba(239, 68, 68, 0.15)";
        infoBox.style.color = "#f87171";
        infoBox.style.border = "1px solid #dc2626";
        infoBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> هذا اللاعب ليس لديه اشتراك نشط حالياً.`;
      }
      startDateInput.value = "";
      endDateInput.value = "";
    }
  } catch (err) {
    console.error("خطأ جلب الاشتراك النشط:", err.message);
  }
}

async function loadPlayersDropdown() {
  const select = document.getElementById("planPlayerSelect");
  try {
    // 🔍 جلب اللاعبين الذين لديهم سجل اشتراك في جدول subscriptions فقط
    const { data: activeSubscribers, error } = await supabaseClient
      .from("subscriptions")
      .select(
        `
        player_id,
        players!inner (player_id, full_name)
      `,
      )
      .eq("trainer_id", currentTrainerId);

    if (error) throw error;

    // 🧹 إزالة التكرار في حال كان للاعب أكثر من اشتراك مسجل
    const uniquePlayersMap = new Map();
    (activeSubscribers || []).forEach((sub) => {
      if (sub.players) {
        uniquePlayersMap.set(sub.players.player_id, sub.players.full_name);
      }
    });

    if (uniquePlayersMap.size === 0) {
      select.innerHTML = `<option value="" disabled selected>-- لا يوجد لاعبين مشتركين حالياً --</option>`;
      return;
    }

    let optionsHTML = `<option value="" disabled selected>-- اختر لاعب من المشتركين --</option>`;
    uniquePlayersMap.forEach((fullName, playerId) => {
      optionsHTML += `<option value="${playerId}">${fullName}</option>`;
    });

    select.innerHTML = optionsHTML;
  } catch (err) {
    console.error("خطأ جلب اللاعبين المشتركين:", err.message);
  }
}

async function loadWorkoutPlans() {
  try {
    const { data: plans, error } = await supabaseClient
      .from("workout_plans")
      .select(
        `
          plan_id,
          player_id,
          plan_name,
          start_date,
          end_date,
          is_active,
          players (full_name)
        `,
      )
      .eq("trainer_id", currentTrainerId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    allPlans = plans || [];
    renderPlansTable(allPlans);
  } catch (err) {
    console.error("خطأ جلب الخطط:", err.message);
  }
}

function renderPlansTable(plansList) {
  const tableBody = document.getElementById("plansTableBody");
  if (!tableBody) return;

  if (!plansList || plansList.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#a1a1aa;">لا توجد خطط تمارين مضافة.</td></tr>`;
    return;
  }

  tableBody.innerHTML = plansList
    .map((plan) => {
      const playerTitle = plan.players ? plan.players.full_name : "لاعب محذوف";
      const statusClass = plan.is_active ? "active" : "expired";
      const statusText = plan.is_active ? "نشطة" : "سابقة / غير نشطة";

      return `
        <tr>
            <td>
              <strong>${plan.plan_name}</strong><br>
              <small style="color:#a1a1aa;"><i class="fa-solid fa-user"></i> ${playerTitle}</small>
            </td>
            <td>${plan.start_date}</td>
            <td>${plan.end_date}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <div class="actions-btns">
                    <!-- أيقونة تقويم بسيطة للتمارين -->
                    <button class="action-btn edit" onclick="openExerciseDetails('${plan.plan_id}')" title="عرض جدول التمارين">
                        <i class="fa-solid fa-calendar-days"></i>
                    </button>
                    <!-- زر الحذف -->
                    <button class="action-btn delete" onclick="deletePlan('${plan.plan_id}')" title="حذف الخطة">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        </tr>
      `;
    })
    .join("");
}

async function openExerciseDetails(planId) {
  currentSelectedPlan = allPlans.find((p) => p.plan_id === planId);
  if (!currentSelectedPlan) return;

  document.getElementById("currentActivePlanId").value = planId;
  document.getElementById("detailsModalTitle").innerHTML =
    `<i class="fa-solid fa-calendar-week"></i> جدول: ${currentSelectedPlan.plan_name}`;

  buildDynamicWeeksDropdown(
    currentSelectedPlan.start_date,
    currentSelectedPlan.end_date,
  );

  document.getElementById("detailsModal").classList.add("active");
  await loadExercisesForPlan(planId);
}

function buildDynamicWeeksDropdown(startDateStr, endDateStr) {
  const weekSelect = document.getElementById("filterWeekSelect");
  if (!weekSelect) return;

  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  const diffTime = Math.abs(end - start);
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  const totalWeeks = Math.ceil(totalDays / 7);

  let optionsHTML = "";
  for (let w = 1; w <= totalWeeks; w++) {
    const isLast = w === totalWeeks;
    const daysInThisWeek = isLast && totalDays % 7 !== 0 ? totalDays % 7 : 7;
    optionsHTML += `<option value="${w}">الأسبوع ${w} (${daysInThisWeek} أيام)</option>`;
  }

  weekSelect.innerHTML = optionsHTML;
}

async function loadExercisesForPlan(planId) {
  try {
    const { data: details, error } = await supabaseClient
      .from("workout_details")
      .select("*")
      .eq("plan_id", planId);

    if (error) throw error;

    allPlanExercises = details || [];
    renderDynamicDaysGrid();
  } catch (err) {
    console.error("خطأ تحميل التفاصيل:", err.message);
  }
}

function renderDynamicDaysGrid() {
  const container = document.getElementById("daysGrid");
  const selectedWeek = parseInt(
    document.getElementById("filterWeekSelect").value || 1,
  );

  if (!container || !currentSelectedPlan) return;

  const startDate = new Date(currentSelectedPlan.start_date);
  const endDate = new Date(currentSelectedPlan.end_date);
  const weekStartOffset = (selectedWeek - 1) * 7;

  let daysHTML = "";

  for (let i = 0; i < 7; i++) {
    const currentDayDate = new Date(startDate);
    currentDayDate.setDate(startDate.getDate() + weekStartOffset + i);

    if (currentDayDate > endDate) break;

    const formatted = formatDateWithDayName(currentDayDate);

    const dayExercises = allPlanExercises.filter(
      (ex) =>
        ex.day_name === formatted.fullText &&
        String(ex.week_number || 1) === String(selectedWeek),
    );

    const exercisesHTML =
      dayExercises.length > 0
        ? dayExercises
            .map(
              (ex) => `
          <div class="ex-item">
            <div class="ex-info">
              <span class="ex-title">${ex.exercise_name}</span>
              <span class="ex-meta">${ex.sets} مجموعات × ${ex.reps} (راحة ${ex.rest_seconds}ث)</span>
            </div>
            <div class="ex-actions">
              <button class="btn-icon edit-ic" onclick="openExerciseModalForEdit('${ex.detail_id}')" title="تعديل"><i class="fa-solid fa-pen"></i></button>
              <button class="btn-icon" onclick="deleteExercise('${ex.detail_id}')" title="حذف"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
        `,
            )
            .join("")
        : `<span class="empty-day-msg">راحة / لا توجد تمارين</span>`;

    daysHTML += `
      <div class="day-card">
        <div class="day-card-header">
          <h4><i class="fa-solid fa-calendar-day"></i> ${formatted.fullText}</h4>
          <button class="add-ex-btn" onclick="openExerciseModalForAdd('${formatted.fullText}')"><i class="fa-solid fa-plus"></i> إضافة</button>
        </div>
        <div class="day-card-body">
          ${exercisesHTML}
        </div>
      </div>
    `;
  }

  container.innerHTML = daysHTML;
}

// -------------------------------------------------------------
// ⚡ تطبيق القوالب (مسح التمارين القديمة للأسبوع المختار أولاً)
// -------------------------------------------------------------
async function applyPresetToCurrentWeek(presetKey) {
  const planId = currentSelectedPlan.plan_id;
  const currentWeek = parseInt(
    document.getElementById("filterWeekSelect").value,
  );
  const presetData = PRESET_PROGRAMS[presetKey];

  if (!presetData) return;

  if (
    !confirm(
      `سيتم استبدال تمارين (الأسبوع ${currentWeek}) بالخطة الجديدة. هل تريد الاستمرار؟`,
    )
  )
    return;

  try {
    // 1. مسح أي تمارين قديمة لهذا الأسبوع
    const { error: deleteError } = await supabaseClient
      .from("workout_details")
      .delete()
      .eq("plan_id", planId)
      .eq("week_number", currentWeek);

    if (deleteError) throw deleteError;

    // 2. إدخال القالب الجديد
    const startDate = new Date(currentSelectedPlan.start_date);
    const endDate = new Date(currentSelectedPlan.end_date);
    const weekStartOffset = (currentWeek - 1) * 7;

    const payload = [];

    presetData.forEach((item) => {
      const targetDate = new Date(startDate);
      targetDate.setDate(
        startDate.getDate() + weekStartOffset + item.day_index,
      );

      if (targetDate <= endDate) {
        const formatted = formatDateWithDayName(targetDate);
        payload.push({
          plan_id: planId,
          week_number: currentWeek,
          day_name: formatted.fullText,
          exercise_name: item.exercise_name,
          sets: item.sets,
          reps: item.reps,
          rest_seconds: item.rest_seconds,
        });
      }
    });

    const { error: insertError } = await supabaseClient
      .from("workout_details")
      .insert(payload);
    if (insertError) throw insertError;

    await loadExercisesForPlan(planId);
  } catch (err) {
    alert("خطأ أثناء استبدال القالب: " + err.message);
  }
}

// -------------------------------------------------------------
// 📝 حفظ وإدارة الخطة والتمارين
// -------------------------------------------------------------
async function handleSavePlan(e) {
  e.preventDefault();
  const saveBtn = document.getElementById("savePlanBtn");

  const playerId = document.getElementById("planPlayerSelect").value;
  const planName = document.getElementById("planName").value.trim();
  const startDate = document.getElementById("planStartDate").value;
  const endDate = document.getElementById("planEndDate").value;

  try {
    saveBtn.disabled = true;

    // 🛑 1. إلغاء تنشيط أي خطة سابقة لنفس العميل أولاً
    const { error: deactivateError } = await supabaseClient
      .from("workout_plans")
      .update({ is_active: false })
      .eq("player_id", playerId)
      .eq("trainer_id", currentTrainerId)
      .eq("is_active", true);

    if (deactivateError) {
      console.error("تنبيه تحديث الخطة القديمة:", deactivateError.message);
    }

    // 🟢 2. إضافة الخطة الجديدة وتحديدها كـ نشطة
    const planData = {
      player_id: playerId,
      plan_name: planName,
      start_date: startDate,
      end_date: endDate,
      trainer_id: currentTrainerId,
      is_active: true,
    };

    const { data, error } = await supabaseClient
      .from("workout_plans")
      .insert([planData])
      .select();

    if (error) throw error;

    const createdPlan = data[0];
    closePlanModal();
    document.getElementById("addPlanForm").reset();
    await loadWorkoutPlans();

    if (createdPlan) {
      openExerciseDetails(createdPlan.plan_id);
    }
  } catch (err) {
    alert("حدث خطأ أثناء حفظ الخطة: " + err.message);
  } finally {
    saveBtn.disabled = false;
  }
}

function openExerciseModalForAdd(formattedDayText) {
  document.getElementById("modalEditingDetailId").value = "";
  document.getElementById("modalTargetDay").value = formattedDayText;

  const select = document.getElementById("exSelect");
  if (select) select.value = "";

  document.getElementById("customExGroup").style.display = "none";
  document.getElementById("customExName").value = "";
  document.getElementById("exSets").value = 3;
  document.getElementById("exReps").value = "10-12";
  document.getElementById("exRest").value = 60;

  document.getElementById("exModalTitle").innerHTML =
    `<i class="fa-solid fa-plus"></i> إضافة تمرين: ${formattedDayText}`;
  document.getElementById("exerciseFormModal").classList.add("active");
}

function openExerciseModalForEdit(detailId) {
  const exercise = allPlanExercises.find((ex) => ex.detail_id === detailId);
  if (!exercise) return;

  document.getElementById("modalEditingDetailId").value = detailId;
  document.getElementById("modalTargetDay").value = exercise.day_name;

  const select = document.getElementById("exSelect");
  const customGroup = document.getElementById("customExGroup");
  const customInput = document.getElementById("customExName");

  let existsInSelect = false;
  for (let option of select.options) {
    if (option.value === exercise.exercise_name) {
      existsInSelect = true;
      break;
    }
  }

  if (existsInSelect) {
    select.value = exercise.exercise_name;
    customGroup.style.display = "none";
    customInput.value = "";
  } else {
    select.value = "CUSTOM";
    customGroup.style.display = "block";
    customInput.value = exercise.exercise_name;
  }

  document.getElementById("exSets").value = exercise.sets || 3;
  document.getElementById("exReps").value = exercise.reps || "10-12";
  document.getElementById("exRest").value = exercise.rest_seconds || 60;

  document.getElementById("exModalTitle").innerHTML =
    `<i class="fa-solid fa-pen"></i> تعديل تمرين: ${exercise.day_name}`;
  document.getElementById("exerciseFormModal").classList.add("active");
}

async function handleSaveSingleExercise(e) {
  e.preventDefault();
  const planId = currentSelectedPlan.plan_id;
  const detailId = document.getElementById("modalEditingDetailId").value;
  const currentWeek = parseInt(
    document.getElementById("filterWeekSelect").value,
  );
  const targetDay = document.getElementById("modalTargetDay").value;

  const selectVal = document.getElementById("exSelect").value;
  const customVal = document.getElementById("customExName").value.trim();

  let finalExerciseName = selectVal;
  if (selectVal === "CUSTOM") {
    if (!customVal) {
      alert("يرجى كتابة اسم التمرين الخاص");
      return;
    }
    finalExerciseName = customVal;
  }

  if (!finalExerciseName) {
    alert("يرجى اختيار تمرين من القائمة");
    return;
  }

  const payload = {
    plan_id: planId,
    week_number: currentWeek,
    day_name: targetDay,
    exercise_name: finalExerciseName,
    sets: parseInt(document.getElementById("exSets").value),
    reps: document.getElementById("exReps").value.trim(),
    rest_seconds: parseInt(document.getElementById("exRest").value),
  };

  try {
    if (detailId) {
      const { error } = await supabaseClient
        .from("workout_details")
        .update(payload)
        .eq("detail_id", detailId);
      if (error) throw error;
    } else {
      const { error } = await supabaseClient
        .from("workout_details")
        .insert([payload]);
      if (error) throw error;
    }

    document.getElementById("exerciseFormModal").classList.remove("active");
    await loadExercisesForPlan(planId);
  } catch (err) {
    alert("حدث خطأ أثناء الحفظ: " + err.message);
  }
}

async function deleteExercise(detailId) {
  try {
    const { error } = await supabaseClient
      .from("workout_details")
      .delete()
      .eq("detail_id", detailId);
    if (error) throw error;
    await loadExercisesForPlan(currentSelectedPlan.plan_id);
  } catch (err) {
    alert("خطأ أثناء الحذف: " + err.message);
  }
}

async function deletePlan(planId) {
  if (!confirm("هل تريد حذف هذه الخطة بالكامل وكل تمارينها؟")) return;
  try {
    const { error } = await supabaseClient
      .from("workout_plans")
      .delete()
      .eq("plan_id", planId);
    if (error) throw error;
    await loadWorkoutPlans();
  } catch (err) {
    alert("خطأ بالحذف: " + err.message);
  }
}

function setupEventListeners() {
  document
    .getElementById("planPlayerSelect")
    ?.addEventListener("change", handlePlayerChange);
  document
    .getElementById("filterWeekSelect")
    ?.addEventListener("change", renderDynamicDaysGrid);

  document.getElementById("exSelect")?.addEventListener("change", (e) => {
    const customGroup = document.getElementById("customExGroup");
    if (e.target.value === "CUSTOM") {
      customGroup.style.display = "block";
    } else {
      customGroup.style.display = "none";
    }
  });

  document
    .getElementById("openAddPlanModalBtn")
    .addEventListener("click", () => {
      document.getElementById("addPlanForm").reset();
      document.getElementById("subInfoNotice").style.display = "none";
      document.getElementById("addPlanModal").classList.add("active");
    });

  document
    .getElementById("closeAddPlanModalBtn")
    .addEventListener("click", closePlanModal);
  document
    .getElementById("cancelAddPlanModalBtn")
    .addEventListener("click", closePlanModal);

  document
    .getElementById("closeDetailsModalBtn")
    .addEventListener("click", () => {
      document.getElementById("detailsModal").classList.remove("active");
    });

  document
    .getElementById("closeExModalBtn")
    .addEventListener("click", () =>
      document.getElementById("exerciseFormModal").classList.remove("active"),
    );
  document
    .getElementById("cancelExModalBtn")
    .addEventListener("click", () =>
      document.getElementById("exerciseFormModal").classList.remove("active"),
    );

  document
    .getElementById("addPlanForm")
    .addEventListener("submit", handleSavePlan);
  document
    .getElementById("singleExerciseForm")
    .addEventListener("submit", handleSaveSingleExercise);
}

function closePlanModal() {
  document.getElementById("addPlanModal").classList.remove("active");
}

function setupLogout() {
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      if (confirm("هل أنت تأكد من تسجيل الخروج؟")) {
        await supabaseClient.auth.signOut();
        window.location.href = "../../../index.html";
      }
    });
  }
}
