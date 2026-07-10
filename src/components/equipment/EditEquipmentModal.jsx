
import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { Loader2, Info, Settings, Wrench, FileText, CheckCircle, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { getEquipmentWithAllData } from '@/utils/equipmentDataMapper';

const CUSTOM_FIELDS_KEYS = [
  'model', 'serial_number', 'sapid', 'voltage', 'current', 'power', 'frequency', 
  'temperature_limits', 'cooling_type', 'current_limits', 'voltage_limits', 
  'efficiency', 'power_factor', 'description', 'manufacturer'
];

const EditEquipmentModal = ({ isOpen, onClose, equipment, onSuccess }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [types, setTypes] = useState([]);
  const [originalData, setOriginalData] = useState(null);
  
  const scrollContainerRef = useRef(null);
  const scrollPosRef = useRef(0);

  const [formData, setFormData] = useState({
    name: '', equipment_type_id: '', model: '', serial_number: '', sapid: '',
    voltage_level: '', phase: '', location_name: '', city: '', state: '',
    latitude: '', longitude: '', installation_date: '', temperature: '',
    voltage: '', current: '', power: '', frequency: '', status: '',
    lifespan_years: '', equipment_lifespan: '', temperature_limits: '',
    cooling_type: '', current_limits: '', voltage_limits: '', efficiency: '',
    power_factor: '', observations: '', description: '', manufacturer: '',
    tangente_perdas: '', corrente_primario: '', temperatura_ambiente: '',
    horas_operacao: '', temp_ref: '', vida_ref_anos: '', p: ''
  });

  useEffect(() => {
    const fetchTypes = async () => {
      const { data } = await supabase.from('equipment_types').select('id, name');
      if (data) setTypes(data);
    };
    fetchTypes();
  }, []);

  useEffect(() => {
    const loadData = async () => {
      if (!equipment || !isOpen) return;
      setInitialLoading(true);
      try {
        const fullData = await getEquipmentWithAllData(equipment.id);
        setOriginalData(fullData);

        const cfMap = fullData.custom_fields || {};
        const apiConf = fullData.api_config || {};

        setFormData({
          name: fullData.name || '',
          equipment_type_id: fullData.equipment_type_id || '',
          model: cfMap.model || '',
          serial_number: cfMap.serial_number || '',
          sapid: cfMap.sapid || '',
          voltage_level: fullData.voltage_level || '',
          phase: fullData.phase || '',
          
          location_name: fullData.location_name || '',
          city: fullData.city || '',
          state: fullData.state || '',
          latitude: fullData.latitude || '',
          longitude: fullData.longitude || '',
          installation_date: fullData.installation_date ? fullData.installation_date.split('T')[0] : '',
          
          temperature: fullData.temperature || '',
          voltage: cfMap.voltage || '',
          current: cfMap.current || '',
          power: cfMap.power || '',
          frequency: cfMap.frequency || '',
          
          status: fullData.status || '',
          lifespan_years: fullData.lifespan_years || '',
          equipment_lifespan: fullData.equipment_lifespan || '',
          
          temperature_limits: cfMap.temperature_limits || '',
          cooling_type: cfMap.cooling_type || '',
          current_limits: cfMap.current_limits || '',
          voltage_limits: cfMap.voltage_limits || '',
          efficiency: cfMap.efficiency || '',
          power_factor: cfMap.power_factor || '',
          
          observations: fullData.observations || '',
          description: cfMap.description || '',
          manufacturer: cfMap.manufacturer || '',

          tangente_perdas: apiConf.tangente_perdas || '',
          corrente_primario: apiConf.corrente_primario || '',
          temperatura_ambiente: apiConf.temperatura_ambiente || '',
          horas_operacao: apiConf.horas_operacao || '',
          temp_ref: apiConf.temp_ref || '',
          vida_ref_anos: apiConf.vida_ref_anos || '',
          p: apiConf.p || ''
        });
      } catch (err) {
        toast({ title: 'Erro', description: 'Erro ao carregar dados do equipamento.', variant: 'destructive' });
      } finally {
        setInitialLoading(false);
      }
    };
    loadData();
  }, [equipment, isOpen, toast]);

  // CRITICAL FIX: Restore scroll position after state updates
  useLayoutEffect(() => {
    if (scrollContainerRef.current && !initialLoading) {
      scrollContainerRef.current.scrollTop = scrollPosRef.current;
    }
  }, [formData, initialLoading]);

  const handleChange = (field, value) => {
    if (scrollContainerRef.current) {
      scrollPosRef.current = scrollContainerRef.current.scrollTop;
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const logChanges = async (changedFields) => {
    if (changedFields.length === 0) return;
    const historyEntries = changedFields.map(cf => ({
      equipment_id: equipment.id,
      changed_by: user?.id,
      changed_at: new Date().toISOString(),
      field_name: cf.field,
      old_value: cf.old ? String(cf.old) : null,
      new_value: cf.new ? String(cf.new) : null,
      change_type: 'updated'
    }));

    await supabase.from('equipment_history').insert(historyEntries);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.equipment_type_id || !formData.status) {
      toast({ title: 'Campos Obrigatórios', description: 'Preencha Nome, Tipo e Status.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const updatePayload = {
        name: formData.name,
        equipment_type_id: formData.equipment_type_id,
        phase: formData.phase,
        location_name: formData.location_name,
        city: formData.city,
        state: formData.state,
        latitude: formData.latitude ? parseFloat(formData.latitude) : null,
        longitude: formData.longitude ? parseFloat(formData.longitude) : null,
        installation_date: formData.installation_date ? new Date(formData.installation_date).toISOString() : null,
        voltage_level: formData.voltage_level,
        temperature: formData.temperature ? parseFloat(formData.temperature) : null,
        equipment_lifespan: formData.equipment_lifespan ? parseInt(formData.equipment_lifespan, 10) : null,
        status: formData.status,
        lifespan_years: formData.lifespan_years ? parseFloat(formData.lifespan_years) : null,
        observations: formData.observations,
        updated_at: new Date().toISOString()
      };

      const changedFields = [];
      Object.keys(updatePayload).forEach(k => {
        if (k !== 'updated_at' && String(updatePayload[k] || '') !== String(originalData?.[k] || '')) {
          changedFields.push({ field: k, old: originalData?.[k], new: updatePayload[k] });
        }
      });

      const { error } = await supabase.from('equipments').update(updatePayload).eq('id', equipment.id);
      if (error) throw error;

      // Upsert Custom Fields
      for (const key of CUSTOM_FIELDS_KEYS) {
        if (formData[key] !== undefined) {
          const oldVal = originalData?.custom_fields?.[key] || '';
          if (formData[key] !== oldVal) {
            changedFields.push({ field: `custom_${key}`, old: oldVal, new: formData[key] });
            const { data: existing } = await supabase.from('custom_fields')
              .select('id').eq('equipment_id', equipment.id).eq('field_name', key).single();

            if (existing) {
              await supabase.from('custom_fields').update({ observations: formData[key] }).eq('id', existing.id);
            } else if (formData[key]) {
              await supabase.from('custom_fields').insert({ equipment_id: equipment.id, field_name: key, field_type: 'text', observations: formData[key] });
            }
          }
        }
      }

      // Upsert API Config
      const apiPayload = {
        tangente_perdas: formData.tangente_perdas ? parseFloat(formData.tangente_perdas) : null,
        corrente_primario: formData.corrente_primario ? parseFloat(formData.corrente_primario) : null,
        temperatura_ambiente: formData.temperatura_ambiente ? parseFloat(formData.temperatura_ambiente) : null,
        horas_operacao: formData.horas_operacao ? parseFloat(formData.horas_operacao) : null,
        temp_ref: formData.temp_ref ? parseFloat(formData.temp_ref) : null,
        vida_ref_anos: formData.vida_ref_anos ? parseFloat(formData.vida_ref_anos) : null,
        p: formData.p ? parseFloat(formData.p) : null,
      };

      const apiKeys = Object.keys(apiPayload);
      let apiChanged = false;
      apiKeys.forEach(k => {
        const oldVal = originalData?.api_config?.[k];
        if (String(apiPayload[k] || '') !== String(oldVal || '')) {
          apiChanged = true;
          changedFields.push({ field: `api_${k}`, old: oldVal, new: apiPayload[k] });
        }
      });

      if (apiChanged || !originalData?.api_config) {
        if (originalData?.api_config?.id) {
          await supabase.from('equipment_api_config').update(apiPayload).eq('equipment_id', equipment.id);
        } else {
          await supabase.from('equipment_api_config').insert({ equipment_id: equipment.id, ...apiPayload });
        }
      }

      await logChanges(changedFields);

      toast({ title: 'Sucesso', description: 'Equipamento atualizado com sucesso.' });
      onSuccess();
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao atualizar o equipamento.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Bom': return 'bg-green-500 text-white';
      case 'Atenção': return 'bg-yellow-500 text-black';
      case 'Crítico': return 'bg-red-500 text-white';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[900px] h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-muted/30">
        <DialogHeader className="p-6 border-b bg-background shadow-sm z-10 shrink-0 flex flex-row items-start justify-between">
          <div>
            <DialogTitle className="text-2xl font-bold flex items-center gap-3">
              {formData.name || 'Editar Equipamento'}
              {!initialLoading && (
                <Badge className={getStatusColor(formData.status)}>{formData.status || 'Status'}</Badge>
              )}
            </DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">Atualize as informações e configurações do ativo.</p>
          </div>
        </DialogHeader>
        
        {/* Using a native div with ref to strictly control scrolling and prevent jumps */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          {initialLoading ? (
            <div className="flex justify-center items-center h-full">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-6 pb-6">
              
              <Card>
                <CardHeader className="bg-muted/50 pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg text-primary">
                    <Info className="w-5 h-5" /> Informações Básicas
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Nome <span className="text-destructive">*</span></Label>
                    <Input className="bg-background" value={formData.name} onChange={e => handleChange('name', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Tipo <span className="text-destructive">*</span></Label>
                    <Select value={formData.equipment_type_id} onValueChange={v => handleChange('equipment_type_id', v)}>
                      <SelectTrigger className="bg-background"><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                      <SelectContent>
                        {types.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Status <span className="text-destructive">*</span></Label>
                    <Select value={formData.status} onValueChange={v => handleChange('status', v)}>
                      <SelectTrigger className="bg-background"><SelectValue placeholder="Selecione o status" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Bom">Bom</SelectItem>
                        <SelectItem value="Atenção">Atenção</SelectItem>
                        <SelectItem value="Crítico">Crítico</SelectItem>
                        <SelectItem value="Desconhecido">Desconhecido</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Nome do Local</Label>
                    <Input className="bg-background" value={formData.location_name} onChange={e => handleChange('location_name', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Cidade</Label>
                    <Input className="bg-background" value={formData.city} onChange={e => handleChange('city', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Estado</Label>
                    <Input className="bg-background" value={formData.state} onChange={e => handleChange('state', e.target.value)} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="bg-muted/50 pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg text-primary">
                    <Wrench className="w-5 h-5" /> Especificações Técnicas
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Fabricante</Label>
                    <Input className="bg-background" value={formData.manufacturer} onChange={e => handleChange('manufacturer', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Modelo</Label>
                    <Input className="bg-background" value={formData.model} onChange={e => handleChange('model', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Número de Série</Label>
                    <Input className="bg-background" value={formData.serial_number} onChange={e => handleChange('serial_number', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">SAP ID</Label>
                    <Input className="bg-background" value={formData.sapid} onChange={e => handleChange('sapid', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Fase</Label>
                    <Select value={formData.phase} onValueChange={v => handleChange('phase', v)}>
                      <SelectTrigger className="bg-background"><SelectValue placeholder="Selecione a fase" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fase A">Fase A</SelectItem>
                        <SelectItem value="Fase B">Fase B</SelectItem>
                        <SelectItem value="Fase C">Fase C</SelectItem>
                        <SelectItem value="Fase ABC">Fase ABC</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Nível de Tensão</Label>
                    <Input className="bg-background" value={formData.voltage_level} onChange={e => handleChange('voltage_level', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Data de Instalação</Label>
                    <Input className="bg-background" type="date" value={formData.installation_date} onChange={e => handleChange('installation_date', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Expectativa de Vida (Anos)</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.lifespan_years} onChange={e => handleChange('lifespan_years', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Vida Útil de Projeto (Anos)</Label>
                    <Input className="bg-background" type="number" value={formData.equipment_lifespan} onChange={e => handleChange('equipment_lifespan', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Temperatura Nominal (°C)</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.temperature} onChange={e => handleChange('temperature', e.target.value)} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="bg-muted/50 pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg text-primary">
                    <Settings className="w-5 h-5" /> Configurações de API (Algoritmos)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Tangente Perdas</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.tangente_perdas} onChange={e => handleChange('tangente_perdas', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Corrente Primário (A)</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.corrente_primario} onChange={e => handleChange('corrente_primario', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Temp. Ambiente (°C)</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.temperatura_ambiente} onChange={e => handleChange('temperatura_ambiente', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Horas de Operação</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.horas_operacao} onChange={e => handleChange('horas_operacao', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Temp. Referência (°C)</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.temp_ref} onChange={e => handleChange('temp_ref', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Vida Referência (Anos)</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.vida_ref_anos} onChange={e => handleChange('vida_ref_anos', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Parâmetro P</Label>
                    <Input className="bg-background" type="number" step="any" value={formData.p} onChange={e => handleChange('p', e.target.value)} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="bg-muted/50 pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg text-primary">
                    <FileText className="w-5 h-5" /> Informações Adicionais
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-5">
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Descrição Detalhada</Label>
                    <Textarea 
                      className="bg-background min-h-[100px]" 
                      placeholder="Descrição customizada do equipamento..." 
                      value={formData.description} 
                      onChange={e => handleChange('description', e.target.value)} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Observações Operacionais</Label>
                    <Textarea 
                      className="bg-background min-h-[100px]" 
                      placeholder="Anotações, histórico de manutenções ou peculiaridades..." 
                      value={formData.observations} 
                      onChange={e => handleChange('observations', e.target.value)} 
                    />
                  </div>
                </CardContent>
              </Card>

            </div>
          )}
        </div>

        <DialogFooter className="p-6 border-t bg-background shadow-md shrink-0 flex flex-row items-center justify-end gap-3">
          <Button variant="outline" size="lg" onClick={onClose} disabled={loading || initialLoading}>
            Cancelar
          </Button>
          <Button size="lg" onClick={handleSave} disabled={loading || initialLoading}>
            {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <CheckCircle className="mr-2 h-5 w-5" />}
            Salvar Alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditEquipmentModal;
