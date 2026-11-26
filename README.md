# Nikayia

Rede social moçambicana com monetização por visualizações, publicidade e IA.

```
web/      App (HTML, CSS, JS puro). É esta pasta que vai para o GitHub Pages / CDN.
server/   Servidor Node sem dependências: views, dinheiro, anúncios, IA, envio de ficheiros.
docs/     O que criar no Bubble.
```

## Como as peças se ligam

- **GitHub** guarda o código e constrói a imagem do container.
- **Servidor** (container no Bunny): serve a própria app (pasta `web/`) e a API no mesmo endereço. Valida sessões, conta visualizações válidas, calcula dinheiro, gere anúncios, comentários, gostos e envio de ficheiros.
- **Bubble** faz a autenticação e guarda os dados (incluindo os links dos ficheiros). Só o servidor fala com o Bubble.
- **Bunny**: imagens na Storage Zone (entregues pela Pull Zone); vídeos no Bunny Stream (HLS, várias qualidades).
- **Lives**: Agora.io. O servidor cria a Live e assina os tokens; o vídeo passa pela Agora. Espectadores e conversa ficam em memória.
- **Administração**: `/admin.html`, protegida pela `ADMIN_KEY` (diagnóstico, aprovar campanhas, levantamentos, revisões).

## Ligar à plataforma real

1. Criar no Bubble os tipos de dados e os 3 workflows de `docs/BUBBLE.md`.
2. Pôr o servidor num container com as variáveis de `server/.env.example`.
3. Abrir o endereço do container: a app já vem ligada.

Aberta directamente do disco (`web/index.html`), a app mostra dados de exemplo.

## Regras de monetização

- 1.000 MZN por cada 5.000 visualizações válidas; valores configuráveis por variável de ambiente.
- Vídeos e Reels: janela de 30 dias. Stories: 24 horas.
- Cada bloco é creditado uma única vez (chave conteúdo+bloco). Fica pendente até a janela fechar, depois disponível.
- Não contam: sem sessão, bots, a própria pessoa, menos de 3 s (1,5 s em Stories), repetições (1 por dia, 3 por janela), excesso por IP/sessão, fora da janela, conteúdo em revisão, e visualizações obtidas através de anúncio pago.
- Conteúdo com mais de 30% de eventos suspeitos vai para revisão manual e deixa de acumular.
- `MONTHLY_PAYOUT_CAP_MZN` (0 = desligado) retém blocos acima de um teto mensal.
- Anúncios: `AD_CPM_MZN` é o preço de 1.000 impressões (70 MZN por omissão); a campanha termina quando gasta o orçamento ou chega à data de fim.

## Testar no computador

```
cd server && npm test                                   # 16 testes
BUBBLE_API_TOKEN=dev PORT=8090 node dev/fake-bubble.js  # simulador do Bubble
BUBBLE_URL=http://127.0.0.1:8090 BUBBLE_API_TOKEN=dev node src/server.js   # abrir http://127.0.0.1:8080
```

## Estado

Feito e testado contra um simulador da API do Bubble: contas, publicar, feed, Reels, Stories, gostos, guardar, partilhar, comentários (criar, listar, apagar, moderar), seguir, descobrir, perfil, notificações, interesses, definições, visualizações, monetização, levantamentos, campanhas (saldo de publicidade, aprovar, impressões, gasto), envio de ficheiros assinado.

Pagamentos por cartão (Visa / Mastercard) pela MozPayment, em `server/src/payments.js`: taxa de activação da monetização (só depois de os documentos serem aprovados), recarga do saldo de publicidade e entrada em Lives pagas (só contas com a monetização aprovada as criam). Um pagamento só conta quando a MozPayment o confirma pelo webhook `/v1/payments/mozpayment`. Testado com um simulador da MozPayment; falta o primeiro pagamento real.

Por ligar ou fazer: M-Pesa e e-Mola; subscrições de membros; passagem do Bubble de `version-test` para live.
