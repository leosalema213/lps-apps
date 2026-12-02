# Contratos de integração

Levantamento em 02/12/2026. A API pública foi consultada com acesso de rede fora do sandbox. Não se deve inferir instalação nem habilitar instaladores apenas a partir desta tabela.

| Produto | Evidência local | Instalador conhecido | Pendências |
| --- | --- | --- | --- |
| Organon | `estudo-desktop/package.json`: appId `br.com.compasso.estudos`; repositório Organon e canal legado app-estudos | `Organon-Instalar.exe` | Confirmar Release, checksum, detecção e modo de atualização instalado. |
| Player de Aulas | `PlayerTelegram/package.json`: appId `br.com.playerdeaulas.app`; README | `Player-de-Aulas-Instalar.exe` | Confirmar Release, checksum, detecção e modo de atualização. |
| Mouse Scroll | README e `docs/IDENTIDADE-E-ATUALIZACOES.md` do projeto: Windows Forms/.NET Framework, NSIS; executável `Mouse Scroll.exe` | `MouseScroll-Instalar.exe` | Confirmar Release, arquitetura e detecção. O próprio atualizador documenta `/S --updated --force-run`, mas o launcher não deve adotá-lo sem confirmar o fluxo completo. |
| Pacton | `Z:\projeto-app-compressao`: Tauri 2, nome Pacton, identificador `com.lpstoolkit.app`, antigo LpsToolkit; Windows x64 | `Pacton_<versão>_x64-setup.exe`; alias legado `LpsToolkit_<versão>_x64-setup.exe` conforme scripts do produto | Confirmar assets publicados, checksum, detecção de instalações legadas e modo de atualização antes de executar. |

Links são fixados no catálogo, e nenhum metadado remoto autoriza execução. Dados dos aplicativos não são acessados.

## Releases públicas consultadas

- Organon: `v0.8.2`, com `Organon-Instalar.exe` e `.sha256`, além do alias Compasso.
- Player de Aulas: `v0.1.8`, com `Player-de-Aulas-Instalar.exe` e `.sha256`.
- Mouse Scroll: repositório público confirmado; `/releases/latest` respondeu 404, sem Release estável disponível por esse endpoint na consulta.
- Pacton: `v0.1.2`, com instaladores Pacton e LpsToolkit, cada um com `.sha256` e `.sig`, além de `latest.json`.

Essa consulta não substitui a validação dos contratos de detecção, download, atualização e execução antes de habilitar as ações.
