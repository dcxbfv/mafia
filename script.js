
let players = []
let phase = "شروع نشده"
let dayCount = 0
let nightCount = 0
let bossChecked = false

const roles = [
    "دکتر",
    "کارآگاه",
    "تک تیرانداز",
    "رئیس مافیا",
    "مافیای ساده",
    "شهروند ساده"
]

const uniqueRoles = [
    "دکتر",
    "کارآگاه",
    "تک تیرانداز",
    "رئیس مافیا"
]

let nightActions = {
    mafiaTargetId: null,
    doctorSaveId: null,
    detectiveTargetId: null,
    sniperTargetId: null,
    sniperSkipped: false
}

// DOM
const totalPlayers = document.getElementById("totalPlayers")
const alivePlayers = document.getElementById("alivePlayers")
const deadPlayers = document.getElementById("deadPlayers")
const nightBtn = document.getElementById("nightBtn")
const dayBtn = document.getElementById("dayBtn")
const phaseText = document.getElementById("phaseText")
const playerName = document.getElementById("playerName")
const addBtn = document.getElementById("addBtn")
const playersList = document.getElementById("playersList")
const operationsPanel = document.getElementById("operationsPanel")

const mafiaTarget = document.getElementById("mafiaTarget")
const doctorTarget = document.getElementById("doctorTarget")
const detectiveTarget = document.getElementById("detectiveTarget")
const sniperTarget = document.getElementById("sniperTarget")

const mafiaAction = document.getElementById("mafiaAction")
const doctorAction = document.getElementById("doctorAction")
const detectiveAction = document.getElementById("detectiveAction")
const sniperAction = document.getElementById("sniperAction")
const sniperSkipAction = document.getElementById("sniperSkipAction")

const detectiveResult = document.getElementById("detectiveResult")
const nightSummary = document.getElementById("nightSummary")
const eventsList = document.getElementById("eventsList")

// توابع اصلی
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char])
}

function getActivePlayers() {
    return players.filter(p => p.status === "alive")
}

function getTarget(id) {
    return players.find(p => p.id == id)
}

function getSniperPlayer() {
    return players.find(p =>
        p.role === "تک تیرانداز" &&
        p.status === "alive"
    )
}

function hasRole(role) {
    return getActivePlayers().some(p => p.role === role)
}

function hasMafia() {
    return getActivePlayers().some(p =>
        p.role === "رئیس مافیا" ||
        p.role === "مافیای ساده"
    )
}

// آمار
function updateStats() {
    totalPlayers.textContent = players.length

    alivePlayers.textContent =
        getActivePlayers().length

    deadPlayers.textContent =
        players.filter(p => p.status === "dead").length
}

// ثبت اتفاقات
function logEvent(message) {
    const emptyMessage =
        eventsList.querySelector(".empty-message")

    if (emptyMessage) {
        emptyMessage.remove()
    }

    const event = document.createElement("p")
    event.textContent = message

    eventsList.prepend(event)
}

// نمایش بازیکنان
function renderPlayers() {
    playersList.innerHTML = ""

    if (players.length === 0) {
        playersList.innerHTML =
            '<p class="empty-message">! هنوز بازیکنی اضافه نشده است</p>'

        updateStats()
        return
    }

    players.forEach(player => {
        const card = document.createElement("div")
        card.className = "player-card"

        const roleOptions = roles.map(role => {
            const occupied =
                uniqueRoles.includes(role) &&
                players.some(p =>
                    p.id !== player.id &&
                    p.role === role
                )

            return `
                <option value="${role}"
                    ${player.role === role ? "selected" : ""}
                    ${occupied && player.role !== role ? "disabled" : ""}>
                    ${role}
                </option>
            `
        }).join("")

        card.innerHTML = `
            <h3>${escapeHTML(player.name)}</h3>

            <p>
                ${player.status === "alive"
                    ? "💚 زنده"
                    : "💀 مرده"}
            </p>

            <p>
                نقش: ${escapeHTML(player.role || "تعیین نشده")}
            </p>

            ${player.pendingDeath
                ? "<p>⚠️ در انتظار حذف</p>"
                : ""}

            ${player.role === "رئیس مافیا"
                ? `<p>تعداد تیرهای تک‌تیرانداز: ${player.sniperHits}</p>`
                : ""}

            ${player.role === "تک تیرانداز"
                ? `<p>
                    ${player.sniperArmor
                        ? "🛡️ زره: فعال"
                        : "💔 زره: مصرف شده"}
                   </p>`
                : ""}

            <select class="role-select" data-id="${player.id}">
                <option value="">انتخاب نقش...</option>
                ${roleOptions}
            </select>

            <button class="btn delete-btn" data-id="${player.id}">
                حذف بازیکن
            </button>
        `

        playersList.appendChild(card)
    })

    updateStats()
}

