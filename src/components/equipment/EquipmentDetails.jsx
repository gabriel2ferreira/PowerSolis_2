import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Database, ArrowLeft, Share2, BarChart2, Clock, History, AlertTriangle, Edit2, Eye, Info, Settings, HeartPulse } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { useAlertSystem } from '@/hooks/useAlertSystem';
import AlertNotification from '@/components/alerts/AlertNotification';

import DataExportUtility from './DataExportUtility';
import DataHistorySection from './DataHistorySection';
import HealthTrendChart from './charts/HealthTrendChart';
import HumidityTrendChart from './charts/HumidityTrendChart';
import VibrationTrendChart from './charts/VibrationTrendChart';
import OilConditionTrendChart from './charts/OilConditionTrendChart';
import LifeExpectancyPrediction from './LifeExpectancyPrediction';

import TCLifespanCards from './TCLifespanCards';
import TCTemperatureGraph from './TCTemperatureGraph';
import TCAccelerationFactorGraph from './TCAccelerationFactorGraph';
import TCLifespanDegradationGraph from './TCLifespanDegradationGraph';
import { useTCLifespanCalculations } from '@/hooks/useTCLifespanCalculations';
import EditEquipmentModal from './EditEquipmentModal';
import { getEquipmentWithAllData, getEquipmentHistory, mapEquipmentToDisplay } from '@/utils/equipmentDataMapper';
import { calculateEquipmentHealth } from '@/utils/healthCalculation';
import { updateOperatingHours } from '@/utils/operatingHoursCalculator';

