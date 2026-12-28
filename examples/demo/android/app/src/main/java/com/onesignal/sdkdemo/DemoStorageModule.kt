package com.onesignal.sdkdemo

import android.content.Context
import com.facebook.react.bridge.ReactApplicationContext

class DemoStorageModule(reactContext: ReactApplicationContext) : NativeDemoStorageSpec(reactContext) {
  private val preferences = reactContext.getSharedPreferences("demo_storage", Context.MODE_PRIVATE)

  override fun getName() = NAME

  override fun getString(key: String): String? = preferences.getString(key, null)

  // SharedPreferences treats a null value as a removal.
  override fun setString(key: String, value: String?) {
    preferences.edit().putString(key, value).apply()
  }

  companion object {
    const val NAME = "DemoStorage"
  }
}
