import React from 'react';
    import { motion } from 'framer-motion';
    import { PieChart, Map, AlertTriangle, Zap } from 'lucide-react';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
    import { useLanguage } from '@/contexts/LanguageContext';

    const DashboardOverview = () => {
      const { t } = useLanguage();

      const kpis = [
        { label: t('endOfLife'), value: 5, color: 'text-red-500' },
        { label: t('aged'), value: 12, color: 'text-yellow-500' },
        { label: t('normalOperation'), value: 220, color: 'text-green-500' },
        { label: t('new'), value: 10, color: 'text-blue-500' },
      ];

      const recentAlarms = [
        { id: 1, transformer: 'TR-003', event: 'High severity event', time: '2 min ago' },
        { id: 2, transformer: 'TR-123', event: 'Partial discharge detected', time: '15 min ago' },
        { id: 3, transformer: 'TR-045', event: 'Temperature anomaly', time: '1 hour ago' },
      ];

      const StatCard = ({ label, value, color }) => (
        <motion.div whileHover={{ scale: 1.05 }} transition={{ type: 'spring', stiffness: 300 }}>
          <Card>
            <CardHeader>
              <CardTitle className={`text-lg font-medium ${color}`}>{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold">{value}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('transformers')}</p>
            </CardContent>
          </Card>
        </motion.div>
      );

      return (
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold gradient-text">{t('overview')}</h1>
            <p className="text-muted-foreground mt-2">{t('overviewSubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {kpis.map((kpi, index) => (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <StatCard {...kpi} />
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="lg:col-span-1"
            >
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <PieChart className="h-5 w-5 mr-2 text-blue-500" />
                    {t('fleetDistribution')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center bg-muted/50 rounded-lg">
                    <div className="text-center">
                      <PieChart className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                      <p className="text-muted-foreground">{t('distributionChart')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="lg:col-span-2"
            >
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Map className="h-5 w-5 mr-2 text-green-500" />
                    {t('summaryMap')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center bg-muted/50 rounded-lg">
                    <div className="text-center">
                      <Map className="h-12 w-12 text-green-500 mx-auto mb-4" />
                      <p className="text-muted-foreground">{t('mapPlaceholder')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 text-yellow-500" />
                  {t('actionAlerts')}
                </CardTitle>
                <CardDescription>{t('actionAlertsSubtitle')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentAlarms.map((alarm) => (
                    <div key={alarm.id} className="flex items-center space-x-3 p-3 rounded-lg bg-muted/50">
                      <div className="flex-shrink-0">
                        <AlertTriangle className="h-5 w-5 text-yellow-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{alarm.transformer}</p>
                        <p className="text-sm text-muted-foreground truncate">{alarm.event}</p>
                      </div>
                      <div className="flex-shrink-0">
                        <span className="text-xs text-muted-foreground">{alarm.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      );
    };

    export default DashboardOverview;