# OCI Queue Test API (TypeScript)

API HTTP simples em TypeScript/Express para publicar, consumir e confirmar mensagens em uma fila do [Oracle Cloud Infrastructure Queue Service](https://docs.oracle.com/iaas/Content/queue/overview.htm).

## Requisitos

- Node.js 18 ou superior
- Credenciais válidas da OCI (tenancy, usuário, fingerprint e chave privada)
- Fila criada previamente no serviço de Queue da OCI

## Configuração

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie o arquivo `.env.example` para `.env` e preencha os valores exigidos:

   ```bash
   cp .env.example .env
   ```

   | Variável | Obrigatória | Descrição |
   | --- | --- | --- |
   | `PORT` | Não (padrão `3000`) | Porta HTTP para expor a API |
   | `OCI_TENANCY_OCID` | Sim | OCID do tenancy |
   | `OCI_USER_OCID` | Sim | OCID do usuário que irá assinar as requisições |
   | `OCI_REGION` | Sim | Região (ex.: `us-ashburn-1`) |
   | `OCI_FINGERPRINT` | Sim | Fingerprint da chave pública configurada no usuário |
   | `OCI_PRIVATE_KEY_PATH` ou `OCI_PRIVATE_KEY` | Sim | Caminho para a chave privada (`.pem`) ou conteúdo inline substituindo quebras por `\n` |
   | `OCI_PASSPHRASE` | Não | Passphrase da chave privada, se houver |
   | `OCI_QUEUE_ID` | Sim | OCID da fila |
   | `OCI_QUEUE_ENDPOINT` | Sim | Endpoint base da fila (copie o *Messages Endpoint* da OCI e remova o sufixo `/20210201/...`) |
   | `OCI_QUEUE_CHANNEL` | Não | ID de um canal específico para consumir mensagens |
   | `OCI_QUEUE_MESSAGE_TIMEOUT_SECONDS` | Não | Timeout de long polling aplicado por padrão em `GET /api/messages` |
   | `OCI_QUEUE_MESSAGE_VISIBILITY_SECONDS` | Não | Visibilidade padrão aplicada às mensagens consumidas |

   > Dica: No console da OCI, acesse a fila desejada e copie o valor **Messages endpoint**. Informe somente a parte base (por exemplo `https://cell-1.queue.us-ashburn-1.oci.oraclecloud.com`). O SDK adicionará automaticamente o sufixo da versão.

## Scripts principais

- `npm run dev`: inicia a API com recarregamento automático (`ts-node-dev`).
- `npm run build`: gera a versão compilada em `dist/`.
- `npm run start`: executa o JavaScript compilado.
- `npm run lint`: valida o projeto com o TypeScript (`tsc --noEmit`).

## Endpoints

Todos os endpoints estão sob o prefixo `/api`.

### `GET /api/health`
Retorna `{"status":"ok"}` para verificação rápida.

### `POST /api/messages`
Publica mensagens na fila.

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{"messages":["hello", "world"]}'
```

Também é possível enviar apenas um campo `message` com uma string.

### `GET /api/messages`
Consome mensagens da fila. Aceita os parâmetros de consulta opcionais `limit`, `timeout` e `visibility` (segundos). Exemplo com long polling de 20 segundos e limite de 5 mensagens:

```bash
curl "http://localhost:3000/api/messages?limit=5&timeout=20&visibility=30"
```

A resposta inclui o `receipt` necessário para confirmar/remover a mensagem.

### `POST /api/messages/acknowledge`
Remove a mensagem da fila usando o `receipt` retornado no consumo:

```bash
curl -X POST http://localhost:3000/api/messages/acknowledge \
  -H "Content-Type: application/json" \
  -d '{"receipt":"<receipt retornado no consumo>"}'
```

## Execução

Para executar em desenvolvimento:

```bash
npm run dev
```

Para compilar e executar a versão JavaScript:

```bash
npm run build
npm run start
```

## Observações

- Certifique-se de que o usuário e a política IAM possuem permissão para produzir/consumir mensagens na fila.
- O serviço utiliza long polling da OCI e respeita limites configurados na fila.
- Logs básicos são emitidos no stdout. Ajuste conforme necessidade para produção.
