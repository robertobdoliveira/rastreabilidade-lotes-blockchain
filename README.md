# Rastreabilidade de lotes

Aplicação local para registrar e consultar o histórico de lotes em uma blockchain Hardhat. O contrato principal está em `contracts/RastreabilidadeAlimentos.sol`; o front-end fica em `frontend/` e usa TypeScript, CSS e HTML.

## Executar a aplicação completa

Abra **três terminais** na pasta do projeto.

1. Instale as dependências (somente na primeira vez):

```powershell
npm install
```

2. No primeiro terminal, inicie a blockchain local e mantenha-o aberto:

```powershell
npx hardhat node
```

3. No segundo, publique o contrato principal na blockchain local:

```powershell
npx hardhat ignition deploy --network localhost ignition/modules/RastreabilidadeAlimentos.ts
```

Copie o endereço de `RastreabilidadeAlimentos` exibido ao final do deploy.

4. No terceiro, inicie o front-end:

```powershell
npm run dev
```

Abra a URL indicada (em geral `http://127.0.0.1:5173`), cole o endereço do contrato e clique em **Conectar MetaMask**.

Na MetaMask, use a conta equivalente à primeira conta exibida por `npx hardhat node`: ela é o administrador do contrato e pode cadastrar e avançar lotes. Importe a chave privada de teste mostrada pelo Hardhat **somente na MetaMask de desenvolvimento**; nunca use essa prática numa carteira real.

O formulário de consulta é público. Inicialmente, cadastro e avanço funcionam com a carteira administradora; ela pode autorizar outros operadores pelo próprio painel.

## Dados adicionais e operadores

Cada lote agora registra categoria, quantidade, unidade, condições de armazenamento, tempo máximo de armazenamento (em horas) e, opcionalmente, data de validade. O histórico de cada etapa também registra a carteira, o nome profissional vinculado, o local, a observação e o horário.

O administrador pode autorizar outras carteiras pelo painel **Operadores autorizados**. Essas carteiras podem cadastrar e avançar lotes; o nome informado pelo administrador fica vinculado à carteira, evitando que um operador se identifique com um nome diferente a cada alteração.

> Após alterar o contrato, pare a rede Hardhat, inicie-a novamente e faça um novo deploy. Uma blockchain local reiniciada não preserva contratos ou dados anteriores.

## Verificações e build

```powershell
npm run compile
npm test
npm run check:frontend
npm run build:frontend
```

O comando `npm run compile` produz o artefato do contrato (bytecode e ABI). Em seguida, `npm run generate:abi` extrai apenas a ABI desse artefato para o front-end. Os comandos `dev`, `check:frontend` e `build:frontend` executam essa sequência automaticamente; não edite a ABI do front manualmente.

O diretório `ignition/modules/Counter.ts` e os testes de `Counter` são exemplos deixados pelo template do Hardhat; não fazem parte do fluxo de rastreabilidade.

---

# Referência do template Hardhat

This project showcases a Hardhat 3 project using the native Node.js test runner (`node:test`) and the `viem` library for Ethereum interactions.

To learn more about Hardhat 3, please visit the [Getting Started guide](https://hardhat.org/docs/getting-started#getting-started-with-hardhat-3). To share your feedback, join our [Hardhat 3](https://hardhat.org/hardhat3-telegram-group) Telegram group or [open an issue](https://github.com/NomicFoundation/hardhat/issues/new) in our GitHub issue tracker.

## Project Overview

This example project includes:

- A simple Hardhat configuration file.
- Foundry-compatible Solidity unit tests.
- TypeScript integration tests using [`node:test`](https://nodejs.org/api/test.html), the new Node.js native test runner, and [`viem`](https://viem.sh/).
- Examples demonstrating how to connect to different types of networks, including locally simulating OP mainnet.

## Usage

### Running Tests

To run all the tests in the project, execute the following command:

```shell
npx hardhat test
```

You can also selectively run the Solidity or `node:test` tests:

```shell
npx hardhat test solidity
npx hardhat test nodejs
```

### Make a deployment to Sepolia

This project includes an example Ignition module to deploy the contract. You can deploy this module to a locally simulated chain or to Sepolia.

To run the deployment to a local chain:

```shell
npx hardhat ignition deploy ignition/modules/Counter.ts
```

To run the deployment to Sepolia, you need an account with funds to send the transaction. The provided Hardhat configuration includes a Configuration Variable called `SEPOLIA_PRIVATE_KEY`, which you can use to set the private key of the account you want to use.

You can set the `SEPOLIA_PRIVATE_KEY` variable using the `hardhat-keystore` plugin or by setting it as an environment variable.

To set the `SEPOLIA_PRIVATE_KEY` config variable using `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

After setting the variable, you can run the deployment with the Sepolia network:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```
