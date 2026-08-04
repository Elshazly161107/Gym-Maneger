// 1. إعداد الاتصال بـ Supabase
const SUPABASE_URL = "https://kjejzqzjkkalnuwjrlgg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZWp6cXpqa2thbG51d2pybGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3MDIwMzAsImV4cCI6MjEwMTI3ODAzMH0.T7F9xw4Zw-0RMjQCAkKchxmCIwSyoaBFv4dl2Zzs5Fs";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentTrainerId = null;
let allSubscriptions = [];
let editingSubscriptionId = null;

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

  setInitialDates();
  await loadPlayersDropdown();
  await loadSubscriptions();
  setupEventListeners();
});

function setInitialDates() {
  const startDateInput = document.getElementById("subStartDate");
  const endDateInput = document.getElementById("subEndDate");

  if (startDateInput && endDateInput) {
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setMonth(today.getMonth() + 1);

    const startVal = today.toISOString().split("T")[0];
    const endVal = nextMonth.toISOString().split("T")[0];

    startDateInput.value = startVal;
    endDateInput.value = endVal;
    endDateInput.min = startVal;
  }
}

async function loadPlayersDropdown() {
  const select = document.getElementById("subPlayerSelect");
  if (!select) return;

  try {
    const { data: players, error } = await supabaseClient
      .from("players")
      .select("player_id, full_name")
      .eq("trainer_id", currentTrainerId);

    if (error) throw error;

    select.innerHTML =
      `<option value="">-- اختر لاعب من القائمة --</option>` +
      (players || [])
        .map((p) => `<option value="${p.player_id}">${p.full_name}</option>`)
        .join("");
  } catch (err) {
    console.error("خطأ في جلب قائمة اللاعبين:", err.message);
  }
}

