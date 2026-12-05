import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  getAddress,
  http,
  isAddress,
  type Address,
} from "viem";
import "./style.css";

const localChain = defineChain({
  id: 31337,
  name: "Hardhat Local",
  nativeCurrency: { name: "Ethereum", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } },
});

const contractAbi = [
  { type: "function", name: "administrador", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "operadoresAutorizados", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "definirOperador", stateMutability: "nonpayable", inputs: [{ name: "operador", type: "address" }, { name: "nome", type: "string" }, { name: "autorizado", type: "bool" }], outputs: [] },
  { type: "function", name: "registrarLote", stateMutability: "nonpayable", inputs: [{ name: "codigo", type: "string" }, { name: "alimento", type: "string" }, { name: "categoria", type: "string" }, { name: "origem", type: "string" }, { name: "quantidade", type: "uint256" }, { name: "unidadeQuantidade", type: "string" }, { name: "condicoesArmazenamento", type: "string" }, { name: "tempoMaximoArmazenamentoHoras", type: "uint256" }, { name: "dataValidade", type: "uint256" }], outputs: [] },
  { type: "function", name: "avancarEtapa", stateMutability: "nonpayable", inputs: [{ name: "codigo", type: "string" }, { name: "local", type: "string" }, { name: "observacao", type: "string" }], outputs: [] },
  { type: "function", name: "consultarLote", stateMutability: "view", inputs: [{ name: "codigo", type: "string" }], outputs: [{ type: "tuple", components: [{ name: "codigo", type: "string" }, { name: "alimento", type: "string" }, { name: "categoria", type: "string" }, { name: "origem", type: "string" }, { name: "quantidade", type: "uint256" }, { name: "unidadeQuantidade", type: "string" }, { name: "condicoesArmazenamento", type: "string" }, { name: "tempoMaximoArmazenamentoHoras", type: "uint256" }, { name: "dataValidade", type: "uint256" }, { name: "status", type: "uint8" }, { name: "existe", type: "bool" }] }] },
  { type: "function", name: "consultarQuantidadeEtapas", stateMutability: "view", inputs: [{ name: "codigo", type: "string" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "consultarEtapa", stateMutability: "view", inputs: [{ name: "codigo", type: "string" }, { name: "indice", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "status", type: "uint8" }, { name: "responsavel", type: "address" }, { name: "nomeResponsavel", type: "string" }, { name: "local", type: "string" }, { name: "observacao", type: "string" }, { name: "horario", type: "uint256" }] }] },
] as const;

const STATUS = ["Produzido", "Em transporte", "Recebido", "Disponível para venda"];
const publicClient = createPublicClient({ chain: localChain, transport: http() });
const initialAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
let account: Address | undefined;

