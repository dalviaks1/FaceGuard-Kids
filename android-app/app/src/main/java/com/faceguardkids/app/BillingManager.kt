package com.faceguardkids.app

import android.app.Activity
import android.content.Context
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams

class BillingManager(
    private val context: Context,
    private val onStatusChanged: (unlocked: Boolean, message: String?) -> Unit
) : PurchasesUpdatedListener {

    private val pendingParams = PendingPurchasesParams.newBuilder()
        .enableOneTimeProducts()
        .build()

    private val billingClient: BillingClient = BillingClient.newBuilder(context)
        .setListener(this)
        .enablePendingPurchases(pendingParams)
        .build()

    private var lifetimeProduct: ProductDetails? = null

    fun start() {
        if (billingClient.isReady) {
            queryProductAndPurchases()
            return
        }
        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    queryProductAndPurchases()
                }
            }

            override fun onBillingServiceDisconnected() {
                // Next user action will retry connection automatically
            }
        })
    }

    fun end() {
        if (billingClient.isReady) {
            billingClient.endConnection()
        }
    }

    fun launchPurchase(activity: Activity) {
        val details = lifetimeProduct
        if (!billingClient.isReady || details == null) {
            start()
            onStatusChanged(
                FaceGuardPrefs.isLifetimeUnlocked(context),
                "Connecting to Google Play Store… please try again in a moment."
            )
            return
        }
        val params = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(
                listOf(
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)
                        .build()
                )
            )
            .build()
        billingClient.launchBillingFlow(activity, params)
    }

    fun restorePurchases() {
        if (!billingClient.isReady) {
            start()
            onStatusChanged(
                FaceGuardPrefs.isLifetimeUnlocked(context),
                "Connecting to Google Play Store to check purchases…"
            )
            return
        }
        queryOwnedPurchases(showMessage = true)
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
        when (result.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                purchases?.forEach { handlePurchase(it) }
            }
            BillingClient.BillingResponseCode.USER_CANCELED -> {
                onStatusChanged(FaceGuardPrefs.isLifetimeUnlocked(context), "Purchase canceled.")
            }
            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> {
                queryOwnedPurchases(showMessage = true)
            }
            else -> {
                onStatusChanged(
                    FaceGuardPrefs.isLifetimeUnlocked(context),
                    "Payment could not be completed (${result.debugMessage})."
                )
            }
        }
    }

    private fun queryProductAndPurchases() {
        val productQuery = QueryProductDetailsParams.newBuilder()
            .setProductList(
                listOf(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(FaceGuardPrefs.PRODUCT_ID_LIFETIME)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build()
                )
            )
            .build()

        billingClient.queryProductDetailsAsync(productQuery) { result, queryProductDetailsResult ->
            val detailsList = queryProductDetailsResult.productDetailsList
            if (result.responseCode == BillingClient.BillingResponseCode.OK && detailsList.isNotEmpty()) {
                lifetimeProduct = detailsList.first()
            }
        }
        queryOwnedPurchases(showMessage = false)
    }

    private fun queryOwnedPurchases(showMessage: Boolean) {
        val params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP)
            .build()
        billingClient.queryPurchasesAsync(params) { result, purchases ->
            if (result.responseCode != BillingClient.BillingResponseCode.OK) return@queryPurchasesAsync
            val owned = purchases.any {
                it.products.contains(FaceGuardPrefs.PRODUCT_ID_LIFETIME) &&
                    it.purchaseState == Purchase.PurchaseState.PURCHASED
            }
            if (owned) {
                purchases.filter { it.products.contains(FaceGuardPrefs.PRODUCT_ID_LIFETIME) }
                    .forEach { handlePurchase(it) }
            } else if (showMessage) {
                onStatusChanged(false, "No previous ₹99 unlock found on this Google account.")
            }
        }
    }

    private fun handlePurchase(purchase: Purchase) {
        if (!purchase.products.contains(FaceGuardPrefs.PRODUCT_ID_LIFETIME)) return
        if (purchase.purchaseState != Purchase.PurchaseState.PURCHASED) return

        FaceGuardPrefs.setLifetimeUnlocked(context, true)
        if (!purchase.isAcknowledged) {
            val ack = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchase.purchaseToken)
                .build()
            billingClient.acknowledgePurchase(ack) {
                onStatusChanged(true, "Unlocked forever! Unlimited apps are now available.")
            }
        } else {
            onStatusChanged(true, "Unlocked forever! Unlimited apps are now available.")
        }
    }
}