async function loadSubscriptions() {
  const tableBody = document.getElementById("subsTableBody");

  try {
    const { data: subs, error } = await supabaseClient
      .from("subscriptions")
      .select(
        `
          subscription_id,
          player_id,
          amount,
          start_date,
          end_date,
          status,
          payment_method,
          players (full_name)
        `,
      )
      .eq("trainer_id", currentTrainerId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    allSubscriptions = subs || [];
    calculateFinancialStats(allSubscriptions);
    renderSubsTable(allSubscriptions);
  } catch (err) {
    console.error("خطأ في جلب سجل الاشتراكات:", err.message);
    if (tableBody) {
      tableBody.innerHTML = `<tr><td colspan="7" style="color:#ef4444; text-align:center;">حدث خطأ أثناء تحميل سجل الاشتراكات.</td></tr>`;
    }
  }
}

function calculateFinancialStats(subsList) {
  const todayStr = new Date().toISOString().split("T")[0];

  let totalIncome = 0;
  let activeCount = 0;
  let expiredCount = 0;

  subsList.forEach((sub) => {
    totalIncome += Number(sub.amount || 0);

    const isActive =
      sub.end_date >= todayStr &&
      (sub.status === "active" || sub.status === "نشط");

    if (isActive) {
      activeCount++;
    } else {
      expiredCount++;
    }
  });

  const incomeEl = document.getElementById("totalIncome");
  const activeEl = document.getElementById("activeSubsCount");
  const expiredEl = document.getElementById("expiredSubsCount");

  if (incomeEl) incomeEl.textContent = `${totalIncome.toLocaleString()} ج.م`;
  if (activeEl) activeEl.textContent = activeCount;
  if (expiredEl) expiredEl.textContent = expiredCount;
}

function renderSubsTable(subsList) {
  const tableBody = document.getElementById("subsTableBody");
  if (!tableBody) return;

  const todayStr = new Date().toISOString().split("T")[0];

  if (!subsList || subsList.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#a1a1aa;">لا توجد اشتراكات مسجلة حالياً.</td></tr>`;
    return;
  }

  tableBody.innerHTML = subsList
    .map((sub) => {
      const playerTitle = sub.players ? sub.players.full_name : "لاعب محذوف";
      const isActive =
        sub.end_date >= todayStr &&
        (sub.status === "active" || sub.status === "نشط");
      const statusClass = isActive ? "active" : "expired";
      const statusText = isActive ? "نشط" : "منتهي";

      // 💡 شرط التحكم بأزرار الإجراءات:
      // إذا كان الاشتراك نشطاً يُعرض زر التعديل وزر الحذف، أما إذا كان منتهياً فيُعرض زر الحذف فقط
      const actionButtonsHtml = isActive
        ? `
            <button class="action-btn edit" onclick="openEditSubModal('${sub.subscription_id}')" title="تعديل الاشتراك">
                <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="action-btn delete" onclick="deleteSubscription('${sub.subscription_id}')" title="حذف الاشتراك">
                <i class="fa-solid fa-trash-can"></i>
            </button>
          `
        : `
            <button class="action-btn delete" onclick="deleteSubscription('${sub.subscription_id}')" title="حذف الاشتراك">
                <i class="fa-solid fa-trash-can"></i>
            </button>
          `;

      return `
            <tr>
                <td><strong>${playerTitle}</strong></td>
                <td><strong style="color: #eab308;">${sub.amount} ج.م</strong></td>
                <td>${sub.start_date}</td>
                <td>${sub.end_date}</td>
                <td>${sub.payment_method || "كاش"}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <div class="actions-btns">
                        ${actionButtonsHtml}
                    </div>
                </td>
            </tr>
        `;
    })
    .join("");
}

function openEditSubModal(subId) {
  const sub = allSubscriptions.find((s) => s.subscription_id === subId);
  if (!sub) return;

  editingSubscriptionId = subId;

  document.getElementById("subModalTitle").innerHTML =
    `<i class="fa-solid fa-pen-to-square"></i> تعديل بيانات الاشتراك`;
  document.getElementById("saveSubBtn").textContent = "تحديث الاشتراك";

  document.getElementById("subPlayerSelect").value = sub.player_id || "";
  document.getElementById("subAmount").value = sub.amount || "";
  document.getElementById("subPaymentMethod").value =
    sub.payment_method || "كاش";
  document.getElementById("subStartDate").value = sub.start_date || "";

  const endDateInput = document.getElementById("subEndDate");
  endDateInput.value = sub.end_date || "";

  if (sub.start_date) {
    endDateInput.min = sub.start_date;
  }

  document.getElementById("addSubModal").classList.add("active");
}

async function handleSaveSub(e) {
  e.preventDefault();
  const saveBtn = document.getElementById("saveSubBtn");

  const playerId = document.getElementById("subPlayerSelect").value;
  const amount = parseFloat(document.getElementById("subAmount").value);
  const method = document.getElementById("subPaymentMethod").value;
  const startDate = document.getElementById("subStartDate").value;
  const endDate = document.getElementById("subEndDate").value;

  if (!playerId) {
    alert("برجاء اختيار اللاعب أولاً");
    return;
  }

  if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
    alert("تنبيه: يجب أن يكون تاريخ نهاية الاشتراك بعد تاريخ البداية!");
    return;
  }

  try {
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = "جاري الحفظ...";
    }

    const todayStr = new Date().toISOString().split("T")[0];

    // 🔍 1. الفحص: هل يوجد اشتراك نشط حالي لنفس العميل؟
    // (استثناء الاشتراك الذي نعدله حالياً في حالة التعديل)
    let checkQuery = supabaseClient
      .from("subscriptions")
      .select("subscription_id, end_date")
      .eq("player_id", playerId)
      .eq("trainer_id", currentTrainerId)
      .in("status", ["active", "نشط"])
      .gte("end_date", todayStr);

    if (editingSubscriptionId) {
      checkQuery = checkQuery.neq("subscription_id", editingSubscriptionId);
    }

    const { data: existingActiveSubs, error: checkError } = await checkQuery;

    if (checkError) throw checkError;

    // 💡 إذا وجدنا اشتراكاً نشطاً بالفعل
    if (existingActiveSubs && existingActiveSubs.length > 0) {
      const confirmReplace = confirm(
        "تنبيه: هذا اللاعب لديه اشتراك نشط بالفعل حالياً!\n\nهل تريد إنهاء الاشتراك الحالي وتسجيل الاشتراك الجديد كاشتراك نشط؟",
      );

      // إذا رفض المدرب، نلغي العملية
      if (!confirmReplace) {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = editingSubscriptionId
            ? "تحديث الاشتراك"
            : "حفظ الاشتراك";
        }
        return;
      }

      // إذا وافق المدرب: نحول جميع اشتراكاته النشطة القديمة إلى "منتهي"
      const activeIdsToExpire = existingActiveSubs.map(
        (s) => s.subscription_id,
      );
      const { error: updateOldError } = await supabaseClient
        .from("subscriptions")
        .update({ status: "منتهي" })
        .in("subscription_id", activeIdsToExpire);

      if (updateOldError) throw updateOldError;
    }

    // 2. حفظ الاشتراك الجديد أو التحديث كـ "نشط"
    const subData = {
      player_id: playerId,
      amount: amount,
      payment_method: method,
      start_date: startDate,
      end_date: endDate,
      status: "نشط",
    };

    if (editingSubscriptionId) {
      const { error } = await supabaseClient
        .from("subscriptions")
        .update(subData)
        .eq("subscription_id", editingSubscriptionId)
        .eq("trainer_id", currentTrainerId);

      if (error) throw error;
    } else {
      subData.trainer_id = currentTrainerId;
      const { error } = await supabaseClient
        .from("subscriptions")
        .insert([subData]);

      if (error) throw error;
    }

    closeSubModal();
    document.getElementById("addSubForm").reset();
    setInitialDates();
    await loadSubscriptions();
  } catch (err) {
    alert("حدث خطأ أثناء حفظ الاشتراك: " + err.message);
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = editingSubscriptionId
        ? "تحديث الاشتراك"
        : "حفظ الاشتراك";
    }
  }
}