const $ = <T extends HTMLElement>(selector: string) => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemento não encontrado: ${selector}`);
  return element;
};

const addressInput = $("#contract-address") as HTMLInputElement;
const feedback = $("#feedback");
const walletText = $("#wallet-address");
const contractState = $("#contract-state");
addressInput.value = localStorage.getItem("rastro-contract-address") || initialAddress || "";

function contractAddress(): Address {
  const value = addressInput.value.trim();
  if (!isAddress(value)) throw new Error("Informe um endereço de contrato válido.");
  return getAddress(value);
}

function setFeedback(message: string, kind: "success" | "error" | "info" = "info") {
  feedback.textContent = message;
  feedback.dataset.kind = kind;
}

function readableError(error: unknown) {
  const message = error instanceof Error ? error.message : "Erro inesperado.";
  if (message.includes("Somente administrador")) return "Esta operação só pode ser feita pela carteira administradora.";
  if (message.includes("Lote inexistente")) return "Nenhum lote foi encontrado com esse código.";
  if (message.includes("Lote ja cadastrado")) return "Esse código já está cadastrado.";
  if (message.includes("Lote ja esta a venda")) return "Este lote já está disponível para venda.";
  if (message.includes("Operador nao autorizado")) return "Esta carteira não é um operador autorizado para alterar lotes.";
  return message.length > 180 ? "A transação foi recusada ou não pôde ser concluída." : message;
}

function shortAddress(value: string) { return `${value.slice(0, 6)}…${value.slice(-4)}`; }

async function switchToLocalNetwork() {
  if (!window.ethereum) throw new Error("Instale a extensão MetaMask para conectar uma carteira.");
  const chainId = "0x7a69";
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
  } catch (error) {
    if ((error as { code?: number }).code !== 4902) throw error;
    await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{ chainId, chainName: "Hardhat Local", nativeCurrency: { name: "Ethereum", symbol: "ETH", decimals: 18 }, rpcUrls: ["http://127.0.0.1:8545"] }] });
  }
}

async function connectWallet() {
  if (!window.ethereum) return setFeedback("MetaMask não encontrada. Instale a extensão e tente novamente.", "error");
  try {
    await switchToLocalNetwork();
    const accounts = (await window.ethereum.request({ method: "eth_requestAccounts" })) as string[];
    if (!accounts[0]) throw new Error("Nenhuma conta foi selecionada.");
    account = getAddress(accounts[0]);
    walletText.textContent = shortAddress(account);
    setFeedback("Carteira conectada à rede local Hardhat.", "success");
    await updateAdministrator();
  } catch (error) { setFeedback(readableError(error), "error"); }
}

async function updateAdministrator() {
  try {
    const administrator = (await publicClient.readContract({ address: contractAddress(), abi: contractAbi, functionName: "administrador" })) as Address;
    const isOperator = account && (await publicClient.readContract({ address: contractAddress(), abi: contractAbi, functionName: "operadoresAutorizados", args: [account] })) as boolean;
    contractState.textContent = account && administrator.toLowerCase() === account.toLowerCase()
      ? "Carteira administradora conectada. Você pode gerenciar operadores e alterar lotes."
      : isOperator
        ? "Operador autorizado conectado. Você pode registrar e avançar lotes."
        : `Administrador: ${shortAddress(administrator)}. Consultas são públicas.`;
  } catch { contractState.textContent = "Endereço salvo. Inicie a rede e publique o contrato para usar a aplicação."; }
}

async function sendTransaction(functionName: "definirOperador" | "registrarLote" | "avancarEtapa", args: readonly unknown[]) {
  if (!window.ethereum || !account) throw new Error("Conecte sua carteira antes de enviar uma transação.");
  const walletClient = createWalletClient({ chain: localChain, transport: custom(window.ethereum) });
  const hash = await walletClient.writeContract({ account, address: contractAddress(), abi: contractAbi, functionName, args: args as never });
  setFeedback(`Transação enviada: ${shortAddress(hash)}. Aguardando confirmação…`, "info");
  await publicClient.waitForTransactionReceipt({ hash });
  setFeedback("Transação confirmada na blockchain local.", "success");
}

async function lookupLot(code: string) {
  const address = contractAddress();
  const lot = (await publicClient.readContract({ address, abi: contractAbi, functionName: "consultarLote", args: [code] })) as { codigo: string; alimento: string; categoria: string; origem: string; quantidade: bigint; unidadeQuantidade: string; condicoesArmazenamento: string; tempoMaximoArmazenamentoHoras: bigint; dataValidade: bigint; status: number; existe: boolean };
  const count = (await publicClient.readContract({ address, abi: contractAbi, functionName: "consultarQuantidadeEtapas", args: [code] })) as bigint;
  const stages = await Promise.all(Array.from({ length: Number(count) }, (_, index) => publicClient.readContract({ address, abi: contractAbi, functionName: "consultarEtapa", args: [code, BigInt(index)] }) as Promise<{ status: number; responsavel: Address; nomeResponsavel: string; local: string; observacao: string; horario: bigint }>));
  $("#result-code").textContent = lot.codigo;
  $("#result-product").textContent = lot.alimento;
  $("#result-category").textContent = lot.categoria;
  $("#result-origin").textContent = lot.origem;
  $("#result-status").textContent = STATUS[Number(lot.status)] ?? "Desconhecido";
  $("#result-quantity").textContent = `${lot.quantidade.toString()} ${lot.unidadeQuantidade}`;
  $("#result-storage").textContent = lot.condicoesArmazenamento;
  $("#result-storage-time").textContent = `${lot.tempoMaximoArmazenamentoHoras.toString()} horas`;
  $("#result-expiration").textContent = lot.dataValidade > 0n ? new Date(Number(lot.dataValidade) * 1000).toLocaleDateString("pt-BR") : "Não informada";
  const timeline = $("#timeline");
  timeline.replaceChildren(...stages.map(({ status, responsavel, nomeResponsavel, local, observacao, horario }) => {
    const item = document.createElement("li");
    const date = new Date(Number(horario) * 1000).toLocaleString("pt-BR");
    const note = observacao ? ` · ${observacao}` : "";
    const dot = document.createElement("span");
    dot.className = "timeline-dot";
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = STATUS[Number(status)] ?? "Etapa";
    const details = document.createElement("p");
    details.textContent = `${nomeResponsavel} (${shortAddress(responsavel)}) · ${local} · ${date}${note}`;
    content.append(title, details);
    item.append(dot, content);
    return item;
  }));
  $("#lot-result").classList.remove("hidden");
}

$("#connect-wallet").addEventListener("click", connectWallet);
$("#save-address").addEventListener("click", async () => {
  try { const address = contractAddress(); localStorage.setItem("rastro-contract-address", address); setFeedback("Endereço do contrato salvo neste navegador.", "success"); await updateAdministrator(); }
  catch (error) { setFeedback(readableError(error), "error"); }
});
$("#register-form").addEventListener("submit", async (event) => {
  event.preventDefault(); const data = new FormData(event.currentTarget as HTMLFormElement);
  const dateValue = String(data.get("dataValidade") || "");
  const expiration = dateValue ? BigInt(Math.floor(new Date(`${dateValue}T00:00:00`).getTime() / 1000)) : 0n;
  try { await sendTransaction("registrarLote", [String(data.get("codigo")), String(data.get("alimento")), String(data.get("categoria")), String(data.get("origem")), BigInt(String(data.get("quantidade"))), String(data.get("unidadeQuantidade")), String(data.get("condicoesArmazenamento")), BigInt(String(data.get("tempoMaximoArmazenamentoHoras"))), expiration]); (event.currentTarget as HTMLFormElement).reset(); }
  catch (error) { setFeedback(readableError(error), "error"); }
});
$("#advance-form").addEventListener("submit", async (event) => {
  event.preventDefault(); const data = new FormData(event.currentTarget as HTMLFormElement);
  try { await sendTransaction("avancarEtapa", [String(data.get("codigo")), String(data.get("local")), String(data.get("observacao"))]); (event.currentTarget as HTMLFormElement).reset(); }
  catch (error) { setFeedback(readableError(error), "error"); }
});
$("#operator-form").addEventListener("submit", async (event) => {
  event.preventDefault(); const data = new FormData(event.currentTarget as HTMLFormElement);
  try {
    const operator = String(data.get("operador")).trim();
    if (!isAddress(operator)) throw new Error("Informe um endereço de carteira válido para o operador.");
    await sendTransaction("definirOperador", [getAddress(operator), String(data.get("nome")), true]);
    (event.currentTarget as HTMLFormElement).reset();
  } catch (error) { setFeedback(readableError(error), "error"); }
});
$("#lookup-form").addEventListener("submit", async (event) => {
  event.preventDefault(); const code = String(new FormData(event.currentTarget as HTMLFormElement).get("codigo")).trim();
  try { setFeedback("Consultando dados registrados…", "info"); await lookupLot(code); setFeedback("Lote encontrado. O histórico abaixo foi lido da blockchain.", "success"); }
  catch (error) { setFeedback(readableError(error), "error"); }
});
if (isAddress(addressInput.value.trim())) updateAdministrator();
