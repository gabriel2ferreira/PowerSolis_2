
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, Server, Filter, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/customSupabaseClient';
import { useLanguage } from '@/contexts/LanguageContext';
import { calculateEquipmentHealth } from '@/utils/healthCalculation';
import { getAllEquipmentsBasic } from '@/utils/equipmentDataMapper';

const EquipmentDashboard = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, byType: [], critical: 0, withAlerts: 0 });
  const [equipmentsList, setEquipmentsList] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [eqData, alertsRes] = await Promise.all([
        getAllEquipmentsBasic(true),
        supabase.from('alerts').select('id, equipment_id, status').in('status', ['active', 'Ativo', 'Crítico', 'Atenção'])
      ]);
      
      const alertsData = alertsRes.data || [];

      const typeCounts = {};
      let criticalCount = 0;
      let withAlertsCount = 0;

      const processedData = eqData.map(item => {
        const typeName = item.equipment_types?.name || 'Unknown';
        typeCounts[typeName] = (typeCounts[typeName] || 0) + 1;
        
        // Using unified single source of truth calculation
        const healthData = calculateEquipmentHealth(item);
        
        const activeAlerts = alertsData.filter(a => a.equipment_id === item.id).length;
        if (activeAlerts > 0) withAlertsCount++;

        // se existir um valor salvo na tabela, usa como prioridade
        const latestHealth =
          item.last_health_percentage !== null && item.last_health_percentage !== undefined
            ? Number(item.last_health_percentage)
            : healthData.percentage;
        
        let effectiveStatus = healthData.status;

        // se tiver valor salvo, recalcula status em cima dele
        if (item.last_health_percentage !== null && item.last_health_percentage !== undefined) {
          if (latestHealth >= 80) effectiveStatus = 'Bom';
          else if (latestHealth >= 50) effectiveStatus = 'Atenção';
          else effectiveStatus = 'Crítico';
        }

        if (effectiveStatus === 'Crítico' || item.status === 'Crítico') {
          criticalCount++;
          effectiveStatus = 'Crítico';
        }

        return { 
          ...item, 
          type_name: typeName, 
          activeAlerts, 
          latestHealth: healthData.percentage, 
          effectiveStatus,
          healthColor: healthData.color
        };
      });

      setStats({
        total: eqData.length,
        byType: Object.entries(typeCounts).map(([name, value]) => ({ name, value })),
        critical: criticalCount,
        withAlerts: withAlertsCount
      });
      
      setEquipmentsList(processedData);

    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const filteredEquipments = equipmentsList.filter(eq => {
    if (filter === 'Alerts') return eq.activeAlerts > 0;
    if (filter === 'Critical') return eq.effectiveStatus === 'Crítico';
    return true;
  });

  const getStatusColor = (status) => {
    if (status === 'Crítico') return 'bg-red-500 text-white hover:bg-red-600';
    if (status === 'Atenção') return 'bg-yellow-500 text-black hover:bg-yellow-600';
    return 'bg-green-500 text-white hover:bg-green-600';
  };

  if (loading) return <div className="p-8 text-center animate-pulse">{t('loading') || 'Carregando...'}</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{t('totalEquipment') || 'Total de Equipamentos'}</CardTitle>
              <Server className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">{t('registeredAssets') || 'Ativos registrados'}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Equipamentos Críticos</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.critical}</div>
              <p className="text-xs text-muted-foreground">Status Crítico (<span className="font-mono text-red-500">&lt;50% saúde</span>)</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="bg-gradient-to-br from-yellow-500/10 to-amber-500/10 border-yellow-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Com Alertas Ativos</CardTitle>
              <Activity className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.withAlerts}</div>
              <p className="text-xs text-muted-foreground">Atenção requerida</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <CardTitle>Status da Frota</CardTitle>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <select 
              className="text-sm border rounded-md p-2 bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="All">Todos os Equipamentos</option>
              <option value="Alerts">Com Alertas Ativos</option>
              <option value="Critical">Apenas Críticos</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredEquipments.map((eq) => (
              <div 
                key={eq.id} 
                onClick={() => navigate(`/equipment/${eq.id}`)}
                className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-lg transition-all cursor-pointer hover:shadow-md hover:scale-[1.01] ${
                  eq.effectiveStatus === 'Crítico' 
                    ? 'bg-red-500/5 border-red-500/30 hover:bg-red-500/10' 
                    : eq.effectiveStatus === 'Atenção' 
                      ? 'bg-yellow-500/5 border-yellow-500/30 hover:bg-yellow-500/10' 
                      : 'bg-card hover:bg-accent/50'
                }`}
              >
                <div className="flex flex-col gap-1 mb-3 sm:mb-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base">{eq.name}</h3>
                    <Badge className={getStatusColor(eq.effectiveStatus)}>{eq.effectiveStatus || 'Normal'}</Badge>
                    {eq.activeAlerts > 0 && (
                      <Badge variant="destructive" className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> {eq.activeAlerts}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{eq.location_name || 'Sem localização'} • {eq.type_name}</p>
                </div>
                
                <div className="w-full sm:w-1/3 flex flex-col gap-2">
                  <div className="flex justify-between text-xs font-medium text-muted-foreground">
                    <span>Saúde Atual</span>
                    <span>{Number(eq.latestHealth).toFixed(1)}%</span>
                  </div>
                  <div className="h-2 w-full bg-secondary rounded-full overflow-hidden flex">
                    <div 
                      className="h-full transition-all duration-1000 ease-out" 
                      style={{ 
                        width: `${Math.min(Math.max(eq.latestHealth, 0), 100)}%`,
                        backgroundColor: eq.healthColor
                      }} 
                    />
                  </div>
                  <div className="flex justify-end mt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/equipment/${eq.id}`, { state: { openEdit: true } });
                      }}
                    >
                      <Edit2 className="w-3 h-3 mr-1" /> Editar
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {filteredEquipments.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                Nenhum equipamento encontrado para os filtros selecionados.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EquipmentDashboard;
