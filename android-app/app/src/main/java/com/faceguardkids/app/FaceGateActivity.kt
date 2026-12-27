package com.faceguardkids.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.abs

class FaceGateActivity : AppCompatActivity() {

    private lateinit var previewView: PreviewView
    private lateinit var titleText: TextView
    private lateinit var statusText: TextView
    private lateinit var actionButton: Button
    private lateinit var pinInput: EditText
    private lateinit var pinUnlockButton: Button
    private lateinit var pinSection: View

    private var mode: String = MODE_VERIFY
    private var targetPkg: String = ""
    private var targetLabel: String = "Locked app"
    private var latestSignature: FloatArray? = null
    private var previousCenterLuma: Float = -1f
    private var motionDetected: Boolean = false
    private var cameraExecutor: ExecutorService? = null

    private val cameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) {
                startFrontCamera()
            } else {
                statusText.text = "Camera permission denied. Use your 6-digit Parent PIN below."
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_face_gate)

        FaceGuardPrefs.ensureInitialized(this)
        mode = intent.getStringExtra(EXTRA_MODE) ?: MODE_VERIFY
        targetPkg = intent.getStringExtra(EXTRA_TARGET_PACKAGE) ?: ""
        targetLabel = resolveAppLabel(targetPkg)

        previewView = findViewById(R.id.cameraPreview)
        titleText = findViewById(R.id.gateTitle)
        statusText = findViewById(R.id.gateStatus)
        actionButton = findViewById(R.id.gatePrimaryAction)
        pinInput = findViewById(R.id.gatePinInput)
        pinUnlockButton = findViewById(R.id.gatePinButton)
        pinSection = findViewById(R.id.gatePinSection)

        cameraExecutor = Executors.newSingleThreadExecutor()

        if (mode == MODE_ENROLL) {
            titleText.text = "Enroll Parent Face"
            statusText.text = "Look straight at the camera and tap Save Face Profile. Stored locally only."
            actionButton.text = "Save Face Profile"
            pinSection.visibility = View.GONE
        } else {
            titleText.text = "$targetLabel is locked"
            statusText.text = if (FaceGuardPrefs.hasFaceEnrolled(this)) {
                "Blink slightly and tap Verify Face, or enter your Parent PIN."
            } else {
                "No face enrolled yet. Enter your 6-digit Parent PIN to unlock."
            }
            actionButton.text = "Verify Face"
            pinSection.visibility = View.VISIBLE
        }

        actionButton.setOnClickListener { handleCameraAction() }
        pinUnlockButton.setOnClickListener { handlePinUnlock() }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (mode == MODE_ENROLL) {
                    finish()
                } else {
                    goHome()
                }
            }
        })

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
            == PackageManager.PERMISSION_GRANTED
        ) {
            startFrontCamera()
        } else {
            cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    override fun onDestroy() {
        cameraExecutor?.shutdown()
        super.onDestroy()
    }

    private fun startFrontCamera() {
        val providerFuture = ProcessCameraProvider.getInstance(this)
        providerFuture.addListener({
            val cameraProvider = providerFuture.get()
            val preview = Preview.Builder().build().also {
                it.setSurfaceProvider(previewView.surfaceProvider)
            }
            val analyzer = ImageAnalysis.Builder()
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .build()
                .also { analysis ->
                    analysis.setAnalyzer(cameraExecutor ?: return@also) { image ->
                        analyzeFrame(image)
                    }
                }

            try {
                cameraProvider.unbindAll()
                cameraProvider.bindToLifecycle(
                    this,
                    CameraSelector.DEFAULT_FRONT_CAMERA,
                    preview,
                    analyzer
                )
            } catch (_: Exception) {
                runOnUiThread {
                    statusText.text = "Front camera unavailable. Use your 6-digit Parent PIN below."
                }
            }
        }, ContextCompat.getMainExecutor(this))
    }

    private fun analyzeFrame(image: ImageProxy) {
        try {
            val plane = image.planes[0]
            val buffer = plane.buffer
            val rowStride = plane.rowStride
            val pixelStride = plane.pixelStride
            val width = image.width
            val height = image.height

            val grid = 4
            val sig = FloatArray(grid * grid)
            val startX = width / 4
            val startY = height / 4
            val cellW = maxOf(1, (width / 2) / grid)
            val cellH = maxOf(1, (height / 2) / grid)

            var totalSum = 0f
            for (gy in 0 until grid) {
                for (gx in 0 until grid) {
                    var sum = 0f
                    var count = 0
                    val yBase = startY + gy * cellH
                    val xBase = startX + gx * cellW
                    var y = yBase
                    while (y < minOf(height, yBase + cellH)) {
                        var x = xBase
                        while (x < minOf(width, xBase + cellW)) {
                            val idx = y * rowStride + x * pixelStride
                            if (idx < buffer.limit()) {
                                sum += (buffer.get(idx).toInt() and 0xFF) / 255f
                                count++
                            }
                            x += 4
                        }
                        y += 4
                    }
                    val avg = if (count > 0) sum / count else 0f
                    sig[gy * grid + gx] = avg
                    totalSum += avg
                }
            }

            val mean = totalSum / sig.size
            if (previousCenterLuma >= 0f && abs(mean - previousCenterLuma) > 0.015f) {
                motionDetected = true
            }
            previousCenterLuma = mean

            val normalized = if (mean > 0.01f) {
                FloatArray(sig.size) { sig[it] / mean }
            } else {
                sig
            }
            latestSignature = normalized
        } catch (_: Exception) {
            // Skip malformed frame safely
        } finally {
            image.close()
        }
    }

    private fun handleCameraAction() {
        val sig = latestSignature
        if (sig == null) {
            statusText.text = "Waiting for camera preview… please hold steady."
            return
        }

        if (mode == MODE_ENROLL) {
            FaceGuardPrefs.saveFaceSignature(this, sig)
            FaceGuardPrefs.logEvent(this, "Parent Face", "Enrolled locally")
            Toast.makeText(this, "Face profile saved on this device.", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        if (!FaceGuardPrefs.hasFaceEnrolled(this)) {
            statusText.text = "Please enroll your face in Settings or use your 6-digit Parent PIN."
            return
        }

        if (!motionDetected) {
            statusText.text = "Please blink or move slightly for liveness check, then tap Verify."
            return
        }

        if (FaceGuardPrefs.matchesFaceSignature(this, sig)) {
            FaceGuardPrefs.grantGracePeriod(this, targetPkg)
            FaceGuardPrefs.logEvent(this, targetLabel, "Unlocked with Face")
            finish()
        } else {
            FaceGuardPrefs.logEvent(this, targetLabel, "Blocked (unrecognized face)")
            statusText.text = "Face did not match. Try brighter light or enter your Parent PIN."
        }
    }

    private fun handlePinUnlock() {
        val pin = pinInput.text.toString().trim()
        if (pin.length != 6) {
            statusText.text = "Enter your 6-digit Parent PIN."
            return
        }
        if (FaceGuardPrefs.verifyPin(this, pin)) {
            FaceGuardPrefs.grantGracePeriod(this, targetPkg)
            FaceGuardPrefs.logEvent(this, targetLabel, "Unlocked with Parent PIN")
            finish()
        } else {
            FaceGuardPrefs.logEvent(this, targetLabel, "Blocked (wrong PIN)")
            pinInput.setText("")
            statusText.text = "Wrong PIN. Try again."
        }
    }

    private fun resolveAppLabel(pkg: String): String {
        if (pkg.isBlank()) return "Locked app"
        return try {
            val info = packageManager.getApplicationInfo(pkg, 0)
            packageManager.getApplicationLabel(info).toString()
        } catch (_: Exception) {
            pkg
        }
    }

    private fun goHome() {
        val home = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        startActivity(home)
        finish()
    }

    companion object {
        const val EXTRA_TARGET_PACKAGE = "extra_target_package"
        const val EXTRA_MODE = "extra_mode"
        const val MODE_VERIFY = "verify"
        const val MODE_ENROLL = "enroll"
    }
}
