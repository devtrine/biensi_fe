import React, { useState, useRef } from "react"
import { User } from "lucide-react"
import { message } from "antd"
import { useCurrentUser, useUpdateProfile } from "../../hooks/use-auth"
import { getErrorMessage } from "../../lib/api/client"

const DEFAULT_AVATAR_URL =
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80"

export const SettingsPage: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [messageApi, contextHolder] = message.useMessage()

  const { data: profile } = useCurrentUser()
  const updateMutation = useUpdateProfile()

  const [draft, setDraft] = useState<{
    name?: string
    email?: string
    phoneNumber?: string
    photoUrl?: string
  }>({})

  const name = draft.name ?? (profile?.name || "Muntazier")
  const email = draft.email ?? (profile?.email || "muntazier@biensi.co.id")
  const role = profile?.role || "Admin HR Senior"
  const phoneNumber =
    draft.phoneNumber ?? (profile?.phoneNumber || "+62 22 7300-3333 (Ext Kantor Pusat 201)")
  const photoUrl = draft.photoUrl ?? (profile?.photoUrl || DEFAULT_AVATAR_URL)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    updateMutation.mutate(
      { name, email, phoneNumber, photoUrl },
      {
        onSuccess: () => {
          messageApi.success({
            content: "Profil administrator berhasil disimpan!",
            duration: 3,
          })
        },
        onError: (err: unknown) => {
          messageApi.error({
            content: getErrorMessage(err) || "Gagal menyimpan perubahan profil.",
            duration: 3,
          })
        },
      }
    )
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append('photo', file)
    formData.append('name', name)
    formData.append('email', email)
    formData.append('phoneNumber', phoneNumber)
    updateMutation.mutate(formData, {
      onSuccess: (updated) => {
        if (updated?.photoUrl) {
          setDraft((prev) => ({ ...prev, photoUrl: updated.photoUrl }))
        }
        messageApi.success({
          content: "Foto profil berhasil diperbarui!",
          duration: 3,
        })
      },
      onError: (err: unknown) => {
        messageApi.error({
          content: getErrorMessage(err) || "Gagal mengunggah foto profil.",
          duration: 3,
        })
      },
    })
  }

  return (
    <div className="space-y-6">
      {contextHolder}

      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Pengaturan Akun & Sistem
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Kelola profil administrator, autentikasi keamanan, pemicu notifikasi waspada, dan preferensi tampilan
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1 text-xs font-bold">
          <button
            type="button"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all bg-slate-900 text-white shadow-xs"
          >
            <User className="w-4 h-4" />
            <span>Profil Admin</span>
          </button>
        </div>

        <div className="md:col-span-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
          <form onSubmit={handleSave} className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                Profil Administrator
              </h3>
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/png,image/jpeg,image/gif"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <img
                  src={photoUrl}
                  alt="Avatar"
                  className="w-16 h-16 rounded-2xl object-cover ring-2 ring-red-500/20"
                />
                <div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Ganti Foto Profil
                  </button>
                  <p className="text-[11px] text-slate-400 mt-1">
                    JPG, GIF atau PNG. Ukuran maksimal 2MB
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Alamat Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jabatan Resmi
                  </label>
                  <input
                    type="text"
                    value={role}
                    readOnly
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nomor Telepon Kantor
                  </label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, phoneNumber: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#c8102e] hover:bg-red-700 rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan Profil"}
                </button>
              </div>
            </form>
        </div>
      </div>
    </div>
  )
}
