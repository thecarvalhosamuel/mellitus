type QuickLogProps = { value: string; caption: string; url: string };

// Fora do Android não há widget por enquanto (e o Jetpack Compose não carrega na exportação web).
export const quickLogWidget = { updateSnapshot(_props: QuickLogProps) {} };
