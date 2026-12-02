# Preview local

`npm run preview` reserva uma versão única de preview, compila o frontend, gera a marca Windows a partir do SVG, empacota o instalador NSIS sem publicar, confere o manifesto do ASAR, abre o executável empacotado em perfil temporário e gera SHA-256. Depois do sucesso, preserva a compilação atual e a anterior concluída; a limpeza recusa links e caminhos fora de `release`. Não remove builds incompletos automaticamente. O contador de versões fica em `.agora-build` e não depende da retenção.

Este fluxo ainda não implementa o verificador de Release publicada, retomada de build interrompido, relatório de fontes ou promoção e publicação do Organon. Antes da primeira publicação do launcher, adaptar esses controles ao repositório e identidade definitivos. A conferência de abertura não substitui a validação visual e funcional do usuário.

## Preview no GitHub

O Organon gera previews localmente e usa GitHub Actions para a Release estável aprovada. Neste projeto, `Preview Windows` acrescenta um fluxo separado: um push à `main` que altere a versão ou o workflow, ou uma execução manual, compila a versão `*-preview.N` registrada no pacote, confere os testes focados, o ASAR e a abertura isolada, e publica uma pre-release com instalador, SHA-256 e relatório. O workflow não promove nem publica versões estáveis e não substitui uma Release existente. A versão deve ser única antes de cada envio; não há incremento automático pelo Actions. O atualizador consulta apenas Releases estáveis, portanto não oferece pre-releases.
