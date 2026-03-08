'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { 
  Settings, 
  Package, 
  CreditCard, 
  User, 
  ChevronRight, 
  FileText 
} from 'lucide-react'

// ✅ Formatage adapté au contexte local (DZD)
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('fr-DZ', {
    style: 'currency',
    currency: 'DZD',
    minimumFractionDigits: 0
  }).format(amount || 0)
}

interface MerchantSettingsTabProps {
  merchantId: string;
  merchantInfo: any;
}

export default function MerchantSettingsTab({ merchantId, merchantInfo }: MerchantSettingsTabProps) {
  const [orderGroups, setOrderGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchMerchantData = async () => {
    setLoading(true)
    try {
      // On récupère les commandes
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('created_at', { ascending: false })

      if (error) throw error

      // ✅ LOGIQUE DE GROUPAGE CORRIGÉE : On additionne les prix par order_group_id
      const groupsMap = new Map()

      data?.forEach(order => {
        const groupId = order.order_group_id || `single-${order.id}`
        
        if (!groupsMap.has(groupId)) {
          groupsMap.set(groupId, {
            order_group_id: groupId,
            created_at: order.created_at,
            total_amount: 0,
            status: order.status,
            items_count: 0
          })
        }
        
        const currentGroup = groupsMap.get(groupId)
        currentGroup.total_amount += (Number(order.total_price) || 0)
        currentGroup.items_count += 1
      })

      setOrderGroups(Array.from(groupsMap.values()))
    } catch (err) {
      console.error('Erreur:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (merchantId) fetchMerchantData()
  }, [merchantId])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'validated': return 'text-emerald-600 bg-emerald-50 border-emerald-100'
      case 'pending': return 'text-amber-600 bg-amber-50 border-amber-100'
      case 'cancelled': return 'text-red-600 bg-red-50 border-red-100'
      default: return 'text-blue-600 bg-blue-50 border-blue-100'
    }
  }

  if (loading) return (
    <div className="p-12 text-center flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-500 animate-pulse">Synchronisation des données...</p>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      {/* Header Profil */}
      <div className="bg-white border-2 border-gray-100 rounded-3xl p-8 shadow-sm flex flex-col md:flex-row items-center gap-6">
        <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
          <User size={48} />
        </div>
        <div className="text-center md:text-left space-y-1">
          <h2 className="text-3xl font-black text-gray-900">{merchantInfo?.name || 'Ma Boutique'}</h2>
          <div className="flex items-center justify-center md:justify-start gap-2 text-gray-500 font-medium">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            {/* On convertit merchantId en String pour éviter le crash si c'est un nombre */}
ID: {String(merchantId || '').split('-')[0]} • Oran, DZ
          </div>
        </div>
      </div>

      {/* Liste des commandes groupées */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-xl font-bold flex items-center gap-2 text-gray-800">
            <Package className="text-emerald-600" size={24} />
            Flux de commandes
          </h3>
          <span className="text-sm font-bold bg-gray-100 px-3 py-1 rounded-full text-gray-600">
            {orderGroups.length} groupes
          </span>
        </div>
        
        <div className="grid gap-4">
          {orderGroups.length > 0 ? (
            orderGroups.map((group) => (
              <div 
                key={group.order_group_id} 
                className="group bg-white border-2 border-gray-100 rounded-2xl p-6 hover:border-emerald-400 transition-all hover:shadow-xl hover:shadow-emerald-500/5 cursor-pointer"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-gray-900">#{group.order_group_id.slice(-6).toUpperCase()}</span>
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase border ${getStatusColor(group.status)}`}>
                        {group.status}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-400 flex items-center gap-1">
                      <Clock size={14} />
                      {new Date(group.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Montant Total</div>
                    <div className="text-2xl font-black text-emerald-600">
                      {formatCurrency(group.total_amount)}
                    </div>
                    <div className="text-[10px] text-gray-400 font-bold">{group.items_count} article(s) dans ce lot</div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center p-16 border-2 border-dashed border-gray-200 rounded-3xl text-gray-400 bg-gray-50/50">
              <Package size={48} className="mx-auto mb-4 opacity-20" />
              <p className="font-bold">Aucun flux de transaction détecté.</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button className="flex items-center justify-between p-6 bg-blue-50/50 border-2 border-blue-100 rounded-2xl hover:bg-blue-50 transition-colors group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-500 rounded-xl text-white shadow-lg shadow-blue-200 group-hover:scale-110 transition-transform">
              <CreditCard size={24} />
            </div>
            <div className="text-left">
              <p className="font-bold text-blue-900">Facturation</p>
              <p className="text-xs text-blue-600/70 font-medium">Gérer vos comptes bancaires</p>
            </div>
          </div>
          <ChevronRight className="text-blue-300" />
        </button>
        
        <button className="flex items-center justify-between p-6 bg-gray-50/50 border-2 border-gray-100 rounded-2xl hover:bg-gray-50 transition-colors group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gray-400 rounded-xl text-white group-hover:scale-110 transition-transform">
              <Settings size={24} />
            </div>
            <div className="text-left">
              <p className="font-bold text-gray-800">Support DiagSphere</p>
              <p className="text-xs text-gray-500 font-medium">Aide et maintenance</p>
            </div>
          </div>
          <ChevronRight className="text-gray-300" />
        </button>
      </div>
    </div>
  )
}

import { Clock } from 'lucide-react' // Ajoutez Clock aux imports