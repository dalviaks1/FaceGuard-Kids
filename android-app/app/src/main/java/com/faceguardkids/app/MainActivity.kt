package com.faceguardkids.app

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.provider.Settings
import android.text.InputType
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView

class MainActivity : AppCompatActivity() {

    private lateinit var planBadge: TextView
    private lateinit var unlockButton: Button
    private lateinit var usageStatus: TextView
    private lateinit var overlayStatus: TextView
    private lateinit var protectionButton: Button
    private lateinit var faceButton: Button
    private lateinit var graceButton: Button
    private lateinit var appListAdapter: AppListAdapter
    private lateinit var billingManager: BillingManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        FaceGuardPrefs.ensureInitialized(this)

        planBadge = findViewById(R.id.planBadge)
        unlockButton = findViewById(R.id.btnUnlockForever)
        usageStatus = findViewById(R.id.txtUsageStatus)
        overlayStatus = findViewById(R.id.txtOverlayStatus)
        protectionButton = findViewById(R.id.btnToggleProtection)
        faceButton = findViewById(R.id.btnEnrollFace)
        graceButton = findViewById(R.id.btnGracePeriod)

        billingManager = BillingManager(this) { _, message ->
            runOnUiThread {
                updatePlanUi()
                if (!message.isNullOrBlank()) {
                    Toast.makeText(this, message, Toast.LENGTH_LONG).show()
                }
            }
        }
        billingManager.start()

        val recycler = findViewById<RecyclerView>(R.id.recyclerApps)
        recycler.layoutManager = LinearLayoutManager(this)
        appListAdapter = AppListAdapter(mutableListOf()) { item, wantLocked ->
            if (wantLocked && !FaceGuardPrefs.canLockMoreApps(this)) {
                Toast.makeText(
                    this,
                    "Free trial ended: keep 2 apps free or unlock unlimited apps for ₹99 once.",
                    Toast.LENGTH_LONG
                ).show()
                billingManager.launchPurchase(this)
                return@AppListAdapter false
            }
            FaceGuardPrefs.setPackageLocked(this, item.packageName, wantLocked)
            true
        }
        recycler.adapter = appListAdapter

