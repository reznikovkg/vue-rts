import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const packages = ['vue', 'vue-router', 'vuex'];
const outputFile = 'dist/BattleOfClans.html';

const readLicense = async name => {
  const text = await readFile(`node_modules/${name}/LICENSE`, 'utf8');
  return `${name}\n${text}`;
};

const buildAssets = async () => {
  const { output } = await build({
    esbuild: { legalComments: 'none' },
    build: {
      write: false,
      cssCodeSplit: false,
      modulePreload: false,
      rollupOptions: {
        input: 'src/main.js',
        output: { format: 'iife', inlineDynamicImports: true }
      }
    }
  });

  const script = output.find(file => file.type === 'chunk' && file.isEntry);
  const style = output.find(file => file.fileName.endsWith('.css'));
  if (!script || !style) {
    throw new Error('В сборке отсутствуют скрипт или стили игры');
  }
  return { code: script.code, css: style.source };
};

const renderPage = ({ code, css }, licenses) => {
  const notices = licenses.join('\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const script = code.replace(/<\/script/gi, '<\\/script');

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Битва кланов</title>
  <style>${css}</style>
</head>
<body>
  <div id="project"></div>
  <template id="licenses">${notices}</template>
  <script>${script}</script>
</body>
</html>
`;
};

const assets = await buildAssets();
const licenses = await Promise.all(packages.map(readLicense));
await mkdir('dist', { recursive: true });
await writeFile(outputFile, renderPage(assets, licenses));
console.log('Готово', outputFile);
