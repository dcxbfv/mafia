let players = []
let phase = "شروع نشده"
let dayCount = 0
let nightCount = 0
let bossChecked = false

const roles = [
    "دکتر",
    "کارآگاه",
    "تک تیرانداز",
    "زره پوش",
    "رئیس مافیا",
    "مافیای ساده",
    "شهروند ساده"
]

const uniqueRoles = [
    "دکتر",
    "کارآگاه",
    "تک تیرانداز",
    "زره پوش",
    "رئیس مافیا"
]

let nightActions = {
    mafiaTargetId: null,
    doctorSaveId: null,
    detectiveTargetId: null,
    sniperTargetId: null,
    sniperSkipped: false
}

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
        p.role === "تک تیرانداز" && p.status === "alive"
    )
}

function hasRole(role) {
    return getActivePlayers().some(p => p.role === role)
}

function hasMafia() {
    return getActivePlayers().some(p =>
        p.role === "رئیس مافیا" || p.role === "مافیای ساده"
    )
}

function updateStats() {
    totalPlayers.textContent = players.length
    alivePlayers.textContent = getActivePlayers().length
    deadPlayers.textContent = players.filter(p => p.status === "dead").length
}

function logEvent(message) {
    const emptyMessage = eventsList.querySelector(".empty-message")

    if (emptyMessage) {
        emptyMessage.remove()
    }

    const event = document.createElement("p")
    event.textContent = message
    eventsList.prepend(event)
}

