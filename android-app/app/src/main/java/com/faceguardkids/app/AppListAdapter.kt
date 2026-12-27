package com.faceguardkids.app

import android.graphics.drawable.Drawable
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.materialswitch.MaterialSwitch

data class InstalledAppItem(
    val packageName: String,
    val label: String,
    val icon: Drawable,
    var isLocked: Boolean
)

class AppListAdapter(
    private val items: MutableList<InstalledAppItem>,
    private val onToggleAttempt: (item: InstalledAppItem, wantLocked: Boolean) -> Boolean
) : RecyclerView.Adapter<AppListAdapter.AppViewHolder>() {

    class AppViewHolder(view: View) : RecyclerView.ViewHolder(view) {
        val icon: ImageView = view.findViewById(R.id.appRowIcon)
        val name: TextView = view.findViewById(R.id.appRowName)
        val status: TextView = view.findViewById(R.id.appRowStatus)
        val toggle: MaterialSwitch = view.findViewById(R.id.appRowSwitch)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): AppViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_app_row, parent, false)
        return AppViewHolder(view)
    }

    override fun getItemCount(): Int = items.size

    override fun onBindViewHolder(holder: AppViewHolder, position: Int) {
        val item = items[position]
        holder.icon.setImageDrawable(item.icon)
        holder.name.text = item.label
        holder.status.text = if (item.isLocked) "Protected by Face / PIN" else "Open"

        holder.toggle.setOnCheckedChangeListener(null)
        holder.toggle.isChecked = item.isLocked
        holder.toggle.setOnCheckedChangeListener { _, checked ->
            val allowed = onToggleAttempt(item, checked)
            if (allowed) {
                item.isLocked = checked
                holder.status.text = if (checked) "Protected by Face / PIN" else "Open"
            } else {
                holder.toggle.setOnCheckedChangeListener(null)
                holder.toggle.isChecked = item.isLocked
                holder.toggle.setOnCheckedChangeListener { _, retryChecked ->
                    val ok = onToggleAttempt(item, retryChecked)
                    if (ok) {
                        item.isLocked = retryChecked
                        holder.status.text = if (retryChecked) "Protected by Face / PIN" else "Open"
                    } else {
                        holder.toggle.isChecked = item.isLocked
                    }
                }
            }
        }
    }

    fun replaceAll(newItems: List<InstalledAppItem>) {
        items.clear()
        items.addAll(newItems)
        notifyDataSetChanged()
    }
}
