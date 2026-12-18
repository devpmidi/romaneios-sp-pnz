# QVestido Care — GitHub Pages + Google Sheets

Aplicação interna de gestão de trocas, devoluções e estornos, sem dependência do Apps Script para hospedar a interface.

## 1. Publicação no GitHub Pages

1. Crie um repositório no GitHub (por exemplo, qvestido-care). O repositório deve conter apenas os arquivos deste pacote: index.html, style.css, sheets.js, app.js, README.md, .nojekyll e .gitignore. Extraia o ZIP antes de enviar.
2. No repositório, abra Settings > Pages. Escolha Deploy from a branch, selecione a branch main e / (root). Salve e aguarde a URL.
3. Abra a URL do GitHub Pages. O sistema começa no modo demonstração, com cinco clientes fictícios e nenhum dado real.

**Não envie Base_Privada_QVestido_Care.json, planilhas originais, exportações de clientes nem backups ao GitHub.** A proteção depende de manter a planilha privada; um repositório privado não torna automaticamente um site Pages privado.

## 2. Criar a planilha privada

1. Crie uma planilha Google Sheets em branco, por exemplo "QVestido Care – Base privada".
2. Compartilhe somente com a equipe autorizada, como editores. Não ative a opção de acesso público por link.
3. Copie o endereço completo da planilha. O sistema aceitará o link ou o ID encontrado entre /d/ e /edit.
4. Não é necessário criar abas nem colar código no Apps Script. Ao conectar, o sistema cria Care_Solicitacoes e Care_Historico automaticamente; abas existentes com nomes diferentes não são alteradas.

## 3. Configurar login Google (uma vez)

O GitHub Pages é um servidor de arquivos estáticos. Para conectar diretamente à Google Sheets API sem publicar chaves privadas, o sistema usa OAuth 2.0 com Google Identity Services. O token é temporário, permanece em memória, e o acesso é limitado pelas permissões Google do usuário.

1. Acesse https://console.cloud.google.com/ e crie/selecione um projeto.
2. Em APIs e serviços > Biblioteca, procure **Google Sheets API** e clique em Ativar.
3. Configure a tela de consentimento em **Google Auth Platform** (Branding, Audience/Público e Data Access/Acesso aos dados, conforme o painel). Selecione uso Interno se sua organização Workspace permitir, ou Externo em teste. Cadastre os usuários autorizados como test users, se aplicável.
4. Em Clients / Credenciais, crie um ID de cliente OAuth 2.0, tipo **Aplicativo da Web**.
5. Em **Origens JavaScript autorizadas**, informe SOMENTE a origem da página. Se a página for https://seuusuario.github.io/qvestido-care/, use https://seuusuario.github.io (sem /qvestido-care/). Não é necessário configurar redirect URI para o fluxo de token por popup.
6. Copie o **ID público do cliente**, que termina em .apps.googleusercontent.com. Nunca cole o client secret, uma chave de serviço ou um token.
7. No QVestido Care, abra Configurações, informe o ID do cliente e o link da planilha, e clique em Salvar configuração e Conectar Google. Escolha a conta que possui acesso de edição à planilha. O escopo solicitado é https://www.googleapis.com/auth/spreadsheets (leitura/escrita das planilhas permitidas à conta); o aplicativo usa somente a planilha configurada.
8. Se o app estiver em modo de teste, cada integrante precisa estar na lista de usuários de teste. Para disponibilização à equipe fora de teste, verifique as políticas e exigências da plataforma Google, inclusive consentimento/validação quando aplicável.

Documentação: https://developers.google.com/workspace/sheets/api/quickstart/js?hl=pt-br e https://developers.google.com/identity/oauth2/web/guides/use-token-model

## 4. Importar as duas planilhas consolidadas

O JSON real foi entregue SEPARADAMENTE do pacote público.

1. No sistema conectado, abra Configurações > Importar histórico das duas planilhas.
2. Selecione Base_Privada_QVestido_Care.json no computador.
3. Clique Importar para o Sheets e aguarde o progresso (473 solicitações consolidadas).
4. O sistema reconhece IDs de importação já existentes, portanto uma nova tentativa não precisa duplicar solicitações. Se houver interrupção, atualize a lista e reimporte.
5. Confira a planilha e o dashboard. Em Estornos, filtre por situação financeira; em Conferência de dados, revise divergências de datas, registros incompletos e possíveis correspondências.
6. As linhas de origem são preservadas no registro completo JSON da aba Care_Solicitacoes. Não edite a coluna JSON manualmente; edite pelo sistema. A aba Care_Historico registra cadastros, atualizações e importações.

## 5. Critérios do cruzamento

- A base contempla 863 linhas preenchidas das cinco abas, incluindo linhas incompletas. Dados foram agrupados por nome normalizado, protocolo ou pedido/OC e comparados com a data de solicitação. Linhas de uma célula mesclada foram recuperadas de seu valor de origem.
- 473 registros consolidados, incluindo 187 com informação das duas planilhas. Vínculos ambíguos não foram unidos (122 registros têm candidatos a revisar). O protocolo/pedido podem aparecer mais de uma vez quando representam solicitações distintas ou quando o vínculo não foi confirmado.
- 128 registros incluem estorno, 111 nomes de clientes distintos identificados. R$ 59.334,14 é o total de valores de estorno informados na aba financeira, descontando repetição de células mescladas. Não é o montante pago ou a pagar. 1 caso tem registro explícito de realização, 1 informa estorno parcial, e 126 não têm confirmação explícita.
- 32 registros contêm mais de uma data de solicitação. A data mais antiga foi usada como data operacional inicial quando divergente; todas as datas originais continuam na aba Fontes e conferência. Datas de compra e de entrada não foram inventadas.
- Valores de peças e totais da aba operacional são preservados separadamente do valor de estorno. Descrições repetidas na mesma fonte não foram apagadas porque podem representar várias unidades. Casos com valor mesclado compartilhado foram sinalizados e o valor financeiro foi contabilizado apenas uma vez, na solicitação da célula de origem.
- O status operacional "CONCLUIDO" não confirma que o estorno financeiro ocorreu. O sistema mantém esses conceitos separados.
- As planilhas originais não continham colunas estruturadas para código de postagem, rastreio de devolução ou reenvio. Esses campos são novos e ficam vazios até cadastro. Não inventamos rastreios.

## 6. Uso, segurança e limites

- Código de postagem, validade, histórico de reemissão, rastreio da devolução e do reenvio são manuais nesta versão. Não há emissão ou consulta automática dos Correios.
- O simulador aplica o cálculo informado na conversa; valores estimados precisam ser validados com os pagamentos e a política da loja. Ele não faz estorno real.
- A sessão Google expira; conecte novamente. Os dados reais não são persistidos em localStorage, somente o ID OAuth e o ID da planilha. O token não é registrado no repositório. O login OAuth depende da configuração do Google Cloud e das permissões da planilha.
- O controle de revisão detecta muitos conflitos, mas Google Sheets não tem transação condicional para atualizações simultâneas da mesma linha. Evite edição simultânea do mesmo protocolo. A auditoria auxiliar pode falhar separadamente da gravação principal; o aplicativo avisa quando isso acontecer.
- Os usuários com edição da planilha também podem editá-la diretamente. Não há perfis separados para estoque/financeiro. Faça backups privados, limite acessos e retenha dados apenas conforme necessário.
- Para testar, cadastre apenas uma solicitação fictícia e confirme o resultado na planilha. Depois importe a base real.
