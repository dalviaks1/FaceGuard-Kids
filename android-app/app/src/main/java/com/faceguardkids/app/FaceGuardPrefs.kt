package com.faceguardkids.app

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.security.SecureRandom
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.abs

object FaceGuardPrefs {
    private const val PREFS_NAME = "faceguard_kids_prefs"
    private const val KEY_SALT = "pin_salt"
    private const val KEY_PIN_HASH = "pin_hash"
    private const val KEY_LOCKED_PACKAGES = "locked_packages"
    private const val KEY_GRACE_MINUTES = "grace_minutes"
    private const val KEY_GRACE_EXPIRY_JSON = "grace_expiry_json"
    private const val KEY_PROTECTION_ENABLED = "protection_enabled"
    private const val KEY_TRIAL_START = "trial_start_ms"
    private const val KEY_LIFETIME_UNLOCKED = "lifetime_unlocked"
    private const val KEY_FACE_SIGNATURE = "face_signature"
    private const val KEY_ACTIVITY_LOG = "activity_log_json"

    const val DEFAULT_PIN = "258046"
    const val TRIAL_DAYS = 7
    const val FREE_APP_LIMIT = 2
    const val PRODUCT_ID_LIFETIME = "faceguard_lifetime_unlock"

    private fun prefs(context: Context): SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun ensureInitialized(context: Context) {
        val p = prefs(context)
        if (!p.contains(KEY_TRIAL_START)) {
            p.edit().putLong(KEY_TRIAL_START, System.currentTimeMillis()).apply()
        }
        if (!p.contains(KEY_PIN_HASH) || !p.contains(KEY_SALT)) {
            setPin(context, DEFAULT_PIN)
        }
    }

    private fun generateSalt(): String {
        val bytes = ByteArray(16)
        SecureRandom().nextBytes(bytes)
        return bytes.joinToString("") { "%02x".format(it) }
    }

    private fun hashWithSalt(value: String, salt: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
        val bytes = digest.digest("$salt:$value".toByteArray(Charsets.UTF_8))
        return bytes.joinToString("") { "%02x".format(it) }
    }

    fun setPin(context: Context, pin: String) {
        val salt = generateSalt()
        val hash = hashWithSalt(pin, salt)
        prefs(context).edit()
            .putString(KEY_SALT, salt)
            .putString(KEY_PIN_HASH, hash)
            .apply()
    }

    fun verifyPin(context: Context, input: String): Boolean {
        val p = prefs(context)
        val salt = p.getString(KEY_SALT, null) ?: return false
        val savedHash = p.getString(KEY_PIN_HASH, null) ?: return false
        val candidate = hashWithSalt(input, salt)
        return MessageDigest.isEqual(
            savedHash.toByteArray(Charsets.UTF_8),
            candidate.toByteArray(Charsets.UTF_8)
        )
    }

    fun getLockedPackages(context: Context): Set<String> =
        prefs(context).getStringSet(KEY_LOCKED_PACKAGES, emptySet())?.toSet() ?: emptySet()

    fun setPackageLocked(context: Context, pkg: String, locked: Boolean) {
        val current = getLockedPackages(context).toMutableSet()
        if (locked) current.add(pkg) else current.remove(pkg)
        prefs(context).edit().putStringSet(KEY_LOCKED_PACKAGES, current).apply()
    }

    fun getGraceMinutes(context: Context): Int =
        prefs(context).getInt(KEY_GRACE_MINUTES, 15)

    fun setGraceMinutes(context: Context, minutes: Int) {
        prefs(context).edit().putInt(KEY_GRACE_MINUTES, minutes).apply()
    }

    fun grantGracePeriod(context: Context, pkg: String) {
        val minutes = getGraceMinutes(context)
        val expiry = System.currentTimeMillis() + minutes * 60_000L
        val obj = readGraceMap(context)
        obj.put(pkg, expiry)
        prefs(context).edit().putString(KEY_GRACE_EXPIRY_JSON, obj.toString()).apply()
    }

