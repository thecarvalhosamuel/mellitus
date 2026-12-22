# Mellitus

**Mellitus** é um aplicativo mobile de acompanhamento e registro glicêmico, desenvolvido para facilitar o controle diário dos níveis de glicose no sangue por meio de registros simples, organização de medições e visualização de histórico.

O aplicativo foi concebido para oferecer uma experiência intuitiva, elegante e acessível, permitindo que usuários acompanhem seus dados glicêmicos de maneira organizada, sem depender de conexão com a internet.

## 🎯 Objetivo

Facilitar o acompanhamento glicêmico diário, centralizando medições, rotinas de monitoramento e relatórios em um único aplicativo.

O Mellitus busca tornar o registro de glicose mais simples e consistente, ajudando os usuários a manter um histórico organizado que possa ser consultado e compartilhado com profissionais de saúde.

## 👥 Público-alvo

O Mellitus é destinado principalmente a:

- Pessoas com diabetes tipo 1 ou tipo 2 que precisam acompanhar regularmente seus níveis de glicose.
- Pessoas com diabetes gestacional que necessitam registrar medições durante a gestação, conforme orientação profissional.
- Pessoas com alterações glicêmicas que precisam monitorar seus níveis de glicose.
- Pessoas que desejam manter um histórico organizado de suas medições glicêmicas.
- Usuários que precisam compartilhar registros e relatórios com médicos e outros profissionais de saúde.

## ✨ Funcionalidades principais

- **Registro glicêmico:** inserção manual de valores de glicose, com data, horário, contexto e observações.
- **Histórico de medições:** consulta, edição e organização dos registros.
- **Plano de monitoramento:** configuração personalizada de frequência, horários e dias de medição.
- **Notificações:** lembretes locais para auxiliar na rotina de monitoramento.
- **Metas:** padrões prontos (Diabetes Comum e Gestacional) ou personalizados, usados para classificar cada leitura.
- **Início:** última leitura, medições do dia, indicadores e curva glicêmica.
- **Métricas:** indicadores por período, com comparação com o período anterior.
- **Controle de fitas:** saldo, validade e previsão de quando as fitas acabam.
- **Relatórios:** geração de relatórios em PDF para consulta e compartilhamento.
- **Exportação:** planilha XLSX com leituras e métricas.
- **Importação:** leituras de planilhas XLSX ou CSV, com pré-visualização.
- **Backup:** exportação e restauração dos dados em JSON.
- **Bloqueio do app:** opcional, com a biometria ou a senha do aparelho.

## 🛠️ Tecnologias

O aplicativo utiliza uma arquitetura mobile offline-first, priorizando desempenho, simplicidade e privacidade.

| Tecnologia | Finalidade |
|---|---|
| React Native | Desenvolvimento mobile |
| Expo | Infraestrutura e ferramentas mobile |
| TypeScript | Tipagem estática |
| Expo Router | Navegação |
| NativeWind | Estilos e temas claro e escuro |
| SQLite (expo-sqlite) | Banco de dados local, com SQL direto nos repositórios |
| Zustand | Gerenciamento de estado |
| Expo Notifications | Notificações locais |
| Expo Print | Geração do laudo em PDF |
| SheetJS (xlsx) | Leitura e geração de planilhas |
| Jest | Testes automatizados |

## 📱 Plataformas

- Android
- iOS

## 🔒 Privacidade e funcionamento

- Funcionamento offline, sem necessidade de conexão com a internet.
- No Android, o app consulta o GitHub para saber se há uma versão nova. Nenhum dado de saúde é enviado e, sem internet, tudo continua funcionando.
- Armazenamento local dos registros no dispositivo.
- Exportação e restauração dos dados pelo próprio usuário.
- Sem necessidade de criar uma conta ou utilizar um servidor para usar o app.

## 🧭 Visão de futuro

O Mellitus nasce como um aplicativo pessoal, com arquitetura preparada para evoluir para um produto comercial.

Entre as possibilidades futuras estão:

- Sincronização de dados em nuvem.
- Suporte a múltiplos usuários e perfis.
- Integração com dispositivos de monitoramento glicêmico.
- Compartilhamento de informações com profissionais de saúde.
- Relatórios e análises mais avançadas.

## ⚕️ Aviso importante

O Mellitus é uma ferramenta de registro, organização e acompanhamento de informações glicêmicas.

O aplicativo não substitui consultas, diagnósticos ou orientações de profissionais de saúde, nem deve ser utilizado isoladamente para decisões de tratamento.

---

**Mellitus** — Seu histórico glicêmico, organizado em um só lugar.