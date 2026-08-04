// 1. إعداد الاتصال بـ Supabase
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentTrainerId = null;
let allPlayers = [];
let editingPlayerId = null;

document.addEventListener("DOMContentLoaded", async () => {
  // أ. التحقق من الدخول
  const {
    data: { user },
    error,
  } = await supabaseClient.auth.getUser();

  if (error || !user) {
    window.location.href = "../index.html";
    return;
  }

  currentTrainerId = user.id;

  // ب. تحميل قائمة اللاعبين
  await loadPlayers();

  // ج. ربط الأحداث (Event Listeners)
  setupEventListeners();

  // تفعيل تسجيل الخروج
  setupLogout();
});

// -------------------------------------------------------------
// 1. جلب وعرض قائمة اللاعبين (ترتيب تصاعدي تلقائي ⬆️)
// -------------------------------------------------------------
async function loadPlayers() {
  const tableBody = document.getElementById("playersTableBody");

  try {
    const { data: players, error } = await supabaseClient
      .from("players")
      .select("*")
      .eq("trainer_id", currentTrainerId)
      .order("joined_at", { ascending: true });

    if (error) throw error;

    allPlayers = players || [];
    renderPlayersTable(allPlayers);
  } catch (err) {
    console.error("خطأ في جلب اللاعبين:", err.message);
    tableBody.innerHTML = `<tr><td colspan="7" style="color:#ef4444; text-align:center;">حدث خطأ أثناء تحميل بيانات اللاعبين.</td></tr>`;
  }
}