// افزودن بازیکن
function addPlayer() {
    const name = playerName.value.trim()

    if (!name) {
        alert("لطفاً نام بازیکن را وارد کن!")
        return
    }

    if (players.some(p =>
        p.name.toLowerCase() === name.toLowerCase()
    )) {
        alert("این بازیکن قبلاً اضافه شده است!")
        return
    }

    players.push({
        id: Date.now() + Math.random(),
        name: name,
        role: "",
        status: "alive",
        pendingDeath: false,

        // تعداد تیرهای خورده رئیس مافیا
        sniperHits: 0,

        // زره تک تیرانداز
        sniperArmor: true
    })

    playerName.value = ""

    renderPlayers()
    fillTargetSelects()

    logEvent(`👤 ${name} به بازی اضافه شد.`)
}

// پر کردن لیست اهداف
function fillTargetSelects() {
    const selects = [
        mafiaTarget,
        doctorTarget,
        detectiveTarget,
        sniperTarget
    ]

    selects.forEach(select => {
        const previousValue = select.value

        select.innerHTML =
            '<option value="">انتخاب بازیکن...</option>'

        getActivePlayers().forEach(player => {
            const option = document.createElement("option")

            option.value = player.id
            option.textContent = player.name

            select.appendChild(option)
        })

        if (getTarget(previousValue)?.status === "alive") {
            select.value = previousValue
        }
    })
}

// ریست عملیات شب
function resetNightActions() {
    nightActions = {
        mafiaTargetId: null,
        doctorSaveId: null,
        detectiveTargetId: null,
        sniperTargetId: null,
        sniperSkipped: false
    }

    detectiveResult.textContent = ""
    detectiveResult.classList.remove("show")

    nightSummary.textContent =
        "هنوز عملیاتی ثبت نشده است"

    mafiaAction.disabled = false
    doctorAction.disabled = false
    detectiveAction.disabled = false
    sniperAction.disabled = false
    sniperSkipAction.disabled = false

    mafiaTarget.value = ""
    doctorTarget.value = ""
    detectiveTarget.value = ""
    sniperTarget.value = ""
}

// خلاصه عملیات شب
function updateNightSummary() {
    const summary = []

    if (nightActions.mafiaTargetId) {
        const target = getTarget(nightActions.mafiaTargetId)

        summary.push(
            `🔫 هدف مافیا: ${target?.name || "نامشخص"}`
        )
    }

    if (nightActions.doctorSaveId) {
        const target = getTarget(nightActions.doctorSaveId)

        summary.push(
            `💊 نجات دکتر: ${target?.name || "نامشخص"}`
        )
    }

    if (nightActions.detectiveTargetId) {
        const target = getTarget(nightActions.detectiveTargetId)

        summary.push(
            `🔍 استعلام: ${target?.name || "نامشخص"}`
        )
    }

    if (nightActions.sniperTargetId) {
        const target = getTarget(nightActions.sniperTargetId)

        summary.push(
            `🎯 هدف تک‌تیرانداز: ${target?.name || "نامشخص"}`
        )
    }

    if (nightActions.sniperSkipped) {
        summary.push("🎯 تک‌تیرانداز شلیک نکرد.")
    }

    nightSummary.innerHTML = summary.length
        ? summary.map(item =>
            `<p>${escapeHTML(item)}</p>`
        ).join("")
        : "هنوز عملیاتی ثبت نشده است"
}

// محاسبه مرگ‌های احتمالی
function updatePendingDeaths() {

    players.forEach(player => {
        const mafiaTargeted =
            player.id == nightActions.mafiaTargetId

        const doctorSaved =
            player.id == nightActions.doctorSaveId

        player.pendingDeath =
            mafiaTargeted && !doctorSaved
    })

    const sniper = getSniperPlayer()
    const target = getTarget(nightActions.sniperTargetId)

    if (sniper && target) {

        if (target.role === "مافیای ساده") {

            target.pendingDeath = true

        } else if (target.role !== "رئیس مافیا") {

            sniper.pendingDeath = true
        }
    }

    renderPlayers()
}

