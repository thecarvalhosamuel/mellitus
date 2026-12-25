import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { AppHeader } from '@/components/layout/appHeader';
import { TabBar } from '@/components/layout/tabBar';
import { TabBarFrameProvider } from '@/components/layout/tabBarFrame';
import { Icon, type IconName } from '@/components/ui/icon';
import { useSettingsStore } from '@/stores/settings';

// Abas (DESIGN.md §3.1): rótulo da aba em `title`, subtítulo do header em `headerTitle`.
const TABS: { name: string; title: string; subtitle: string; icon: IconName }[] = [
  { name: 'index', title: 'Início', subtitle: 'Início', icon: 'ssid-chart' },
  { name: 'history', title: 'Histórico', subtitle: 'Histórico E Registros', icon: 'calendar-month' },
  { name: 'metrics/index', title: 'Métricas', subtitle: 'Métricas E Tendências', icon: 'insights' },
  { name: 'settings', title: 'Ajustes', subtitle: 'Configurações E Frequência', icon: 'tune' },
];

export default function TabsLayout() {
  const profileName = useSettingsStore((s) => s.settings.profile?.name);

  return (
    <TabBarFrameProvider>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          headerTransparent: true,
          header: ({ options, route, navigation }) => (
            <AppHeader
              subtitle={typeof options.headerTitle === 'string' ? options.headerTitle : (options.title ?? '')}
              profileName={profileName}
              // Igual à aba: de fora, abre Ajustes como ficou; já em Ajustes, fecha a página aberta e volta ao início.
              onPressProfile={() =>
                route.name === 'settings' ? router.dismissTo('/settings') : navigation.navigate('settings')
              }
            />
          ),
        }}>
        {TABS.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: tab.title,
              headerTitle: tab.subtitle,
              tabBarIcon: ({ color, size }) => <Icon name={tab.icon} color={String(color)} size={size} />,
            }}
          />
        ))}
      </Tabs>
    </TabBarFrameProvider>
  );
}
