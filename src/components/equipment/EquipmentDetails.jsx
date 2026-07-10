
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { mapEquipmentToDisplay, getEquipmentHistory, formatHealthHistory } from '@/utils/equipmentDataMapper';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Activity, Settings, Info, History, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceDot } from 'recharts';

const EquipmentDetails = ({ equipmentId, onBack }) => {
  const [equipment, setEquipment] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEquipment = useCallback(async () => {
    if (!equipmentId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: eqError } = await supabase
        .from('equipments')
        .select(`
          *,
          equipment_types(id, name),
          equipment_api_config(
            horas_operacao, 
            ponto_quente_externo, 
            temperatura_ambiente, 
            vida_util_isolamento_h, 
            estrategia_envelhecimento, 
            tangente_perdas, 
            corrente_primario, 
            temp_ref, 
            vida_ref_anos, 
            p
          )
        `)
        .eq('id', equipmentId)
        .single();

      if (eqError) throw eqError;

      const mappedData = mapEquipmentToDisplay(data);
      setEquipment(mappedData);

      const historyData = await getEquipmentHistory(equipmentId, 10);
      setHistory(formatHealthHistory(historyData));

    } catch (err) {
      console.error('Error fetching equipment:', err);
      setError(err.message || 'Erro ao carregar detalhes do equipamento.');
    } finally {
      setLoading(false);
    }
  }, [equipmentId]);

  useEffect(() => {
    fetchEquipment();
  }, [fetchEquipment]);

  const timelineData = useMemo(() => {
    if (!equipment?.raw?.installation_date) return null;

    const installationDate = new Date(equipment.raw.installation_date);
    const today = new Date();
    const vidaRemanescenteAnos = equipment.health?.vidaRemanescenteAnos || 0;

    const endOfLifeDate = new Date(installationDate);
    endOfLifeDate.setFullYear(installationDate.getFullYear() + Math.ceil(vidaRemanescenteAnos));

    const data = [
      {
        date: installationDate.toLocaleDateString('pt-BR'),
        timestamp: installationDate.getTime(),
        health: 100,
        label: "Instalação"
      },
      {
        date: today.toLocaleDateString('pt-BR'),
        timestamp: today.getTime(),
        health: Number(equipment.health.percentage.toFixed(1)),
        label: "Hoje",
        isCurrent: true
      },
      {
        date: endOfLifeDate.toLocaleDateString('pt-BR'),
        timestamp: endOfLifeDate.getTime(),
        health: 0,
        label: "Fim da Vida Útil"
      }
    ];

    return data.sort((a, b) => a.timestamp - b.timestamp);
  }, [equipment]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium">Carregando equipamento...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="bg-destructive/10 p-4 rounded-full">
          <Activity className="w-8 h-8 text-destructive" />
        </div>
        <h3 className="text-xl font-bold">Erro ao carregar equipamento</h3>
        <p className="text-muted-foreground">{error}</p>
        <Button variant="outline" onClick={onBack}>Voltar</Button>
      </div>
    );
  }

  if (!equipment) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="bg-muted p-4 rounded-full">
          <Info className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-bold">Equipamento não encontrado</h3>
        <p className="text-muted-foreground">Os dados solicitados não estão disponíveis.</p>
        <Button variant="outline" onClick={onBack}>Voltar</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{equipment.name}</h1>
          <p className="text-muted-foreground">{equipment.type} • {equipment.location}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Health Card */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 border-b pb-4">
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" /> 
              Índice de Saúde
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-8 items-center justify-center mb-6">
              <div className="flex flex-col items-center">
                <span className="text-6xl font-black" style={{ color: equipment.health.color }}>
                  {equipment.health.percentage.toFixed(1)}%
                </span>
                <Badge 
                  variant="outline" 
                  className="mt-2 text-white border-none" 
                  style={{ backgroundColor: equipment.health.color }}
                >
                  {equipment.health.status}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                <div className="bg-secondary/50 p-3 rounded-lg flex flex-col">
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Vida Remanescente</span>
                  <span className="text-lg font-bold">{equipment.health.vidaRemanescenteAnos.toFixed(1)} anos</span>
                </div>
                <div className="bg-secondary/50 p-3 rounded-lg flex flex-col">
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Fat. Aceleração</span>
                  <span className={`text-lg font-bold ${equipment.health.fatorAceleracao > 1 ? 'text-destructive' : 'text-primary'}`}>
                    {equipment.health.fatorAceleracao.toFixed(2)}x
                  </span>
                </div>
                <div className="bg-secondary/50 p-3 rounded-lg flex flex-col col-span-2">
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Estratégia Usada</span>
                  <span className="text-sm font-bold capitalize">{equipment.health.estrategiaUsada}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Info Card */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 border-b pb-4">
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5 text-primary" /> 
              Informações Cadastrais
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 gap-y-4 gap-x-6">
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">Nome</span>
                <span className="text-sm font-semibold">{equipment.name}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">Tipo</span>
                <span className="text-sm font-semibold">{equipment.type}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">Status</span>
                <span className="text-sm font-semibold">{equipment.status}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">Localização</span>
                <span className="text-sm font-semibold">{equipment.location}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">Cidade/Estado</span>
                <span className="text-sm font-semibold">
                  {equipment.city !== 'N/A' && equipment.state !== 'N/A' 
                    ? `${equipment.city}/${equipment.state}` 
                    : 'N/A'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">Data de Instalação</span>
                <span className="text-sm font-semibold">{equipment.installationDate}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">Vida Útil Projetada</span>
                <span className="text-sm font-semibold">{equipment.equipmentLifespan} anos</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* API Config Card */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 border-b pb-4">
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" /> 
              Configuração e Parâmetros
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Horas Operação</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.horasOperacao.toLocaleString()}h</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Temp. Hotspot</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.pontoQuenteExterno.toFixed(1)}°C</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Temp. Ambiente</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.temperaturaAmbiente.toFixed(1)}°C</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Vida Isolamento</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.vidaUtilIsolamentoH.toLocaleString()}h</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Tangente Perdas</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.tangentePerdas}</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Corrente Primário</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.correntePrimario}A</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Temp. Ref.</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.tempRef}°C</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Vida Ref.</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.vidaRefAnos} anos</span>
              </div>
              <div className="border border-border/50 bg-card p-3 rounded-lg flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium uppercase truncate">Constante P</span>
                <span className="text-base font-bold mt-1">{equipment.apiConfig.p}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* History Chart Card */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 border-b pb-4">
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" /> 
              Histórico de Saúde
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {!timelineData ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Data de instalação não disponível para projetar o histórico de saúde.
              </div>
            ) : (
              <div className="space-y-6">
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timelineData} margin={{ top: 20, right: 30, left: -20, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        angle={-45} 
                        textAnchor="end" 
                        height={80}
                        tick={{ fontSize: 12 }} 
                      />
                      <YAxis 
                        domain={[0, 100]} 
                        label={{ value: 'Saúde (%)', angle: -90, position: 'insideLeft', offset: 20 }}
                        tick={{ fontSize: 12 }} 
                      />
                      <Tooltip 
                        formatter={(value) => [`${value}%`, 'Saúde']}
                        labelFormatter={(label) => `Data: ${label}`}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Line 
                        type="monotone" 
                        dataKey="health" 
                        stroke="#3b82f6" 
                        strokeWidth={2} 
                        dot={{ fill: '#3b82f6', r: 5 }} 
                        activeDot={{ r: 7 }} 
                        name="Saúde do Equipamento" 
                      />
                      {timelineData.map((entry, index) => 
                        entry.isCurrent ? (
                          <ReferenceDot 
                            key={`ref-${index}`}
                            x={entry.date} 
                            y={entry.health} 
                            r={8} 
                            fill="#ef4444" 
                            stroke="#dc2626" 
                            strokeWidth={2} 
                          />
                        ) : null
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
                  <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
                    <span className="text-xs text-muted-foreground font-medium uppercase">Data de Instalação</span>
                    <span className="text-sm font-bold mt-1">{timelineData[0]?.date}</span>
                    <span className="text-sm text-green-600 font-medium">Saúde: 100%</span>
                  </div>
                  <div className="flex flex-col items-center sm:items-center text-center border-t sm:border-t-0 sm:border-l sm:border-r border-border pt-4 sm:pt-0">
                    <span className="text-xs text-muted-foreground font-medium uppercase">Data Atual</span>
                    <span className="text-sm font-bold mt-1">{timelineData.find(d => d.isCurrent)?.date}</span>
                    <span className="text-sm text-blue-600 font-medium">Saúde: {equipment.health.percentage.toFixed(1)}%</span>
                  </div>
                  <div className="flex flex-col items-center sm:items-end text-center sm:text-right border-t sm:border-t-0 border-border pt-4 sm:pt-0">
                    <span className="text-xs text-muted-foreground font-medium uppercase">Previsão Fim de Vida</span>
                    <span className="text-sm font-bold mt-1">{timelineData[timelineData.length - 1]?.date}</span>
                    <span className="text-sm text-red-600 font-medium">Saúde: 0%</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EquipmentDetails;
