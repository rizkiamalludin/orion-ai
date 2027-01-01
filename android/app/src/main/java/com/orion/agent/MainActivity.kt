package com.orion.agent

import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(32, 32, 32, 32)
            setBackgroundColor(0xFFF5F5F2.toInt())
        }

        val title = TextView(this).apply {
            text = "ORION AGENT"
            textSize = 28f
            setTextColor(0xFF171717.toInt())
            gravity = Gravity.CENTER
        }

        val version = TextView(this).apply {
            text = "Versi 2.0 Beta · Android"
            textSize = 14f
            setTextColor(0xFF666666.toInt())
            gravity = Gravity.CENTER
        }

        val status = TextView(this).apply {
            text = "Fondasi aplikasi berhasil dimuat. Integrasi AI dan kontrol perangkat belum diaktifkan."
            textSize = 15f
            setTextColor(0xFF333333.toInt())
            gravity = Gravity.CENTER
            setPadding(0, 28, 0, 28)
        }

        val safety = TextView(this).apply {
            text = "Kontrol perangkat akan meminta izin secara terbuka dan meminta konfirmasi sebelum tindakan penting."
            textSize = 13f
            setTextColor(0xFF666666.toInt())
            gravity = Gravity.CENTER
        }

        val closeButton = Button(this).apply {
            text = "Tutup"
            setOnClickListener { finish() }
        }

        root.addView(title, matchWrap())
        root.addView(version, matchWrap())
        root.addView(status, matchWrap())
        root.addView(safety, matchWrap())
        root.addView(closeButton, matchWrap())
        setContentView(root)
    }

    private fun matchWrap() = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
    )
}