// بررسی عملیات شب
function checkNight() {
    updatePendingDeaths()
    updateNightSummary()
}

// افزودن بازیکن
addBtn.addEventListener("click", addPlayer)

playerName.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        addPlayer()
    }
})

// تغییر نقش
playersList.addEventListener("change", function(event) {
    if (!event.target.classList.contains("role-select")) {
        return
    }

    const player = getTarget(event.target.dataset.id)
    const selectedRole = event.target.value

    if (!player) return

    if (
        uniqueRoles.includes(selectedRole) &&
        players.some(p =>
            p.id !== player.id &&
            p.role === selectedRole
        )
    ) {
        alert("این نقش فقط یک بار قابل انتخاب است!")

        renderPlayers()
        return
    }

    const previousRole = player.role

    player.role = selectedRole

    // اگر بازیکن تازه تک تیرانداز شده، زره فعال شود
    if (
        selectedRole === "تک تیرانداز" &&
        previousRole !== "تک تیرانداز"
    ) {
        player.sniperArmor = true
    }

    logEvent(
        `🎭 نقش ${player.name} به ${selectedRole || "تعیین نشده"} تغییر کرد.`
    )

    renderPlayers()
    fillTargetSelects()
    updatePendingDeaths()
})

// حذف بازیکن
playersList.addEventListener("click", function(event) {
    if (!event.target.classList.contains("delete-btn")) {
        return
    }

    const id = event.target.dataset.id
    const player = getTarget(id)

    if (!player) return

    if (!confirm(`آیا از حذف ${player.name} مطمئنی؟`)) {
        return
    }

    players = players.filter(p => p.id != id)

    if (nightActions.mafiaTargetId == id)
        nightActions.mafiaTargetId = null

    if (nightActions.doctorSaveId == id)
        nightActions.doctorSaveId = null

    if (nightActions.detectiveTargetId == id)
        nightActions.detectiveTargetId = null

    if (nightActions.sniperTargetId == id)
        nightActions.sniperTargetId = null

    logEvent(`❌ ${player.name} از بازی حذف شد.`)

    renderPlayers()
    fillTargetSelects()
    checkNight()
})

// شروع شب
nightBtn.addEventListener("click", function() {

    if (phase.startsWith("شب")) {
        alert("شب در حال اجراست!")
        return
    }

    if (phase === "پایان بازی") {
        alert("بازی تمام شده است!")
        return
    }

    if (getActivePlayers().length === 0) {
        alert("هیچ بازیکن زنده‌ای وجود ندارد!")
        return
    }

    if (getActivePlayers().some(p => !p.role)) {
        alert("ابتدا نقش تمام بازیکنان زنده را مشخص کن!")
        return
    }

    if (!hasMafia()) {
        alert("حداقل یک مافیای زنده باید در بازی باشد!")
        return
    }

    nightCount++

    phase = "شب " + nightCount
    phaseText.textContent = phase

    resetNightActions()
    fillTargetSelects()

    operationsPanel.hidden = false

    logEvent(`🌙 شب ${nightCount} آغاز شد.`)
})

// عملیات مافیا
mafiaAction.addEventListener("click", function() {

    if (!hasMafia()) {
        alert("مافیای زنده‌ای در بازی وجود ندارد!")
        return
    }

    const target = getTarget(mafiaTarget.value)

    if (!target || target.status !== "alive") {
        alert("لطفاً هدف مافیا را انتخاب کن!")
        return
    }

    nightActions.mafiaTargetId = target.id

    mafiaAction.disabled = true

    logEvent(`🔫 مافیا ${target.name} را هدف گرفت.`)

    checkNight()
})

// عملیات دکتر
doctorAction.addEventListener("click", function() {

    if (!hasRole("دکتر")) {
        alert("دکتر زنده‌ای در بازی وجود ندارد!")
        return
    }

    const target = getTarget(doctorTarget.value)

    if (!target || target.status !== "alive") {
        alert("لطفاً بازیکن موردنظر را انتخاب کن!")
        return
    }

    nightActions.doctorSaveId = target.id

    doctorAction.disabled = true

    logEvent(`💊 دکتر ${target.name} را نجات داد.`)

    checkNight()
})