async function deleteSubscription(subId) {
  const confirmDelete = confirm("هل أنت تأكد من رغبتك في حذف هذا الاشتراك؟");
  if (!confirmDelete) return;

  try {
    const { error } = await supabaseClient
      .from("subscriptions")
      .delete()
      .eq("subscription_id", subId)
      .eq("trainer_id", currentTrainerId);

    if (error) throw error;

    await loadSubscriptions();
  } catch (err) {
    alert("خطأ في حذف الاشتراك: " + err.message);
  }
}

function setupEventListeners() {
  const addSubModal = document.getElementById("addSubModal");
  const openBtn = document.getElementById("openAddSubModalBtn");
  const closeBtn = document.getElementById("closeAddSubModalBtn");
  const cancelBtn = document.getElementById("cancelAddSubModalBtn");
  const form = document.getElementById("addSubForm");
  const searchInput = document.getElementById("searchInput");

  const startDateInput = document.getElementById("subStartDate");
  const endDateInput = document.getElementById("subEndDate");

  if (startDateInput && endDateInput) {
    startDateInput.addEventListener("change", (e) => {
      const startVal = e.target.value;
      endDateInput.min = startVal;
      if (endDateInput.value && endDateInput.value < startVal) {
        endDateInput.value = "";
      }
    });
  }

  if (openBtn) {
    openBtn.addEventListener("click", () => {
      editingSubscriptionId = null;
      document.getElementById("addSubForm").reset();
      setInitialDates();
      document.getElementById("subModalTitle").innerHTML =
        `<i class="fa-solid fa-file-invoice-dollar"></i> تسجيل اشتراك جديد`;
      document.getElementById("saveSubBtn").textContent = "حفظ الاشتراك";
      addSubModal.classList.add("active");
    });
  }

  if (closeBtn) closeBtn.addEventListener("click", closeSubModal);
  if (cancelBtn) cancelBtn.addEventListener("click", closeSubModal);

  if (form) form.addEventListener("submit", handleSaveSub);

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      const filtered = allSubscriptions.filter(
        (s) => s.players && s.players.full_name.toLowerCase().includes(query),
      );
      renderSubsTable(filtered);
    });
  }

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

function closeSubModal() {
  editingSubscriptionId = null;
  const modal = document.getElementById("addSubModal");
  if (modal) modal.classList.remove("active");
}
