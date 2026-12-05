import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/** Publica o contrato principal sem argumentos no construtor. */
export default buildModule("RastreabilidadeAlimentosModule", (m) => {
  const rastreabilidadeAlimentos = m.contract("RastreabilidadeAlimentos");

  return { rastreabilidadeAlimentos };
});