// عملیات کارآگاه
detectiveAction.addEventListener("click", function() {

    if (!hasRole("کارآگاه")) {
        alert("کارآگاه زنده‌ای در بازی وجود ندارد!")
        return
    }

    const target = getTarget(detectiveTarget.value)

    if (!target || target.status !== "alive") {
        alert("لطفاً بازیکن مورد استعلام را انتخاب کن!")
        return
    }

    nightActions.detectiveTargetId = target.id

    let result

    if (target.role === "رئیس مافیا") {

        if (!bossChecked) {
            result = "👎 شهروند"
            bossChecked = true
        } else {
            result = "👍 مافیا"
        }

    } else if (target.role === "مافیای ساده") {

        result = "مافیا"

    } else {

        result = "👎 شهروند"
    }

    detectiveResult.textContent =
        `نتیجه استعلام ${target.name}: ${result}`

    detectiveResult.classList.add("show")

    detectiveAction.disabled = true

    logEvent(`🔍 کارآگاه از ${target.name} استعلام گرفت.`)

    checkNight()
})

// عملیات تک تیرانداز
sniperAction.addEventListener("click", function() {

    if (!hasRole("تک تیرانداز")) {
        alert("تک‌تیرانداز زنده‌ای در بازی وجود ندارد!")
        return
    }

    if (
        nightActions.sniperSkipped ||
        nightActions.sniperTargetId
    ) {
        alert("وضعیت شلیک تک‌تیرانداز قبلاً ثبت شده است!")
        return
    }

    const target = getTarget(sniperTarget.value)

    if (!target || target.status !== "alive") {
        alert("لطفاً هدف شلیک را انتخاب کن!")
        return
    }

    nightActions.sniperTargetId = target.id

    sniperAction.disabled = true
    sniperSkipAction.disabled = true

    if (target.role === "رئیس مافیا") {

        logEvent(
            "🎯 تک‌تیرانداز رئیس مافیا را هدف گرفت."
        )

    } else if (target.role === "مافیای ساده") {

        logEvent(
            `🎯 تک‌تیرانداز ${target.name}، مافیای ساده را هدف گرفت.`
        )

    } else {

        logEvent(
            `⚠️ تک‌تیرانداز به ${target.name} شلیک کرد؛ خودش حذف خواهد شد.`
        )
    }

    checkNight()
})

// عدم شلیک تک تیرانداز
sniperSkipAction.addEventListener("click", function() {

    if (!hasRole("تک تیرانداز")) {
        alert("تک‌تیرانداز زنده‌ای در بازی وجود ندارد!")
        return
    }

    if (
        nightActions.sniperTargetId ||
        nightActions.sniperSkipped
    ) {
        alert("وضعیت شلیک تک‌تیرانداز قبلاً ثبت شده است!")
        return
    }

    nightActions.sniperSkipped = true

    sniperAction.disabled = true
    sniperSkipAction.disabled = true

    logEvent("🎯 تک‌تیرانداز تصمیم گرفت شلیک نکند.")

    checkNight()
})