// -------------------------------------------------------------
// 2. رسم عناصر الجدول في HTML (إخفاء زر الحساب لو مضاف مسبقاً)
// -------------------------------------------------------------
function renderPlayersTable(playersList) {
  const tableBody = document.getElementById("playersTableBody");

  if (!playersList || playersList.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#a1a1aa;">لا يوجد لاعبين مضافين حالياً.</td></tr>`;
    return;
  }

  tableBody.innerHTML = playersList
    .map((player) => {
      const joinDate = player.joined_at
        ? new Date(player.joined_at).toLocaleDateString("ar-EG")
        : "-";

      const displaySerial = player.serial_number || "-";

      // التحقق مما إذا كان للحساب إيميل وباسورد مسبقاً
      const hasAccount = player.account_email && player.account_password;

      return `
            <tr>
                <td><span class="serial-badge">${displaySerial}</span></td>
                <td><strong>${player.full_name}</strong></td>
                <td>${player.phone || "غير محدد"}</td>
                <td><span class="badge">${player.gender || "ذكر"}</span></td>
                <td>${player.fitness_goal || "عام"}</td>
                <td>${joinDate}</td>
                <td>
                    <div class="actions-btns">
                        ${
                          !hasAccount
                            ? `<button class="action-btn account-btn" onclick="generatePlayerAccount('${player.player_id}')" title="إنشاء وإرسال حساب اللاعب عبر WhatsApp">
                                  <i class="fa-solid fa-key"></i>
                               </button>`
                            : ""
                        }
                        <button class="action-btn edit" onclick="openEditPlayerModal('${player.player_id}')" title="تعديل">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button class="action-btn delete" onclick="deletePlayer('${player.player_id}')" title="حذف">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    })
    .join("");
}

// -------------------------------------------------------------
// دوال مساعدة
// -------------------------------------------------------------
function slugifyArabicName(name) {
  const arToEnMap = {
    أ: "a",
    إ: "a",
    آ: "a",
    ا: "a",
    ب: "b",
    ت: "t",
    ث: "th",
    ج: "g",
    ح: "h",
    خ: "kh",
    د: "d",
    ذ: "th",
    ر: "r",
    ز: "z",
    س: "s",
    ش: "sh",
    ص: "s",
    ض: "d",
    ط: "t",
    ظ: "z",
    ع: "a",
    غ: "gh",
    ف: "f",
    ق: "q",
    ك: "k",
    ل: "l",
    م: "m",
    ن: "n",
    ه: "h",
    و: "w",
    ي: "y",
    ى: "a",
    ئ: "e",
    ء: "a",
    ؤ: "o",
    ة: "h",
  };

  let translated = name
    .toLowerCase()
    .split("")
    .map((char) => arToEnMap[char] || char)
    .join("");

  return translated
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, ".");
}

function getNextSerialNumber() {
  let maxNumber = 0;

  allPlayers.forEach((player) => {
    if (player.serial_number && player.serial_number.startsWith("PLY-")) {
      const num = parseInt(player.serial_number.replace("PLY-", ""), 10);
      if (!isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  });

  return `PLY-${maxNumber + 1}`;
}

// -------------------------------------------------------------
// دالة التحكم في إظهار وإخفاء حقل finalGoal بناءً على الاختيار ⚙️
// -------------------------------------------------------------
function handleGoalChange() {
  const selectedGoal = document.getElementById("playerGoal").value;
  const finalGoalInput = document.getElementById("finalGoal");

  if (!finalGoalInput) return;

  if (selectedGoal === "تضخيم") {
    finalGoalInput.style.display = "none";
    finalGoalInput.required = false;
    finalGoalInput.value = "تضخيم";
  } else if (selectedGoal === "تنشيف") {
    finalGoalInput.style.display = "none";
    finalGoalInput.required = false;
    finalGoalInput.value = "تنشيف";
  } else if (selectedGoal === "إعادة تشكيل الجسم") {
    finalGoalInput.style.display = "none";
    finalGoalInput.required = false;
    finalGoalInput.value = "إعادة تشكيل الجسم";
  } else if (selectedGoal === "التأهيل بعد الإصابات") {
    finalGoalInput.style.display = "block";
    finalGoalInput.required = true;
    finalGoalInput.innerHTML = `
    <option value="" disabled selected>--اختر نوع الإصابة--</option>
  
  <optgroup label="المفاصل والأربطة">
    <option value="تمزق الرباط الصليبي">تمزق الرباط الصليبي</option>
    <option value="التواء الكاحل">التواء الكاحل</option>
    <option value="خلع الكتف">خلع الكتف</option>
    <option value="تمزق الغضروف الهلالي">تمزق الغضروف الهلالي</option>
  </optgroup>

  <optgroup label="العضلات والأوتار">
    <option value="الشد العضلي">الشد أو التمزق العضلي</option>
    <option value="التهاب الأوتار">التهاب الأوتار</option>
    <option value="إصابة الكفة المدورة">إصابة الكفة المدورة للكتف</option>
  </optgroup>

  <optgroup label="العمود الفقري">
    <option value="الانزلاق الغضروفي">الانزلاق الغضروفي (الديسك)</option>
    <option value="آلام أسفل الظهر">آلام أسفل الظهر المزمنة</option>
  </optgroup>

  <optgroup label="ما بعد الجراحة والكسور">
    <option value="تأهيل ما بعد الكسور">تأهيل ما بعد الكسور</option>
    <option value="تبديل المفاصل">ما بعد تبديل المفاصل</option>
  </optgroup>`;
  } else if (selectedGoal === "الصحة العامة والوقاية") {
    finalGoalInput.style.display = "none";
    finalGoalInput.required = false;
    finalGoalInput.value = "الصحة العامة والوقاية";
  } else if (selectedGoal === "تحسين اللياقة والتحمل") {
    finalGoalInput.style.display = "none";
    finalGoalInput.required = false;
    finalGoalInput.value = "تحسين اللياقة والتحمل";
  } else if (selectedGoal === "الإعداد الرياضي الخاص") {
    finalGoalInput.style.display = "block";
    finalGoalInput.required = true;
    finalGoalInput.innerHTML = `
    <option value="" disabled selected>--اختر نوع الإعداد الرياضي--</option>

  <optgroup label="حسب الرياضة">
    <option value="كرة القدم">كرة القدم</option>
    <option value="كرة السلة والطائرة">كرة السلة والطائرة</option>
    <option value="رياضات المضرب">رياضات المضرب</option>
    <option value="الرياضات القتالية">الرياضات القتالية</option>
    <option value="السباحة والعدو">السباحة والعدو</option>
  </optgroup>

  <optgroup label="حسب العنصر البدني">
    <option value="القوة الانفجارية والسرعة">القوة الانفجارية والسرعة</option>
    <option value="الرشاقة والتوافق">الرشاقة والتوافق</option>
    <option value="التحمل الدوري التنفسي">التحمل الدوري التنفسي</option>
  </optgroup>`;
  } else {
    finalGoalInput.style.display = "none";
    finalGoalInput.required = false;
    finalGoalInput.value = selectedGoal;
  }
}

// -------------------------------------------------------------
// دالة ارجاع القيمة النهائية للهدف للحفظ في Supabase 🎯
// -------------------------------------------------------------
function getGoalValue() {
  const selectedGoal = document.getElementById("playerGoal").value;
  const finalGoalValue = document.getElementById("finalGoal").value.trim();

  if (selectedGoal === "تضخيم") {
    return "تضخيم";
  } else if (selectedGoal === "تنشيف") {
    return "تنشيف";
  } else if (selectedGoal === "إعادة تشكيل الجسم") {
    return "إعادة تشكيل الجسم";
  } else if (selectedGoal === "التأهيل بعد الإصابات") {
    return finalGoalValue !== "" ? finalGoalValue : "التأهيل بعد الإصابات";
  } else if (selectedGoal === "الصحة العامة والوقاية") {
    return "الصحة العامة والوقاية";
  } else if (selectedGoal === "تحسين اللياقة والتحمل") {
    return "تحسين اللياقة والتحمل";
  } else if (selectedGoal === "الإعداد الرياضي الخاص") {
    return finalGoalValue !== "" ? finalGoalValue : "الإعداد الرياضي الخاص";
  } else {
    return selectedGoal;
  }
}

// دالة مساعدة لتشفير النص باستخدام SHA-256
async function hashPassword(plainPassword) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plainPassword);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// -------------------------------------------------------------
// 3. إنشاء حساب للاعب، إرساله عبر WhatsApp، ثم تشفير الباسورد وحفظه
// -------------------------------------------------------------
async function generatePlayerAccount(playerId) {
  const player = allPlayers.find((p) => p.player_id === playerId);
  if (!player) return;

  // إذا كان الحساب مضافاً مسبقاً، ننهي العملية
  if (player.account_email && player.account_password) {
    alert("تم إنشاء حساب لهذا اللاعب وإرساله مسبقاً!");
    return;
  }

  // 1. توليد البيانات العشوائية للنص الصريح
  const englishName = slugifyArabicName(player.full_name) || "player";
  const uniqueTag = playerId
    ? String(playerId).slice(-4)
    : Date.now().toString().slice(-4);

  const generatedEmail = `${englishName}.${uniqueTag}@gymmanager.com`;
  const rawPassword = `Gym@${Math.floor(100000 + Math.random() * 900000)}`;
  const serial = player.serial_number || getNextSerialNumber();

  // 2. إعداد رسالة الواتساب بالباسورد الصريح قبل التشفير
  const whatsappMessage = `أهلاً بك يا كابتن *${player.full_name}* 🏋️‍♂️\n\n🆔 *الرقم التعريفي:* ${serial}\n📧 *البريد الإلكتروني:* ${generatedEmail}\n🔑 *كلمة السر:* ${rawPassword}\n\nرابط تسجيل الدخول:\nhttps://your-gym-app.com/login`;

  let phone = player.phone ? player.phone.trim().replace(/\D/g, "") : "";
  if (phone.startsWith("01")) {
    phone = "2" + phone;
  }

  try {
    // 3. تشفير كلمة السر قبل الحفظ في قاعدة البيانات
    const hashedPassword = await hashPassword(rawPassword);

    // 4. حفظ الإيميل والباسورد المشفر والسيريال في Supabase
    const { error } = await supabaseClient
      .from("players")
      .update({
        account_email: generatedEmail,
        account_password: hashedPassword, // يتم حفظ النسخة المشفرة فقط
        serial_number: serial,
      })
      .eq("player_id", playerId);

    if (error) throw error;

    // 5. تحديث البيانات محلياً وإخفاء المفتاح فوراً عبر إعادت الرسم
    player.account_email = generatedEmail;
    player.account_password = hashedPassword;
    player.serial_number = serial;
    renderPlayersTable(allPlayers);

    // 6. فتح الواتساب أو نسخ البيانات
    if (phone) {
      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage)}`;
      window.open(whatsappUrl, "_blank");
    } else {
      navigator.clipboard.writeText(
        `السيريال: ${serial}\nالبريد: ${generatedEmail}\nالباسورد: ${rawPassword}`,
      );
      alert(
        `بيانات الحساب:\n\nالسيريال: ${serial}\nالبريد: ${generatedEmail}\nالباسورد: ${rawPassword}\n\n(تم نسخ البيانات للحافظة لعدم وجود رقم هاتف للاعب)`,
      );
    }
  } catch (err) {
    console.error("خطأ أثناء حفظ بيانات الحساب:", err.message);
    alert("حدث خطأ أثناء حفظ بيانات الحساب الجديدة: " + err.message);
  }
}

// -------------------------------------------------------------
// 4. فتح النافذة المنبثقة وتعبئة البيانات للتعديل
// -------------------------------------------------------------
function openEditPlayerModal(playerId) {
  const player = allPlayers.find((p) => p.player_id === playerId);
  if (!player) return;

  editingPlayerId = playerId;

  const modalTitle = document.getElementById("modalTitle");
  if (modalTitle) {
    modalTitle.innerHTML = `<i class="fa-solid fa-user-pen"></i> تعديل بيانات اللاعب`;
  }

  document.getElementById("savePlayerBtn").textContent = "تحديث البيانات";

  document.getElementById("playerName").value = player.full_name || "";
  document.getElementById("playerPhone").value = player.phone || "";
  document.getElementById("playerGender").value = player.gender || "ذكر";
  document.getElementById("playerBirthDate").value = player.birth_date || "";

  // تعبئة حقول الهدف
  const playerGoalSelect = document.getElementById("playerGoal");
  const finalGoalInput = document.getElementById("finalGoal");

  const currentGoal = player.fitness_goal || "تضخيم";

  const optionExists = Array.from(playerGoalSelect.options).some(
    (opt) => opt.value === currentGoal,
  );

  if (
    optionExists &&
    currentGoal !== "التأهيل بعد الإصابات" &&
    currentGoal !== "الإعداد الرياضي الخاص"
  ) {
    playerGoalSelect.value = currentGoal;
    finalGoalInput.value = currentGoal;
  } else {
    if (currentGoal.includes("إصابة") || currentGoal.includes("تأهيل")) {
      playerGoalSelect.value = "التأهيل بعد الإصابات";
    } else {
      playerGoalSelect.value = "الإعداد الرياضي الخاص";
    }
    finalGoalInput.value = currentGoal;
  }

  handleGoalChange();
  document.getElementById("addPlayerModal").classList.add("active");
}

// -------------------------------------------------------------
// 5. حفظ البيانات
// -------------------------------------------------------------
async function handleSavePlayer(e) {
  e.preventDefault();

  const saveBtn = document.getElementById("savePlayerBtn");
  const name = document.getElementById("playerName").value.trim();
  const phone = document.getElementById("playerPhone").value.trim();
  const gender = document.getElementById("playerGender").value;
  const birthDate = document.getElementById("playerBirthDate").value || null;

  // استدعاء دالة جلب الهدف المحدد بناءً على الشروط 🎯
  const computedGoal = getGoalValue();

  try {
    saveBtn.disabled = true;
    saveBtn.textContent = "جاري الحفظ...";

    const playerData = {
      full_name: name,
      phone: phone,
      gender: gender,
      fitness_goal: computedGoal,
      birth_date: birthDate,
    };

    if (editingPlayerId) {
      const { error } = await supabaseClient
        .from("players")
        .update(playerData)
        .eq("player_id", editingPlayerId)
        .eq("trainer_id", currentTrainerId);

      if (error) throw error;
    } else {
      playerData.serial_number = getNextSerialNumber();
      playerData.trainer_id = currentTrainerId;

      const { error } = await supabaseClient
        .from("players")
        .insert([playerData]);

      if (error) throw error;
    }

    closeModal();
    await loadPlayers();
  } catch (err) {
    alert("حدث خطأ أثناء حفظ بيانات اللاعب: " + err.message);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = editingPlayerId ? "تحديث البيانات" : "حفظ البيانات";
  }
}

// -------------------------------------------------------------
// 6. حذف لاعب
// -------------------------------------------------------------
async function deletePlayer(playerId) {
  const confirmDelete = confirm(
    "هل أنت تأكد من رغبتك في حذف هذا اللاعب؟ سيتم حذف جميع اشتراكاته وخططه التدريبية مرتبطة به.",
  );
  if (!confirmDelete) return;

  try {
    const { error } = await supabaseClient
      .from("players")
      .delete()
      .eq("player_id", playerId)
      .eq("trainer_id", currentTrainerId);

    if (error) throw error;

    await loadPlayers();
  } catch (err) {
    alert("خطأ في حذف اللاعب: " + err.message);
  }
}

// -------------------------------------------------------------
// 7. الأحداث والبحث وتفعيل الـ Modal
// -------------------------------------------------------------
function setupEventListeners() {
  const addModal = document.getElementById("addPlayerModal");
  const openBtn = document.getElementById("openAddModalBtn");
  const closeBtn = document.getElementById("closeAddModalBtn");
  const cancelBtn = document.getElementById("cancelAddModalBtn");
  const form = document.getElementById("addPlayerForm");
  const searchInput = document.getElementById("searchInput");
  const playerGoalSelect = document.getElementById("playerGoal");

  if (playerGoalSelect) {
    playerGoalSelect.addEventListener("change", handleGoalChange);
  }

  openBtn.addEventListener("click", () => {
    editingPlayerId = null;
    form.reset();
    handleGoalChange();
    const modalTitle = document.getElementById("modalTitle");
    if (modalTitle) {
      modalTitle.innerHTML = `<i class="fa-solid fa-user-plus"></i> إضافة لاعب جديد`;
    }
    document.getElementById("savePlayerBtn").textContent = "حفظ البيانات";
    addModal.classList.add("active");
  });

  closeBtn.addEventListener("click", closeModal);
  cancelBtn.addEventListener("click", closeModal);

  form.addEventListener("submit", handleSavePlayer);

  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = allPlayers.filter(
      (p) =>
        p.full_name.toLowerCase().includes(query) ||
        (p.phone && p.phone.includes(query)) ||
        (p.serial_number && p.serial_number.toLowerCase().includes(query)),
    );
    renderPlayersTable(filtered);
  });
}

function closeModal() {
  editingPlayerId = null;
  document.getElementById("addPlayerForm").reset();
  document.getElementById("addPlayerModal").classList.remove("active");
}

// -------------------------------------------------------------
// 8. زر تسجيل الخروج
// -------------------------------------------------------------
function setupLogout() {
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      const confirmLogout = confirm("هل أنت تأكد من تسجيل الخروج؟");
      if (confirmLogout) {
        await supabaseClient.auth.signOut();
        window.location.href = "../../../index.html";
      }
    });
  }
}
