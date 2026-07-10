import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { ArrowLeft, Edit, Trash2, Download, AlertCircle, Calendar, MapPin, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import Layout from '@/components/Layout';
import { format } from 'date-fns';
import EquipmentHealthChart from '@/components/equipment/EquipmentHealthChart';
import EquipmentMaintenanceHistory from '@/components/equipment/EquipmentMaintenanceHistory';
import EquipmentExportModal from '@/components/equipment/EquipmentExportModal';

const EquipmentDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  useEffect(() => {
    const fetchEquipment = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('equipments')
          .select('*, equipment_types(name)')
          .eq('id', id)
          .single();

        if (error) throw error;
        setEquipment(data);
      } catch (err) {
        console.error('Error fetching equipment details:', err);
        toast({
          title: 'Erro',
          description: 'Não foi possível carregar os detalhes do equipamento.',
          variant: 'destructive'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchEquipment();
  }, [id, toast]);

  const getStatusBadge = (status) => {
    switch(status) {
      case 'Bom': return <Badge className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 text-sm">Bom</Badge>;
      case 'Atenção': return <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 text-sm">Atenção</Badge>;
      case 'Crítico': return <Badge className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 text-sm">Crítico</Badge>;
      default: return <Badge variant="outline" className="px-3 py-1 text-sm">Desconhecido</Badge>;
    }
  };

  const handleNotImplemented = () => {
    toast({
      title: "Recurso Indisponível",
      description: "🚧 This feature isn't implemented yet—but don't worry! You can request it in your next prompt! 🚀"
    });
  };

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-12 w-[300px]" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-[250px] md:col-span-2" />
            <Skeleton className="h-[250px]" />
          </div>
          <Skeleton className="h-[400px]" />
        </div>
      </Layout>
    );
  }

  if (!equipment) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
          <AlertCircle className="w-16 h-16 text-destructive" />
          <h2 className="text-2xl font-bold">Equipamento não encontrado</h2>
          <Button onClick={() => navigate('/dashboard')}>Voltar ao Dashboard</Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Helmet>
        <title>{equipment.name || 'Detalhes do Equipamento'} - Power Solis</title>
      </Helmet>

      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border rounded-lg p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold">{equipment.name}</h1>
                {getStatusBadge(equipment.status)}
              </div>
              <p className="text-muted-foreground mt-1 flex items-center gap-2">
                <Tag className="w-4 h-4" /> {equipment.equipment_types?.name || 'Tipo não definido'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={handleNotImplemented}>
              <Edit className="w-4 h-4 mr-2" /> Editar
            </Button>
            <Button variant="outline" onClick={() => setIsExportModalOpen(true)}>
              <Download className="w-4 h-4 mr-2" /> Exportar
            </Button>
            <Button variant="destructive" onClick={handleNotImplemented}>
              <Trash2 className="w-4 h-4 mr-2" /> Excluir
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Info Card */}
          <Card className="lg:col-span-1 h-fit">
            <CardHeader>
              <CardTitle>Detalhes</CardTitle>
              <CardDescription>Informações gerais do equipamento</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Instalação</p>
                  <p className="text-sm text-muted-foreground">
                    {equipment.installation_date ? format(new Date(equipment.installation_date), 'dd/MM/yyyy') : 'Não informada'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Vida Útil Estimada</p>
                  <p className="text-sm text-muted-foreground">{equipment.equipment_lifespan || 25} anos</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Localização</p>
                  <p className="text-sm text-muted-foreground">{equipment.location_name || equipment.substation_id || 'Não informada'}</p>
                </div>
              </div>
              
              <div className="pt-4 border-t mt-4">
                <p className="text-sm font-medium text-foreground mb-1">Observações</p>
                <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-md min-h-[60px]">
                  {equipment.observations || 'Nenhuma observação registrada.'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Chart Card */}
          <div className="lg:col-span-2">
            <EquipmentHealthChart equipmentId={equipment.id} />
          </div>
        </div>

        {/* Maintenance History */}
        <EquipmentMaintenanceHistory equipmentId={equipment.id} />
      </div>

      <EquipmentExportModal 
        isOpen={isExportModalOpen} 
        onClose={() => setIsExportModalOpen(false)} 
        equipment={equipment} 
      />
    </Layout>
  );
};

export default EquipmentDetailsPage;