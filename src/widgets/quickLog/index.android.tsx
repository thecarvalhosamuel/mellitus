import { Box, Column, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

type QuickLogProps = { value: string; caption: string; url: string };

// Versão mínima: o toque em "Registrar" abre a nova medição. Ainda não mostra leituras.
const QuickLog = (props: QuickLogProps) => {
  'widget';
  return (
    <Column modifiers={[fillMaxSize(), background('#FFFFFF'), cornerRadius(16), paddingAll(16)]}>
      <Text>{props.value}</Text>
      <Text>{props.caption}</Text>
      <Box modifiers={[background('#00685F'), cornerRadius(12), paddingAll(12), openURL(props.url)]}>
        <Text color="#FFFFFF">Registrar</Text>
      </Box>
    </Column>
  );
};

export const quickLogWidget = createWidget('QuickLog', QuickLog, {
  value: 'Mellitus',
  caption: 'Registrar glicemia',
  url: 'mellitus://newReading',
});
export default quickLogWidget;