function renderPlayers() {
    playersList.innerHTML = ""

    if (players.length === 0) {
        playersList.innerHTML = '<p class="empty-message">! هنوز بازیکنی اضافه نشده است</p>'
        updateStats()
        return
    }

    players.forEach(player => {
        const card = document.createElement("div")
        card.className = "player-card"

        const roleOptions = roles.map(role => {
            const occupied = uniqueRoles.includes(role) &&
                players.some(p => p.id !== player.id && p.role === role)

            return `
                <option value="${role}"
                    ${player.role === role ? "selected" : ""}
                    ${occupied && player.role !== role ? "disabled" : ""}>
                    ${role}
                </option>
            `
        }).join("")

        card.innerHTML = `
            <div class="player-name-row">
                <h3>${escapeHTML(player.name)}</h3>

                ${player.role === "زره پوش" ? `
                    <button class="shield-toggle-btn" data-id="${player.id}" ${!player.shield ? "disabled" : ""}>
                        ${player.shield ? "🛡️ برداشتن سپر" : "❌ سپر برداشته شد"}
                    </button>
                ` : ""}
            </div>

            <p>${player.status === "alive" ? "💚 زنده" : "💀 مرده"}</p>
            <p>نقش: ${escapeHTML(player.role || "تعیین نشده")}</p>
            ${player.pendingDeath ? "<p>⚠️ در انتظار مرگ</p>" : ""}
            ${player.role === "تک تیرانداز" || player.role === "زره پوش" ? `<p>${player.shield ? "🛡️ سپر فعال" : "❌ سپر مصرف شده"}</p>` : ""}
            ${player.role === "رئیس مافیا" ? `<p>تعداد تیرهای تک‌تیرانداز: ${player.sniperHits}</p>` : ""}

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

function addPlayer() {
    const name = playerName.value.trim()

    if (!name) {
        alert("لطفاً نام بازیکن را وارد کن!")
        return
    }

    if (players.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        alert("این بازیکن قبلاً اضافه شده است!")
        return
    }

    players.push({
        id: Date.now() + Math.random(),
        name: name,
        role: "",
        status: "alive",
        pendingDeath: false,
        mafiaPendingDeath: false,
        sniperPendingDeath: false,
        sniperHits: 0,
        shield: true
    })

    playerName.value = ""
    renderPlayers()
    fillTargetSelects()
    logEvent(`👤 ${name} به بازی اضافه شد.`)
}

function fillTargetSelects() {
    const selects = [
        mafiaTarget,
        doctorTarget,
        detectiveTarget,
        sniperTarget
    ]

    selects.forEach(select => {
        const previousValue = select.value

        select.innerHTML = '<option value="">انتخاب بازیکن...</option>'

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
    nightSummary.textContent = "هنوز عملیاتی ثبت نشده است"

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

function updateNightSummary() {
    const summary = []

    if (nightActions.mafiaTargetId) {
        const target = getTarget(nightActions.mafiaTargetId)
        summary.push(`🔫 هدف مافیا: ${target?.name || "نامشخص"}`)
    }

    if (nightActions.doctorSaveId) {
        const target = getTarget(nightActions.doctorSaveId)
        summary.push(`💊 نجات دکتر: ${target?.name || "نامشخص"}`)
    }

    if (nightActions.detectiveTargetId) {
        const target = getTarget(nightActions.detectiveTargetId)
        summary.push(`🔍 استعلام: ${target?.name || "نامشخص"}`)
    }

    if (nightActions.sniperTargetId) {
        const target = getTarget(nightActions.sniperTargetId)
        summary.push(`🎯 هدف تک‌تیرانداز: ${target?.name || "نامشخص"}`)
    }

    if (nightActions.sniperSkipped) {
        summary.push("🎯 تک‌تیرانداز شلیک نکرد.")
    }

    nightSummary.innerHTML = summary.length
        ? summary.map(item => `<p>${escapeHTML(item)}</p>`).join("")
        : "هنوز عملیاتی ثبت نشده است"
}

function updatePendingDeaths() {
    players.forEach(player => {
        const mafiaTargeted = player.id == nightActions.mafiaTargetId
        const doctorSaved = player.id == nightActions.doctorSaveId

        player.mafiaPendingDeath = mafiaTargeted && !doctorSaved
        player.sniperPendingDeath = false
    })

    const sniper = getSniperPlayer()
    const target = getTarget(nightActions.sniperTargetId)

    if (sniper && target) {
        if (target.role === "مافیای ساده") {
            target.sniperPendingDeath = true
        } else if (target.role !== "رئیس مافیا") {
            sniper.sniperPendingDeath = true
        }
    }

    players.forEach(player => {
        player.pendingDeath =
            player.mafiaPendingDeath || player.sniperPendingDeath
    })

    renderPlayers()
}

function checkNight() {
    updatePendingDeaths()
    updateNightSummary()
}

addBtn.addEventListener("click", addPlayer)

playerName.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        addPlayer()
    }
})

playersList.addEventListener("change", function(event) {
    if (!event.target.classList.contains("role-select")) {
        return
    }

    const player = getTarget(event.target.dataset.id)
    const selectedRole = event.target.value

    if (!player) return

    if (
        uniqueRoles.includes(selectedRole) &&
        players.some(p => p.id !== player.id && p.role === selectedRole)
    ) {
        alert("این نقش فقط یک بار قابل انتخاب است!")
        renderPlayers()
        return
    }

    if (
        (selectedRole === "زره پوش" || selectedRole === "تک تیرانداز") &&
        player.role !== selectedRole
    ) {
        player.shield = true
    }

    player.role = selectedRole

    logEvent(`🎭 نقش ${player.name} به ${selectedRole || "تعیین نشده"} تغییر کرد.`)

    renderPlayers()
    fillTargetSelects()
    updatePendingDeaths()
})

playersList.addEventListener("click", function(event) {
    const shieldButton = event.target.closest(".shield-toggle-btn")

    if (shieldButton) {
        const player = getTarget(shieldButton.dataset.id)

        if (!player || player.role !== "زره پوش" || !player.shield) {
            return
        }

        player.shield = false

        logEvent(`🛡️ گاد سپر ${player.name} را برداشت.`)

        renderPlayers()
        return
    }

    const deleteButton = event.target.closest(".delete-btn")

    if (!deleteButton) {
        return
    }

    const id = deleteButton.dataset.id
    const player = getTarget(id)

    if (!player) return

    if (!confirm(`آیا از حذف ${player.name} مطمئنی؟`)) {
        return
    }

    players = players.filter(p => p.id != id)

    if (nightActions.mafiaTargetId == id) nightActions.mafiaTargetId = null
    if (nightActions.doctorSaveId == id) nightActions.doctorSaveId = null
    if (nightActions.detectiveTargetId == id) nightActions.detectiveTargetId = null
    if (nightActions.sniperTargetId == id) nightActions.sniperTargetId = null

    logEvent(`❌ ${player.name} از بازی حذف شد.`)

    renderPlayers()
    fillTargetSelects()
    checkNight()
})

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
            result = "شهروند 👎"
            bossChecked = true
        } else {
            result = "مافیا 👍"
        }
    } else if (target.role === "مافیای ساده") {
        result = "مافیا 👍"
    } else {
        result = "شهروند 👎"
    }

    detectiveResult.textContent = `نتیجه استعلام ${target.name}: ${result}`
    detectiveResult.classList.add("show")

    detectiveAction.disabled = true

    logEvent(`🔍 کارآگاه از ${target.name} استعلام گرفت.`)

    checkNight()
})

sniperAction.addEventListener("click", function() {
    if (!hasRole("تک تیرانداز")) {
        alert("تک‌تیرانداز زنده‌ای در بازی وجود ندارد!")
        return
    }

    if (nightActions.sniperSkipped || nightActions.sniperTargetId) {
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
        logEvent("🎯 تک‌تیرانداز رئیس مافیا را هدف گرفت.")
    } else if (target.role === "مافیای ساده") {
        logEvent(`🎯 تک‌تیرانداز ${target.name}، مافیای ساده را هدف گرفت.`)
    } else {
        logEvent(`⚠️ تک‌تیرانداز به ${target.name} شلیک کرد؛ خودش حذف خواهد شد.`)
    }

    checkNight()
})

sniperSkipAction.addEventListener("click", function() {
    if (!hasRole("تک تیرانداز")) {
        alert("تک‌تیرانداز زنده‌ای در بازی وجود ندارد!")
        return
    }

    if (nightActions.sniperTargetId || nightActions.sniperSkipped) {
        alert("وضعیت شلیک تک‌تیرانداز قبلاً ثبت شده است!")
        return
    }

    nightActions.sniperSkipped = true

    sniperAction.disabled = true
    sniperSkipAction.disabled = true

    logEvent("🎯 تک‌تیرانداز تصمیم گرفت شلیک نکند.")

    checkNight()
})

dayBtn.addEventListener("click", function() {
    if (!phase.startsWith("شب")) {
        alert("ابتدا باید شب را شروع کنی!")
        return
    }

    updatePendingDeaths()

    const sniper = getSniperPlayer()
    const sniperTargetPlayer = getTarget(nightActions.sniperTargetId)
    const mafiaTargetPlayer = getTarget(nightActions.mafiaTargetId)
    const doctorSavedPlayer = getTarget(nightActions.doctorSaveId)

    // سپر تک‌تیرانداز
    if (mafiaTargetPlayer && mafiaTargetPlayer.role === "تک تیرانداز") {
        if (
            doctorSavedPlayer &&
            doctorSavedPlayer.id == mafiaTargetPlayer.id
        ) {
            logEvent("💚 دکتر تک‌تیرانداز را نجات داد؛ سپر او باقی ماند.")
        } else if (mafiaTargetPlayer.shield) {
            mafiaTargetPlayer.shield = false
            mafiaTargetPlayer.mafiaPendingDeath = false
            mafiaTargetPlayer.pendingDeath =
                mafiaTargetPlayer.mafiaPendingDeath ||
                mafiaTargetPlayer.sniperPendingDeath

            logEvent("🛡️ سپر تک‌تیرانداز فعال شد و او از حمله مافیا جان سالم به در برد!")
        }
    }

    // سپر زره‌پوش
    if (mafiaTargetPlayer && mafiaTargetPlayer.role === "زره پوش") {
        if (
            doctorSavedPlayer &&
            doctorSavedPlayer.id == mafiaTargetPlayer.id
        ) {
            logEvent("💚 دکتر زره‌پوش را نجات داد؛ سپر او باقی ماند.")
        } else if (mafiaTargetPlayer.shield) {
            mafiaTargetPlayer.shield = false
            mafiaTargetPlayer.mafiaPendingDeath = false
            mafiaTargetPlayer.pendingDeath =
                mafiaTargetPlayer.mafiaPendingDeath ||
                mafiaTargetPlayer.sniperPendingDeath

            logEvent("🛡️ سپر زره‌پوش در برابر حمله مافیا شکست و او زنده ماند!")
        }
    }

    // بررسی شلیک تک‌تیرانداز
    if (sniper && sniperTargetPlayer) {
        if (sniperTargetPlayer.role === "رئیس مافیا") {
            sniperTargetPlayer.sniperHits++

            if (sniperTargetPlayer.sniperHits >= 2) {
                sniperTargetPlayer.sniperPendingDeath = true
                sniperTargetPlayer.pendingDeath =
                    sniperTargetPlayer.mafiaPendingDeath ||
                    sniperTargetPlayer.sniperPendingDeath

                logEvent("💀 رئیس مافیا برای بار دوم تیر خورد و کشته شد.")
            } else {
                logEvent("🎯 رئیس مافیا برای بار اول تیر خورد، اما زنده ماند.")
            }
        } else if (sniperTargetPlayer.role === "مافیای ساده") {
            sniperTargetPlayer.sniperPendingDeath = true
            sniperTargetPlayer.pendingDeath =
                sniperTargetPlayer.mafiaPendingDeath ||
                sniperTargetPlayer.sniperPendingDeath

            logEvent(`🎯 ${sniperTargetPlayer.name} با شلیک تک‌تیرانداز کشته شد.`)
        } else {
            sniper.sniperPendingDeath = true
            sniper.pendingDeath =
                sniper.mafiaPendingDeath ||
                sniper.sniperPendingDeath

            logEvent("💀 تک‌تیرانداز به شهروند شلیک کرد و خودش حذف شد.")
        }
    }

    if (
        mafiaTargetPlayer &&
        mafiaTargetPlayer.id == nightActions.doctorSaveId
    ) {
        logEvent(`💚 دکتر توانست ${doctorSavedPlayer.name} را از حمله مافیا نجات دهد.`)
    }

    let deadThisNight = []

    players.forEach(player => {
        if (player.status === "alive" && player.pendingDeath) {
            player.status = "dead"
            player.pendingDeath = false
            player.mafiaPendingDeath = false
            player.sniperPendingDeath = false
            deadThisNight.push(player.name)
        }
    })

    if (deadThisNight.length > 0) {
        deadThisNight.forEach(name => {
            logEvent(`💀 ${name} در پایان شب کشته شد.`)
        })
    } else {
        logEvent("☀️ هیچ بازیکنی در این شب کشته نشد.")
    }

    dayCount++
    phase = "روز " + dayCount
    phaseText.textContent = phase

    operationsPanel.hidden = true

    renderPlayers()
    fillTargetSelects()

    logEvent(`☀️ روز ${dayCount} آغاز شد.`)

    checkWinner()
})

function checkWinner() {
    const alive = getActivePlayers()

    const mafiaCount = alive.filter(p =>
        p.role === "رئیس مافیا" || p.role === "مافیای ساده"
    ).length

    const citizenCount = alive.length - mafiaCount

    if (mafiaCount === 0) {
        phase = "پایان بازی"
        phaseText.textContent = "🏆 شهروندان برنده شدند!"
        nightBtn.disabled = true
        dayBtn.disabled = true
        logEvent("🏆 بازی تمام شد؛ شهروندان پیروز شدند!")
    } else if (mafiaCount >= citizenCount) {
        phase = "پایان بازی"
        phaseText.textContent = "🏆 مافیا برنده شد!"
        nightBtn.disabled = true
        dayBtn.disabled = true
        logEvent("🏆 بازی تمام شد؛ مافیا پیروز شد!")
    }
}

renderPlayers()
updateStats()