// شروع روز و محاسبه نتایج شب
dayBtn.addEventListener("click", function() {

    if (!phase.startsWith("شب")) {
        alert("ابتدا باید شب را شروع کنی!")
        return
    }

    updatePendingDeaths()

    const sniper = getSniperPlayer()
    const sniperTargetPlayer =
        getTarget(nightActions.sniperTargetId)

    // =================================
    // سیستم زره تک تیرانداز
    // =================================

    const mafiaTargetPlayer =
        getTarget(nightActions.mafiaTargetId)

    const doctorSavedPlayer =
        getTarget(nightActions.doctorSaveId)

    const doctorSavedSniper =
        mafiaTargetPlayer &&
        nightActions.mafiaTargetId == nightActions.doctorSaveId

    if (
        mafiaTargetPlayer &&
        mafiaTargetPlayer.role === "تک تیرانداز" &&
        mafiaTargetPlayer.status === "alive" &&
        !doctorSavedSniper
    ) {

        if (mafiaTargetPlayer.sniperArmor) {

            // زره برای اولین حمله مصرف می‌شود
            mafiaTargetPlayer.sniperArmor = false

            // اگر تک تیرانداز به شهروند شلیک کرده باشد،
            // مرگ ناشی از شلیک خودش همچنان برقرار می‌ماند.
            const sniperShotSelfDeath =
                sniper &&
                sniperTargetPlayer &&
                sniperTargetPlayer.role !== "رئیس مافیا" &&
                sniperTargetPlayer.role !== "مافیای ساده"

            mafiaTargetPlayer.pendingDeath =
                !!sniperShotSelfDeath

            logEvent(
                "🛡️ زره تک‌تیرانداز حمله اول مافیا را دفع کرد. زره مصرف شد."
            )

        } else {

            // زره قبلاً مصرف شده؛ حمله دوم مرگبار است
            mafiaTargetPlayer.pendingDeath = true

            logEvent(
                "💀 تک‌تیرانداز برای بار دوم مورد حمله مافیا قرار گرفت و کشته شد."
            )
        }
    }

    // =================================
    // نتیجه شلیک تک تیرانداز
    // =================================

    if (sniper && sniperTargetPlayer) {

        if (sniperTargetPlayer.role === "رئیس مافیا") {

            sniperTargetPlayer.sniperHits++

            if (sniperTargetPlayer.sniperHits >= 2) {

                sniperTargetPlayer.pendingDeath = true

                logEvent(
                    "💀 رئیس مافیا برای بار دوم تیر خورد و کشته شد."
                )

            } else {

                logEvent(
                    "🎯 رئیس مافیا برای بار اول تیر خورد، اما زنده ماند."
                )
            }

        } else if (
            sniperTargetPlayer.role === "مافیای ساده"
        ) {

            sniperTargetPlayer.pendingDeath = true

            logEvent(
                `🎯 ${sniperTargetPlayer.name} با شلیک تک‌تیرانداز کشته شد.`
            )

        } else {

            sniper.pendingDeath = true

            logEvent(
                "💀 تک‌تیرانداز به شهروند شلیک کرد و خودش حذف شد."
            )
        }
    }

    // =================================
    // نتیجه نجات دکتر
    // =================================

    if (
        mafiaTargetPlayer &&
        nightActions.mafiaTargetId ==
        nightActions.doctorSaveId
    ) {

        logEvent(
            `💚 دکتر توانست ${doctorSavedPlayer.name} را از حمله مافیا نجات دهد.`
        )
    }

    // =================================
    // نهایی کردن مرگ بازیکنان
    // =================================

    let deadThisNight = []

    players.forEach(player => {

        if (
            player.status === "alive" &&
            player.pendingDeath
        ) {

            player.status = "dead"
            player.pendingDeath = false

            deadThisNight.push(player.name)
        }
    })

    if (deadThisNight.length > 0) {

        deadThisNight.forEach(name => {

            logEvent(
                `💀 ${name} در پایان شب کشته شد.`
            )
        })

    } else {

        logEvent(
            "☀️ هیچ بازیکنی در این شب کشته نشد."
        )
    }

    // =================================
    // تغییر مرحله به روز
    // =================================

    dayCount++

    phase = "روز " + dayCount
    phaseText.textContent = phase

    operationsPanel.hidden = true

    renderPlayers()
    fillTargetSelects()

    logEvent(`☀️ روز ${dayCount} آغاز شد.`)

    checkWinner()
})

// بررسی برنده بازی
function checkWinner() {

    const alive = getActivePlayers()

    const mafiaCount = alive.filter(p =>
        p.role === "رئیس مافیا" ||
        p.role === "مافیای ساده"
    ).length

    const citizenCount = alive.length - mafiaCount

    if (mafiaCount === 0) {

        phase = "پایان بازی"

        phaseText.textContent =
            "🏆 شهروندان برنده شدند!"

        nightBtn.disabled = true
        dayBtn.disabled = true

        logEvent(
            "🏆 بازی تمام شد؛ شهروندان پیروز شدند!"
        )

    } else if (mafiaCount >= citizenCount) {

        phase = "پایان بازی"

        phaseText.textContent =
            "🏆 مافیا برنده شد!"

        nightBtn.disabled = true
        dayBtn.disabled = true

        logEvent(
            "🏆 بازی تمام شد؛ مافیا پیروز شد!"
        )
    }
}

// اجرای اولیه
renderPlayers()
updateStats()