const EquipmentDetails = ({ equipmentId, onBack }) => {
  const [lastScrollY, setLastScrollY] = useState(0);
  const { t } = useLanguage();
  const { toast } = useToast();
  const [equipmentData, setEquipmentData] = useState(null);
  const [mappedData, setMappedData] = useState(null);
  const [editHistory, setEditHistory] = useState([]);
  
  // Unified health states
  const [healthScore, setHealthScore] = useState(0);
  const [healthStatus, setHealthStatus] = useState('Bom');
  const [healthColor, setHealthColor] = useState('#22c55e');

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const chartsRef = useRef(null);

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    try {
      // Opportunistically update operating hours
      await updateOperatingHours(equipmentId);
      
      const fullData = await getEquipmentWithAllData(equipmentId);
      const hist = await getEquipmentHistory(equipmentId);
      
      setEquipmentData(fullData);
      setMappedData(mapEquipmentToDisplay(fullData));
      setEditHistory(hist);
      
      // Using unified single source of truth calculation
      const { percentage, status, color } = calculateEquipmentHealth(fullData);
      setHealthScore(percentage);
      setHealthStatus(status);
      setHealthColor(color);
      
    } catch (error) {
      console.error("Error fetching details:", error);
      toast({ title: 'Erro', description: 'Falha ao carregar detalhes do equipamento.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [equipmentId, toast]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  useEffect(() => {
  if (!loading && lastScrollY > 0) {
    window.scrollTo({ top: lastScrollY, behavior: 'instant' });
  }
}, [loading, lastScrollY]);

  const { shouldShowAlert, alertType, alertMessage, dismissAlert } = useAlertSystem(
    equipmentId, healthScore, equipmentData?.name
  );

  const isTC = mappedData?.basic?.type === 'TC';
  const tcCalculations = useTCLifespanCalculations(
    isTC ? equipmentId : null, 
    isTC ? equipmentData?.installation_date : null
  );

  useEffect(() => {
    if (isTC) setActiveTab('lifespan');
  }, [isTC]);

  const handleTabChange = (value) => {
    setActiveTab(value);
  };

  const handleEditSuccess = () => {
  setLastScrollY(window.scrollY);
  setIsEditModalOpen(false);
  fetchDetails();
};

  const scrollToCharts = () => {
    setActiveTab('trends');
    setTimeout(() => {
      if (chartsRef.current) {
        chartsRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  if (loading) return <div className="p-8 text-center">{t('loading') || 'Carregando...'}</div>;
  if (!mappedData) return <div className="p-8 text-center text-red-500">Equipamento não encontrado.</div>;

  return (
    <div className="space-y-6">
      <AlertNotification 
        shouldShowAlert={shouldShowAlert}
        alertType={alertType}
        equipmentName={mappedData.basic.name}
        healthPercentage={healthScore}
        onDismiss={dismissAlert}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onBack} className="shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{mappedData.basic.name}</h2>
              <span className={`px-3 py-1 rounded-full text-xs font-bold bg-muted text-foreground`}>
                {mappedData.basic.status}
              </span>
              {!isTC && (
                <Badge variant="outline" style={{ borderColor: healthColor, color: healthColor }} className="capitalize">
                  Status: {healthStatus}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {mappedData.basic.location} • {mappedData.basic.type} • Vida Útil: {mappedData.operational.equipment_lifespan || 25} anos • {mappedData.operational.phase}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={scrollToCharts} className="text-blue-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20">
            <Eye className="w-4 h-4 mr-2" /> Gráficos Rápidos
          </Button>
          <Button variant="outline" onClick={() => setIsEditModalOpen(true)}>
            <Edit2 className="w-4 h-4 mr-2" /> Editar
          </Button>
        </div>
      </div>

      {isTC && <TCLifespanCards equipmentId={equipmentId} installationDate={equipmentData.installation_date} />}

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 lg:grid-cols-7 mb-4 h-auto py-2 flex-wrap">
          {isTC && <TabsTrigger value="lifespan" className="py-2"><Clock className="w-4 h-4 mr-2" /> Lifespan</TabsTrigger>}
          {!isTC && <TabsTrigger value="overview" className="py-2"><HeartPulse className="w-4 h-4 mr-2" /> Saúde Geral</TabsTrigger>}
          <TabsTrigger value="info" className="py-2"><Info className="w-4 h-4 mr-2" /> Dados Cadastrais</TabsTrigger>
          <TabsTrigger value="history" className="py-2"><History className="w-4 h-4 mr-2" /> Histórico</TabsTrigger>
          <TabsTrigger value="trends" className="py-2"><BarChart2 className="w-4 h-4 mr-2" /> Tendências</TabsTrigger>
          {!isTC && <TabsTrigger value="expectancy" className="py-2"><Clock className="w-4 h-4 mr-2" /> Vida Útil</TabsTrigger>}
          <TabsTrigger value="export" className="py-2 hidden md:flex"><Share2 className="w-4 h-4 mr-2" /> Exportar</TabsTrigger>
        </TabsList>

        {isTC && (
          <TabsContent value="lifespan" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TCTemperatureGraph temperatureHistory={tcCalculations.temperatureHistory} />
              <TCAccelerationFactorGraph temperatureHistory={tcCalculations.temperatureHistory} />
              <div className="lg:col-span-2">
                <TCLifespanDegradationGraph installationDate={equipmentData.installation_date} data={tcCalculations.data} />
              </div>
            </div>
          </TabsContent>
        )}

        {!isTC && (
          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Activity className="w-5 h-5 mr-2" /> Índice de Saúde do Ativo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-6 mb-8 border rounded-lg bg-card/50">
                  <span className="text-6xl font-black" style={{ color: healthColor }}>
                    {Number(healthScore).toFixed(1)}%
                  </span>
                  {/* Tailwind arbitrary styling for progress indicator color */}
                  <Progress 
                    value={healthScore} 
                    className="h-3 w-1/2 max-w-[400px] mt-4" 
                    style={{ '--progress-background': healthColor }} 
                  />
                  <style>{`
                    .bg-primary { background-color: var(--progress-background) !important; }
                  `}</style>
                  <p className="mt-3 font-medium capitalize text-muted-foreground">
                    Condição: <span style={{ color: healthColor }}>{healthStatus}</span>
                  </p>
                </div>

                <h3 className="text-md font-semibold mb-4 border-b pb-2">Variáveis de Cálculo Atuais</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <div className="border p-4 rounded-lg bg-muted/20">
                    <p className="text-xs text-muted-foreground mb-1">Horas de Operação</p>
                    <p className="font-semibold text-lg">{mappedData.apiConfig.horas_operacao || 0} h</p>
                  </div>
                  <div className="border p-4 rounded-lg bg-muted/20">
                    <p className="text-xs text-muted-foreground mb-1">Tangente de Perdas</p>
                    <p className="font-semibold text-lg">{mappedData.apiConfig.tangente_perdas || 'N/A'}</p>
                  </div>
                  <div className="border p-4 rounded-lg bg-muted/20">
                    <p className="text-xs text-muted-foreground mb-1">Corrente Primária</p>
                    <p className="font-semibold text-lg">{mappedData.apiConfig.corrente_primario || 'N/A'} A</p>
                  </div>
                  <div className="border p-4 rounded-lg bg-muted/20">
                    <p className="text-xs text-muted-foreground mb-1">Temp. Ambiente</p>
                    <p className="font-semibold text-lg">{mappedData.apiConfig.temperatura_ambiente || 'N/A'} °C</p>
                  </div>
                  <div className="border p-4 rounded-lg bg-muted/20">
                    <p className="text-xs text-muted-foreground mb-1">Ponto Quente Ext.</p>
                    <p className="font-semibold text-lg">{mappedData.apiConfig.ponto_quente_externo || 'N/A'} °C</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="info" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-lg flex items-center"><Info className="w-5 h-5 mr-2" /> Informações Básicas</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Nome</span><span className="font-medium">{mappedData.basic.name}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Tipo</span><span className="font-medium">{mappedData.basic.type}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Fabricante</span><span className="font-medium">{mappedData.basic.manufacturer}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Modelo</span><span className="font-medium">{mappedData.basic.model}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Série</span><span className="font-medium">{mappedData.basic.serial_number}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Status</span><span className="font-medium">{mappedData.basic.status}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Local</span><span className="font-medium">{mappedData.basic.location}</span></div>
                <div className="flex justify-between pb-2"><span className="text-muted-foreground">Cidade/Estado</span><span className="font-medium">{mappedData.basic.city}/{mappedData.basic.state}</span></div>
                {Object.entries(mappedData.customFieldsRaw || {})
                  .filter(([key]) => !['manufacturer', 'model', 'serial_number'].includes(key))
                  .map(([key, value]) => (
                    <div key={key} className="flex justify-between border-b pb-2">
                      <span className="text-muted-foreground">
                        {key.replace(/_/g, ' ')}
                      </span>
                      <span className="font-medium">{value || 'N/A'}</span>
                    </div>
                  ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-lg flex items-center"><Activity className="w-5 h-5 mr-2" /> Operacional</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Data de Instalação</span><span className="font-medium">{mappedData.operational.installation_date ? format(new Date(mappedData.operational.installation_date), 'dd/MM/yyyy') : 'N/A'}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Vida Útil (Anos)</span><span className="font-medium">{mappedData.operational.equipment_lifespan}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Fase</span><span className="font-medium">{mappedData.operational.phase}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Tensão Nominal</span><span className="font-medium">{mappedData.operational.voltage_level}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Temperatura Nominal</span><span className="font-medium">{mappedData.operational.temperature ? `${mappedData.operational.temperature}°C` : 'N/A'}</span></div>
                <div className="flex flex-col gap-1"><span className="text-muted-foreground">Observações</span><span className="text-sm bg-muted p-2 rounded">{mappedData.operational.observations}</span></div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader><CardTitle className="text-lg flex items-center"><Settings className="w-5 h-5 mr-2" /> Configurações de Algoritmo (API)</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Tangente Perdas</p><p className="font-semibold">{mappedData.apiConfig.tangente_perdas}</p></div>
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Corrente Primário</p><p className="font-semibold">{mappedData.apiConfig.corrente_primario}</p></div>
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Temp. Ambiente</p><p className="font-semibold">{mappedData.apiConfig.temperatura_ambiente}</p></div>
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Horas Operação</p><p className="font-semibold">{mappedData.apiConfig.horas_operacao}</p></div>
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Temp. Referência</p><p className="font-semibold">{mappedData.apiConfig.temp_ref}</p></div>
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Vida Referência (Anos)</p><p className="font-semibold">{mappedData.apiConfig.vida_ref_anos}</p></div>
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Fator P</p><p className="font-semibold">{mappedData.apiConfig.p}</p></div>
                  <div className="border p-3 rounded-lg"><p className="text-xs text-muted-foreground mb-1">Ponto Quente Externo</p><p className="font-semibold">{mappedData.apiConfig.ponto_quente_externo}</p></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <DataHistorySection equipmentId={equipmentId} />
          
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="text-lg flex items-center"><History className="w-5 h-5 mr-2" /> Histórico de Edições</CardTitle>
            </CardHeader>
            <CardContent>
              {editHistory.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Nenhuma edição registrada.</p>
              ) : (
                <div className="rounded-md border max-h-[400px] overflow-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Campo Alterado</TableHead>
                        <TableHead>Valor Anterior</TableHead>
                        <TableHead>Novo Valor</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editHistory.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="text-xs">{format(new Date(entry.changed_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</TableCell>
                          <TableCell className="text-sm">{entry.profiles?.name || 'Sistema'}</TableCell>
                          <TableCell className="text-sm font-medium">{entry.field_name}</TableCell>
                          <TableCell className="text-sm text-muted-foreground line-through">{entry.old_value || '-'}</TableCell>
                          <TableCell className="text-sm text-green-600 dark:text-green-400">{entry.new_value || '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6" ref={chartsRef}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HealthTrendChart equipmentId={equipmentId} />
            <HumidityTrendChart equipmentId={equipmentId} />
            <VibrationTrendChart equipmentId={equipmentId} />
            <OilConditionTrendChart equipmentId={equipmentId} />
          </div>
        </TabsContent>

        {!isTC && (
          <TabsContent value="expectancy" className="space-y-6">
            <LifeExpectancyPrediction equipmentId={equipmentId} />
          </TabsContent>
        )}

        <TabsContent value="export" className="space-y-6">
          <DataExportUtility equipmentId={equipmentId} equipmentName={equipmentData.name} />
        </TabsContent>

      </Tabs>

      {isEditModalOpen && (
        <EditEquipmentModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          equipment={equipmentData}
          onSuccess={handleEditSuccess}
        />
      )}
    </div>
  );
};

export default EquipmentDetails;