        unlockButton.setOnClickListener { billingManager.launchPurchase(this) }
        findViewById<Button>(R.id.btnGrantUsage).setOnClickListener {
            showDisclosureAndOpen(
                "Usage Access",
                "FaceGuard Kids uses Usage Access to detect when a parent-locked app is opened on this device and immediately display the parent face-scan lock screen. App usage stays locally on this device and is never sold or shared."
            ) {
                startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
            }
        }
        findViewById<Button>(R.id.btnGrantOverlay).setOnClickListener {
            showDisclosureAndOpen(
                "Display Over Other Apps",
                "FaceGuard Kids uses Display Over Other Apps to show the parent face-scan screen before a locked app can be used."
            ) {
                startActivity(
                    Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:$packageName")
                    )
                )
            }
        }
        faceButton.setOnClickListener {
            val intent = Intent(this, FaceGateActivity::class.java).apply {
                putExtra(FaceGateActivity.EXTRA_MODE, FaceGateActivity.MODE_ENROLL)
            }
            startActivity(intent)
        }
        findViewById<Button>(R.id.btnChangePin).setOnClickListener { showChangePinDialog() }
        graceButton.setOnClickListener { showGraceDialog() }
        protectionButton.setOnClickListener { toggleProtectionService() }
        findViewById<Button>(R.id.btnActivityLog).setOnClickListener { showActivityLogDialog() }
        findViewById<Button>(R.id.btnRestorePurchase).setOnClickListener {
            billingManager.restorePurchases()
        }
        findViewById<Button>(R.id.btnClearData).setOnClickListener { showClearDataDialog() }
    }

    override fun onResume() {
        super.onResume()
        updatePlanUi()
        updatePermissionUi()
        updateProtectionUi()
        loadInstalledApps()
    }

    override fun onDestroy() {
        billingManager.end()
        super.onDestroy()
    }

    private fun updatePlanUi() {
        if (FaceGuardPrefs.isLifetimeUnlocked(this)) {
            planBadge.text = "Unlocked Forever · Unlimited locked apps"
            unlockButton.isEnabled = false
            unlockButton.text = "Lifetime Unlocked ✓"
        } else {
            val daysLeft = FaceGuardPrefs.getTrialDaysLeft(this)
            if (daysLeft > 0) {
                planBadge.text = "$daysLeft days left in free trial · ₹99 once after trial"
            } else {
                planBadge.text = "Free plan (2 apps max) · Unlock unlimited for ₹99 once"
            }
            unlockButton.isEnabled = true
            unlockButton.text = "Unlock Forever · ₹99 once"
        }
        faceButton.text = if (FaceGuardPrefs.hasFaceEnrolled(this)) {
            "Re-enroll Face ✓"
        } else {
            "Enroll Parent Face"
        }
        graceButton.text = "Stay Open: ${FaceGuardPrefs.getGraceMinutes(this)} min"
    }

    private fun updatePermissionUi() {
        usageStatus.text = if (hasUsageAccess()) "Granted ✓" else "Needed"
        overlayStatus.text = if (Settings.canDrawOverlays(this)) "Granted ✓" else "Needed"
    }

    private fun updateProtectionUi() {
        val enabled = FaceGuardPrefs.isProtectionEnabled(this)
        protectionButton.text = if (enabled) "Stop Protection" else "Start Protection"
    }

    private fun toggleProtectionService() {
        val currentlyEnabled = FaceGuardPrefs.isProtectionEnabled(this)
        if (!currentlyEnabled && (!hasUsageAccess() || !Settings.canDrawOverlays(this))) {
            Toast.makeText(
                this,
                "Grant Usage Access and Display Over Other Apps first.",
                Toast.LENGTH_LONG
            ).show()
            return
        }
        val next = !currentlyEnabled
        FaceGuardPrefs.setProtectionEnabled(this, next)
        val serviceIntent = Intent(this, AppLockMonitorService::class.java)
        if (next) {
            ContextCompat.startForegroundService(this, serviceIntent)
            Toast.makeText(this, "FaceGuard protection started.", Toast.LENGTH_SHORT).show()
        } else {
            stopService(serviceIntent)
            Toast.makeText(this, "FaceGuard protection paused.", Toast.LENGTH_SHORT).show()
        }
        updateProtectionUi()
    }

    private fun hasUsageAccess(): Boolean {
        return try {
            val appOps = getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
            val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                appOps.unsafeCheckOpNoThrow(
                    AppOpsManager.OPSTR_GET_USAGE_STATS,
                    Process.myUid(),
                    packageName
                )
            } else {
                @Suppress("DEPRECATION")
                appOps.checkOpNoThrow(
                    AppOpsManager.OPSTR_GET_USAGE_STATS,
                    Process.myUid(),
                    packageName
                )
            }
            mode == AppOpsManager.MODE_ALLOWED
        } catch (_: Exception) {
            false
        }
    }

    private fun loadInstalledApps() {
        val pm = packageManager
        val intent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val lockedSet = FaceGuardPrefs.getLockedPackages(this)
        val apps = pm.queryIntentActivities(intent, 0)
            .mapNotNull { info ->
                val pkg = info.activityInfo.packageName
                if (pkg == packageName) return@mapNotNull null
                InstalledAppItem(
                    packageName = pkg,
                    label = info.loadLabel(pm).toString(),
                    icon = info.loadIcon(pm),
                    isLocked = lockedSet.contains(pkg)
                )
            }
            .distinctBy { it.packageName }
            .sortedWith(compareByDescending<InstalledAppItem> { it.isLocked }.thenBy { it.label.lowercase() })

        appListAdapter.replaceAll(apps)
    }

    private fun showDisclosureAndOpen(title: String, message: String, onAccept: () -> Unit) {
        AlertDialog.Builder(this)
            .setTitle(title)
            .setMessage(message)
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Continue to Settings") { _, _ -> onAccept() }
            .show()
    }

    private fun showChangePinDialog() {
        val input = EditText(this).apply {
            hint = "New 6-digit PIN"
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
        }
        AlertDialog.Builder(this)
            .setTitle("Set 6-Digit Parent PIN")
            .setMessage("This backup PIN unlocks locked apps if lighting is low. Default PIN is ${FaceGuardPrefs.DEFAULT_PIN}.")
            .setView(input)
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Save PIN") { _, _ ->
                val pin = input.text.toString().trim()
                if (pin.length == 6 && pin.all { it.isDigit() }) {
                    FaceGuardPrefs.setPin(this, pin)
                    Toast.makeText(this, "Parent PIN updated.", Toast.LENGTH_SHORT).show()
                } else {
                    Toast.makeText(this, "Please enter exactly 6 digits.", Toast.LENGTH_SHORT).show()
                }
            }
            .show()
    }

    private fun showGraceDialog() {
        val options = arrayOf("5 minutes", "15 minutes", "30 minutes")
        val values = intArrayOf(5, 15, 30)
        AlertDialog.Builder(this)
            .setTitle("Keep App Open After Unlock")
            .setItems(options) { _, which ->
                FaceGuardPrefs.setGraceMinutes(this, values[which])
                updatePlanUi()
            }
            .show()
    }

    private fun showActivityLogDialog() {
        val entries = FaceGuardPrefs.getActivityLog(this)
        val message = if (entries.isEmpty()) {
            "No activity recorded yet."
        } else {
            entries.joinToString("\n\n")
        }
        AlertDialog.Builder(this)
            .setTitle("Local Activity Log")
            .setMessage(message)
            .setPositiveButton("Close", null)
            .show()
    }

    private fun showClearDataDialog() {
        AlertDialog.Builder(this)
            .setTitle("Clear All Local Data?")
            .setMessage("This removes your saved face signature, locked app list, PIN, and activity log from this phone.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Clear Data") { _, _ ->
                stopService(Intent(this, AppLockMonitorService::class.java))
                FaceGuardPrefs.clearAllLocalData(this)
                updatePlanUi()
                updateProtectionUi()
                loadInstalledApps()
                Toast.makeText(this, "Local data cleared.", Toast.LENGTH_SHORT).show()
            }
            .show()
    }
}