    fun hasActiveGracePeriod(context: Context, pkg: String): Boolean {
        val expiry = readGraceMap(context).optLong(pkg, 0L)
        return expiry > System.currentTimeMillis()
    }

    private fun readGraceMap(context: Context): JSONObject {
        val raw = prefs(context).getString(KEY_GRACE_EXPIRY_JSON, "{}") ?: "{}"
        return try {
            JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }

    fun isProtectionEnabled(context: Context): Boolean =
        prefs(context).getBoolean(KEY_PROTECTION_ENABLED, false)

    fun setProtectionEnabled(context: Context, enabled: Boolean) {
        prefs(context).edit().putBoolean(KEY_PROTECTION_ENABLED, enabled).apply()
    }

    fun isLifetimeUnlocked(context: Context): Boolean =
        prefs(context).getBoolean(KEY_LIFETIME_UNLOCKED, false)

    fun setLifetimeUnlocked(context: Context, unlocked: Boolean) {
        prefs(context).edit().putBoolean(KEY_LIFETIME_UNLOCKED, unlocked).apply()
    }

    fun getTrialDaysLeft(context: Context): Int {
        ensureInitialized(context)
        val started = prefs(context).getLong(KEY_TRIAL_START, System.currentTimeMillis())
        val elapsedDays = ((System.currentTimeMillis() - started) / (24L * 60L * 60L * 1000L)).toInt()
        return (TRIAL_DAYS - elapsedDays).coerceAtLeast(0)
    }

    fun canLockMoreApps(context: Context): Boolean {
        if (isLifetimeUnlocked(context) || getTrialDaysLeft(context) > 0) return true
        return getLockedPackages(context).size < FREE_APP_LIMIT
    }

    fun saveFaceSignature(context: Context, signature: FloatArray) {
        val arr = JSONArray()
        signature.forEach { arr.put(it.toDouble()) }
        prefs(context).edit().putString(KEY_FACE_SIGNATURE, arr.toString()).apply()
    }

    fun hasFaceEnrolled(context: Context): Boolean =
        !prefs(context).getString(KEY_FACE_SIGNATURE, null).isNullOrBlank()

    fun matchesFaceSignature(context: Context, candidate: FloatArray): Boolean {
        val raw = prefs(context).getString(KEY_FACE_SIGNATURE, null) ?: return false
        return try {
            val arr = JSONArray(raw)
            if (arr.length() != candidate.size) return false
            var totalDiff = 0f
            for (i in 0 until arr.length()) {
                totalDiff += abs(arr.getDouble(i).toFloat() - candidate[i])
            }
            val avgDiff = totalDiff / arr.length()
            avgDiff < 0.22f
        } catch (_: Exception) {
            false
        }
    }

    fun logEvent(context: Context, appLabel: String, outcome: String) {
        val raw = prefs(context).getString(KEY_ACTIVITY_LOG, "[]") ?: "[]"
        val arr = try {
            JSONArray(raw)
        } catch (_: Exception) {
            JSONArray()
        }
        val stamp = SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault()).format(Date())
        val entry = JSONObject().apply {
            put("time", stamp)
            put("app", appLabel)
            put("outcome", outcome)
        }
        val updated = JSONArray()
        updated.put(entry)
        val limit = minOf(arr.length(), 99)
        for (i in 0 until limit) {
            updated.put(arr.getJSONObject(i))
        }
        prefs(context).edit().putString(KEY_ACTIVITY_LOG, updated.toString()).apply()
    }

    fun getActivityLog(context: Context): List<String> {
        val raw = prefs(context).getString(KEY_ACTIVITY_LOG, "[]") ?: "[]"
        return try {
            val arr = JSONArray(raw)
            List(arr.length()) { idx ->
                val obj = arr.getJSONObject(idx)
                "${obj.optString("time")} · ${obj.optString("app")} — ${obj.optString("outcome")}"
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun clearAllLocalData(context: Context) {
        val unlocked = isLifetimeUnlocked(context)
        prefs(context).edit().clear().apply()
        if (unlocked) setLifetimeUnlocked(context, true)
        ensureInitialized(context)
    }
}
