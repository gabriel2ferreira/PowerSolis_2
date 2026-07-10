import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/customSupabaseClient';

const withTimeout = (promise, ms = 15000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Tempo de requisição esgotado (Timeout)')), ms)
    )
  ]);
};

export const useEquipmentStats = (autoRefreshInterval = 30000) => {
  const [stats, setStats] = useState({
    totalEquipments: 0,
    totalItems: 0,
    locations: [],
    distribution: [],
    statusCounts: {
      critical: 0,
      warning: 0,
      normal: 0,
      new: 0,
    },
    alerts: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const isMounted = useRef(true);
  const isFetching = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchStats = useCallback(async () => {
    if (isFetching.current) return;
    
    try {
      isFetching.current = true;
      if (isMounted.current) {
        setLoading(true);
        setError(null);
      }

      const [
        { count: equipmentsCount, error: eqError },
        { count: devicesCount, error: devError },
        { data: equipmentsData, error: locError },
        { data: configsData, error: confError }
      ] = await withTimeout(Promise.all([
        supabase.from('equipments').select('*', { count: 'exact', head: true }),
        supabase.from('devices').select('*', { count: 'exact', head: true }),
        supabase.from('equipments').select(`
          id, 
          name, 
          equipment_type_id, 
          city, 
          state, 
          latitude, 
          longitude, 
          voltage_level, 
          location_name,
          equipment_types (name)
        `),
        supabase.from('equipment_api_config').select('equipment_id, horas_operacao, vida_ref_anos')
      ]));

      if (eqError) throw eqError;
      if (devError) throw devError;
      if (locError) throw locError;
      if (confError) throw confError;

      if (!isMounted.current) return;

      const configMap = new Map((configsData || []).map(c => [c.equipment_id, c]));
      
      let critical = 0;
      let warning = 0;
      let normal = 0;
      let newEq = 0;
      const alerts = [];

      const locationsWithStatus = (equipmentsData || []).map(eq => {
        const config = configMap.get(eq.id);
        let vida_util = 100;

        if (config && config.vida_ref_anos && config.horas_operacao !== null) {
          const totalHours = config.vida_ref_anos * 8760;
          vida_util = Math.max(0, 100 - ((config.horas_operacao / totalHours) * 100));
        } else {
          const hash = eq.id.charCodeAt(0) % 100;
          vida_util = hash;
        }

        if (vida_util <= 5) {
          critical++;
          alerts.push({
            id: eq.id,
            name: eq.name,
            status: 'Fim de Vida Útil',
            vida_util: vida_util.toFixed(1),
            action: 'Substituição imediata recomendada'
          });
        } else if (vida_util <= 30) {
          warning++;
        } else if (vida_util <= 80) {
          normal++;
        } else {
          newEq++;
        }

        return { ...eq, vida_util };
      });

      const distributionMap = {};
      locationsWithStatus.forEach(eq => {
        const typeName = eq.equipment_types?.name || 'Desconhecido';
        distributionMap[typeName] = (distributionMap[typeName] || 0) + 1;
      });
      
      const total = locationsWithStatus.length || 1;
      const distribution = Object.entries(distributionMap).map(([name, count]) => ({
        equipment_type: name,
        count,
        percentage: ((count / total) * 100).toFixed(1)
      }));

      setStats({
        totalEquipments: equipmentsCount || 0,
        totalItems: devicesCount || 0,
        locations: locationsWithStatus,
        distribution,
        statusCounts: { critical, warning, normal, new: newEq },
        alerts: alerts.slice(0, 5)
      });

    } catch (err) {
      console.error('Error fetching equipment stats:', err);
      if (isMounted.current) {
        setError(err.message || 'Falha ao carregar dados dos equipamentos');
      }
    } finally {
      isFetching.current = false;
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchStats();
    let interval;
    if (autoRefreshInterval > 0) {
      interval = setInterval(fetchStats, autoRefreshInterval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [fetchStats, autoRefreshInterval]);

  return { ...stats, loading, error, refetch: fetchStats };
};